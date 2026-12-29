"""Account/brand-scoped, feedback-driven style memory. No model calls."""
from collections import Counter
from datetime import datetime, timezone
from typing import Any, Iterable
from uuid import UUID

ADAPTIVE_STYLE = "AI Memory"
VISUAL_STYLES = (
    "Photorealistic", "Cinematic", "3D Render", "3D Anamorphic Billboard",
    "3D Product Advertisement", "Luxury Commercial", "Editorial Fashion",
    "Minimalist", "Illustration",
)
MAX_FEEDBACK = 100


def brand_key(value: str | None) -> str:
    return (value or "Zorvyn AI").strip().lower() or "zorvyn ai"


def summarize_feedback(rows: Iterable[dict[str, Any]]) -> dict[str, Any]:
    """Score recent explicit ratings; never reuse old briefs or invent facts."""
    likes: Counter[str] = Counter()
    dislikes: Counter[str] = Counter()
    feedback = []
    for row in rows:
        rating = row.get("rating")
        if rating not in ("like", "dislike"):
            continue
        style = row.get("style")
        if style in VISUAL_STYLES:
            (likes if rating == "like" else dislikes)[style] += 1
        feedback.append({
            "job_id": row.get("job_id"), "rating": rating,
            "style": style if style in VISUAL_STYLES else None,
            "rated_at": row.get("rated_at"),
        })
        if len(feedback) >= MAX_FEEDBACK:
            break
    scores = [
        {"style": s, "likes": likes[s], "dislikes": dislikes[s],
         "score": likes[s] - dislikes[s]}
        for s in VISUAL_STYLES if likes[s] or dislikes[s]
    ]
    scores.sort(key=lambda item: (-item["score"], -item["likes"], item["style"]))
    preferred = next((item["style"] for item in scores if item["score"] > 0), None)
    return {"preferred_style": preferred, "feedback_count": len(feedback),
            "scores": scores, "feedback": feedback}


async def get_brand_memory(session, user_id: UUID, brand_name: str | None) -> dict[str, Any]:
    # Import lazily so scoring can be tested without database dependencies.
    from sqlalchemy import func, select
    from app.db.models import Job, _parse_json_field
    from app.schemas import JobStatus

    statement = (
        select(Job.id, Job.campaign_metadata)
        .where(
            Job.user_id == user_id,
            Job.status == JobStatus.DONE,
            func.lower(func.trim(Job.campaign_metadata["brand_name"].as_string())) == brand_key(brand_name),
            Job.campaign_metadata["agent_feedback"]["rating"].as_string().in_(("like", "dislike")),
        )
        .order_by(Job.created_at.desc(), Job.id.desc())
        .limit(MAX_FEEDBACK)
    )
    result = await session.execute(statement)
    rows = []
    for job_id, metadata in result.all():
        feedback = _parse_json_field(metadata).get("agent_feedback")
        if isinstance(feedback, dict):
            rows.append({**feedback, "job_id": str(job_id)})
    return summarize_feedback(rows)


async def resolve_style(session, user_id: UUID | None, brand_name: str | None,
                        style: str | None, *, allow_memory: bool = True) -> tuple[str | None, str | None]:
    """Explicit creative styles always win; adaptive mode is optional."""
    if style != ADAPTIVE_STYLE:
        return style, None
    if not allow_memory or user_id is None:
        return None, None
    memory = await get_brand_memory(session, user_id, brand_name)
    preferred = memory["preferred_style"]
    return preferred, preferred


async def set_draft_feedback(session, user_id: UUID, job_id: UUID,
                             rating: str | None, style: str | None):
    """Return updated owned job, or None for an inaccessible/incomplete job."""
    from sqlalchemy import select
    from app.db.models import Job, _parse_json_field
    from app.schemas import JobStatus

    if rating not in (None, "like", "dislike") or (style is not None and style not in VISUAL_STYLES):
        raise ValueError("Invalid feedback.")
    result = await session.execute(
        select(Job).where(Job.id == job_id, Job.user_id == user_id,
                          Job.status == JobStatus.DONE).with_for_update()
    )
    job = result.scalar_one_or_none()
    if job is None:
        return None
    metadata = dict(_parse_json_field(job.campaign_metadata))
    if rating is None:
        metadata.pop("agent_feedback", None)
    else:
        metadata["agent_feedback"] = {
            "rating": rating, "style": style,
            "rated_at": datetime.now(timezone.utc).isoformat(),
        }
    job.campaign_metadata = metadata
    await session.commit()
    await session.refresh(job)
    return job
