import logging
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_optional_current_user
from app.db.models import User
from app.db.repository import JobRepository, ScheduleRepository
from app.db.session import get_session
from app.schemas import (
    CreateScheduleRequest,
    ScheduleListResponse,
    ScheduledPostResponse,
    ScheduleStatus,
)
from app.services.publisher import get_social_publisher

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/schedules", tags=["Automated Post Scheduling"])


def get_optimal_peak_time(base_time: Optional[datetime] = None) -> datetime:
    """Calculate the next AI-recommended high-engagement slot (10:00 AM or 6:30 PM)."""
    now = base_time or datetime.now(timezone.utc)
    # Check today's 10:00 AM and 18:30 PM
    slot_morning = now.replace(hour=10, minute=0, second=0, microsecond=0)
    slot_evening = now.replace(hour=18, minute=30, second=0, microsecond=0)

    if now < slot_morning - timedelta(minutes=15):
        return slot_morning
    elif now < slot_evening - timedelta(minutes=15):
        return slot_evening
    else:
        # Tomorrow morning 10:00 AM
        return (now + timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0)


@router.post("", response_model=ScheduledPostResponse, status_code=status.HTTP_201_CREATED)
async def create_scheduled_post(
    req: CreateScheduleRequest,
    session: AsyncSession = Depends(get_session),
    user: Optional[User] = Depends(get_optional_current_user),
) -> ScheduledPostResponse:
    """Create and queue an automated social media post for Instagram, LinkedIn, and Facebook."""
    user_id = user.id if user else None
    resolved_image_url = req.image_url

    # If job_id is provided and image_url is missing, pull from Job entity
    if req.job_id and not resolved_image_url:
        job_repo = JobRepository(session)
        job = await job_repo.get(req.job_id)
        if job and job.image_urls:
            resolved_image_url = job.image_urls[0]

    scheduled_dt = req.scheduled_at
    if req.auto_slot:
        scheduled_dt = get_optimal_peak_time(scheduled_dt)

    # Ensure scheduled time has timezone
    if scheduled_dt.tzinfo is None:
        scheduled_dt = scheduled_dt.replace(tzinfo=timezone.utc)

    repo = ScheduleRepository(session)
    post = await repo.create(
        user_id=user_id,
        job_id=req.job_id,
        image_url=resolved_image_url,
        platforms=req.platforms,
        caption=req.caption,
        hashtags=req.hashtags,
        scheduled_at=scheduled_dt,
    )

    # If scheduled_at is right now (within 60s), execute publish immediately
    now = datetime.now(timezone.utc)
    if scheduled_dt <= now + timedelta(seconds=60):
        logger.info(f"Scheduled post {post.id} scheduled for immediate dispatch.")
        await repo.mark_publishing(post.id)
        publisher = get_social_publisher()

        user_creds = {}
        if user:
            user_creds = {
                "linkedin_access_token": getattr(user, "linkedin_access_token", None),
                "linkedin_author_urn": getattr(user, "linkedin_author_urn", None),
                "meta_access_token": getattr(user, "meta_access_token", None),
                "instagram_account_id": getattr(user, "instagram_account_id", None),
                "facebook_page_id": getattr(user, "facebook_page_id", None),
            }

        outcome = await publisher.dispatch_multi_channel(
            platforms=post.platforms,
            caption=post.caption,
            image_url=post.image_url,
            hashtags=post.hashtags,
            user_credentials=user_creds,
        )
        post_ids = {k: v.get("post_id", "") for k, v in outcome.items() if isinstance(v, dict)}
        updated = await repo.mark_published(post.id, platform_post_ids=post_ids)
        if updated:
            return updated.to_response()

    return post.to_response()


@router.get("", response_model=ScheduleListResponse)
async def list_scheduled_posts(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
    user: Optional[User] = Depends(get_optional_current_user),
) -> ScheduleListResponse:
    """Retrieve all upcoming, published, and historical scheduled posts."""
    user_id = user.id if user else None
    repo = ScheduleRepository(session)

    items, total = await repo.list_user_schedules(
        user_id=user_id,
        status=status_filter,
        limit=limit,
        offset=offset,
    )

    scheduled_items, scheduled_total = await repo.list_user_schedules(user_id=user_id, status="scheduled")
    published_items, published_total = await repo.list_user_schedules(user_id=user_id, status="published")

    return ScheduleListResponse(
        items=[item.to_response() for item in items],
        total=total,
        scheduled_count=scheduled_total,
        published_count=published_total,
    )


@router.get("/{schedule_id}", response_model=ScheduledPostResponse)
async def get_scheduled_post(
    schedule_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: Optional[User] = Depends(get_optional_current_user),
) -> ScheduledPostResponse:
    """Fetch details of a single scheduled post."""
    repo = ScheduleRepository(session)
    post = await repo.get(schedule_id)
    if not post:
        raise HTTPException(status_code=404, detail="Scheduled post not found")
    if user and post.user_id and post.user_id != user.id:
        raise HTTPException(status_code=403, detail="Permission denied")
    return post.to_response()


@router.delete("/{schedule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_scheduled_post(
    schedule_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: Optional[User] = Depends(get_optional_current_user),
) -> None:
    """Cancel a pending scheduled post."""
    repo = ScheduleRepository(session)
    user_id = user.id if user else None
    success = await repo.cancel(schedule_id, user_id=user_id)
    if not success:
        raise HTTPException(status_code=400, detail="Cannot cancel post (not found or already published)")


@router.post("/{schedule_id}/publish-now", response_model=ScheduledPostResponse)
async def publish_now(
    schedule_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: Optional[User] = Depends(get_optional_current_user),
) -> ScheduledPostResponse:
    """Trigger immediate publishing of a scheduled post across all chosen platforms."""
    repo = ScheduleRepository(session)
    post = await repo.get(schedule_id)
    if not post:
        raise HTTPException(status_code=404, detail="Scheduled post not found")
    if user and post.user_id and post.user_id != user.id:
        raise HTTPException(status_code=403, detail="Permission denied")

    await repo.mark_publishing(schedule_id)
    publisher = get_social_publisher()

    user_creds = {}
    if user:
        user_creds = {
            "linkedin_access_token": getattr(user, "linkedin_access_token", None),
            "linkedin_author_urn": getattr(user, "linkedin_author_urn", None),
            "meta_access_token": getattr(user, "meta_access_token", None),
            "instagram_account_id": getattr(user, "instagram_account_id", None),
            "facebook_page_id": getattr(user, "facebook_page_id", None),
        }

    outcome = await publisher.dispatch_multi_channel(
        platforms=post.platforms,
        caption=post.caption,
        image_url=post.image_url,
        hashtags=post.hashtags,
        user_credentials=user_creds,
    )
    post_ids = {k: v.get("post_id", "") for k, v in outcome.items() if isinstance(v, dict)}
    updated = await repo.mark_published(schedule_id, platform_post_ids=post_ids)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to record publication status")
    return updated.to_response()
