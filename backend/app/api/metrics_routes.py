"""Per-user live dashboard metrics endpoint."""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select, text
from sqlalchemy.exc import OperationalError, ProgrammingError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_optional_current_user
from app.db.models import Job, ScheduledPost, User
from app.db.session import get_session
from app.schemas import JobStatus

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/metrics", tags=["Dashboard Metrics"])


class DashboardMetrics(BaseModel):
    total_generations: int
    generations_this_week: int
    scheduled_count: int
    published_count: int
    failed_count: int
    avg_generation_seconds: float
    tokens_remaining: int
    tokens_total: int
    recent_jobs: list[dict]
    recent_schedules: list[dict]


@router.get("", response_model=DashboardMetrics, summary="Live dashboard metrics for the authenticated user")
async def get_dashboard_metrics(
    session: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> DashboardMetrics:
    user_id = current_user.id if current_user else None
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)

    # --- Generation counts ---
    total_gen = 0
    week_gen = 0
    try:
        total_q = select(func.count(Job.id))
        if user_id:
            total_q = total_q.where(Job.user_id == user_id)
        total_gen = (await session.execute(total_q)).scalar_one()

        week_q = select(func.count(Job.id)).where(Job.created_at >= week_ago)
        if user_id:
            week_q = week_q.where(Job.user_id == user_id)
        week_gen = (await session.execute(week_q)).scalar_one()
    except (OperationalError, ProgrammingError) as e:
        logger.warning(f"Metrics: jobs count query failed: {e}")

    # --- Average generation duration ---
    avg_secs = 0.0
    try:
        dur_q = (
            select(Job.started_at, Job.finished_at)
            .where(Job.status == JobStatus.DONE.value)
            .where(Job.started_at.isnot(None))
            .where(Job.finished_at.isnot(None))
        )
        if user_id:
            dur_q = dur_q.where(Job.user_id == user_id)
        dur_q = dur_q.order_by(Job.finished_at.desc()).limit(50)
        dur_rows = (await session.execute(dur_q)).all()
        if dur_rows:
            deltas = [
                (r.finished_at - r.started_at).total_seconds()
                for r in dur_rows
                if r.started_at and r.finished_at and r.finished_at > r.started_at
            ]
            avg_secs = round(sum(deltas) / len(deltas), 1) if deltas else 0.0
    except (OperationalError, ProgrammingError) as e:
        logger.warning(f"Metrics: duration query failed: {e}")

    # --- Schedule counts (table may not exist on fresh deployments) ---
    scheduled_count = 0
    published_count = 0
    failed_count = 0
    try:
        for status_val, attr in [("scheduled", "scheduled_count"), ("published", "published_count"), ("failed", "failed_count")]:
            q = select(func.count(ScheduledPost.id)).where(ScheduledPost.status == status_val)
            if user_id:
                q = q.where(ScheduledPost.user_id == user_id)
            val = (await session.execute(q)).scalar_one()
            if status_val == "scheduled":
                scheduled_count = val
            elif status_val == "published":
                published_count = val
            else:
                failed_count = val
    except (OperationalError, ProgrammingError) as e:
        logger.warning(f"Metrics: schedule counts failed (table may not exist yet): {e}")

    # --- Token balance ---
    tokens_remaining = 0
    tokens_total = 2000
    if current_user:
        tt = getattr(current_user, "tokens_total", 2000) or 2000
        tu = getattr(current_user, "tokens_used", 0) or 0
        tokens_total = tt
        tokens_remaining = max(0, tt - tu)

    # --- Recent jobs ---
    recent_jobs: list[dict] = []
    try:
        # Use string values for .in_() to avoid Enum type mismatch across DB backends
        done_statuses = [s.value for s in [JobStatus.DONE, JobStatus.FAILED, JobStatus.RUNNING, JobStatus.QUEUED]]
        rj_q = (
            select(Job)
            .where(Job.status.in_(done_statuses))
            .order_by(Job.created_at.desc())
            .limit(6)
        )
        if user_id:
            rj_q = rj_q.where(Job.user_id == user_id)
        rj_rows = (await session.execute(rj_q)).scalars().all()
        recent_jobs = [
            {
                "id": str(j.id),
                "status": j.status.value if hasattr(j.status, "value") else str(j.status),
                "prompt": (j.prompt or "")[:80],
                "image_url": (j.image_urls[0] if j.image_urls else None),
                "created_at": j.created_at.isoformat() if j.created_at else None,
                "finished_at": j.finished_at.isoformat() if j.finished_at else None,
                "channels": j.channels or [],
                "campaign_name": (j.campaign_metadata or {}).get("campaign_name"),
            }
            for j in rj_rows
        ]
    except (OperationalError, ProgrammingError) as e:
        logger.warning(f"Metrics: recent jobs query failed: {e}")

    # --- Recent schedules ---
    recent_schedules: list[dict] = []
    try:
        rs_q = (
            select(ScheduledPost)
            .where(ScheduledPost.status.in_(["scheduled", "published"]))
            .order_by(ScheduledPost.scheduled_at.asc())
            .limit(4)
        )
        if user_id:
            rs_q = rs_q.where(ScheduledPost.user_id == user_id)
        rs_rows = (await session.execute(rs_q)).scalars().all()
        recent_schedules = [
            {
                "id": str(s.id),
                "status": s.status,
                "image_url": s.image_url,
                "caption": (s.caption or "")[:80],
                "platforms": s.platforms or [],
                "scheduled_at": s.scheduled_at.isoformat() if s.scheduled_at else None,
                "published_at": s.published_at.isoformat() if s.published_at else None,
            }
            for s in rs_rows
        ]
    except (OperationalError, ProgrammingError) as e:
        logger.warning(f"Metrics: recent schedules query failed (table may not exist yet): {e}")

    return DashboardMetrics(
        total_generations=total_gen,
        generations_this_week=week_gen,
        scheduled_count=scheduled_count,
        published_count=published_count,
        failed_count=failed_count,
        avg_generation_seconds=avg_secs,
        tokens_remaining=tokens_remaining,
        tokens_total=tokens_total,
        recent_jobs=recent_jobs,
        recent_schedules=recent_schedules,
    )
