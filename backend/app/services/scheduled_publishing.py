import asyncio
import logging
from uuid import UUID

from app.core.events import publish_schedule_event
from app.db.models import ScheduledPost
from app.db.repository import ScheduleRepository, UserRepository
from app.services import publisher

logger = logging.getLogger(__name__)


async def publish_scheduled_post(
    repo: ScheduleRepository, schedule_id: UUID
) -> ScheduledPost | None:
    post = await repo.mark_publishing(schedule_id)
    if post is None:
        return None

    event = dict(
        schedule_id=str(post.id),
        user_id=str(post.user_id) if post.user_id else None,
        job_id=str(post.job_id) if post.job_id else None,
        platforms=post.platforms,
    )
    await publish_schedule_event(status="publishing", **event)

    try:
        owner = await UserRepository(repo.session).get_by_id(post.user_id) if post.user_id else None
        credentials = publisher.extract_user_social_credentials(owner if owner and owner.is_active else None)
        linkedin_live = not publisher.is_sandbox_token(credentials.get("linkedin_access_token"))
        meta_live = not publisher.is_sandbox_token(credentials.get("meta_access_token"))
        ready = {
            "linkedin": linkedin_live and bool(credentials.get("linkedin_author_urn")),
            "facebook": meta_live and bool(credentials.get("facebook_page_id")),
            "instagram": meta_live and bool(credentials.get("instagram_account_id") and post.image_url),
        }
        platforms = list(dict.fromkeys(platform.strip().lower() for platform in post.platforms))
        live_platforms = [platform for platform in platforms if ready.get(platform)]
        outcome = {
            platform: {"error": "Connect a live account and provide any required media"}
            for platform in platforms if platform not in live_platforms
        }
        if live_platforms:
            outcome.update(await publisher.get_social_publisher().dispatch_multi_channel(
                platforms=live_platforms,
                caption=post.caption,
                image_url=post.image_url,
                hashtags=post.hashtags,
                user_credentials=credentials,
            ))
    except asyncio.CancelledError:
        await repo.mark_failed(schedule_id, "Publishing interrupted. Check the social accounts for the outcome.")
        raise
    except Exception:
        logger.exception("Publishing failed for schedule %s", schedule_id)
        await repo.session.rollback()
        updated = await repo.mark_failed(schedule_id, "Social publishing failed. Check the connected accounts.")
    else:
        post_ids = {}
        errors = []
        for platform, result in outcome.items():
            if result.get("simulated"):
                errors.append(f"{platform}: connect a live account and provide any required media")
            elif result.get("success"):
                post_ids[platform] = result.get("post_id", "")
            else:
                errors.append(f"{platform}: {result.get('error', 'Publishing failed')}")

        error_message = "; ".join(errors)
        if post_ids:
            updated = await repo.mark_published(schedule_id, post_ids, error_message or None)
        else:
            updated = await repo.mark_failed(schedule_id, error_message or "No platforms published the post")

    if updated is not None:
        await publish_schedule_event(
            status=updated.status,
            published_at=updated.published_at.isoformat() if updated.published_at else None,
            **event,
        )
    return updated
