"""Send completed campaign previews to the signed-in account's own email."""
import asyncio
import logging
from uuid import UUID
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from redis.asyncio import Redis
from redis.exceptions import RedisError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_current_user
from app.core.config import Settings, get_settings
from app.core.redis import get_redis
from app.db.models import User
from app.db.repository import JobRepository
from app.db.session import get_session
from app.services.approval_email import PLATFORMS, ReviewDraft, build_message, generated_caption, send_message

router = APIRouter(prefix="/api/v1/approval-email", tags=["Campaign approval email"])
logger = logging.getLogger(__name__)


class ApprovalEmailRequest(BaseModel):
    job_ids: list[UUID] = Field(min_length=1, max_length=3)
    shared_image_index: int | None = Field(default=None, ge=0, le=20)
    shared_caption_tone: Literal["engaging", "short", "professional", "emotional"] | None = None


@router.post("")
async def email_campaign(
    request: ApprovalEmailRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
    redis: Redis = Depends(get_redis),
):
    if not all((settings.SMTP_HOST, settings.SMTP_USERNAME, settings.SMTP_PASSWORD, settings.SMTP_FROM_EMAIL)):
        raise HTTPException(503, "Approval email is not configured. Contact your workspace administrator.")
    if len(set(request.job_ids)) != len(request.job_ids):
        raise HTTPException(422, "Choose distinct drafts.")
    if request.shared_image_index is not None and len(request.job_ids) != 1:
        raise HTTPException(422, "Shared-image review requires a single draft.")
    if request.shared_caption_tone is not None and request.shared_image_index is None:
        raise HTTPException(422, "Caption tone is only supported for shared-image review.")
    repo = JobRepository(session)
    drafts, platforms = [], set()
    for job_id in request.job_ids:
        job = await repo.get(job_id)
        if job is None or job.user_id != user.id:
            raise HTTPException(404, "Draft not found.")
        response = job.to_response()
        if response.status != "done" or not response.image_urls:
            raise HTTPException(409, "Wait until all drafts finish generating.")
        if request.shared_image_index is not None:
            index = request.shared_image_index
            if index >= len(response.image_urls):
                raise HTTPException(422, "Select an existing generated image.")
            channel = response.channels[0] if response.channels else ""
            caption = (response.platform_captions or {}).get(channel) or response.caption or ""
            hashtags = (response.platform_hashtags or {}).get(channel)
            if hashtags is None:
                hashtags = response.hashtags or ""
            if request.shared_caption_tone is not None:
                caption = generated_caption(response.caption or "", response.cta, response.request.brand_name, request.shared_caption_tone)
                hashtags = response.hashtags or ""
            if not caption.strip():
                raise HTTPException(409, "This draft needs a generated caption.")
            for platform in PLATFORMS:
                drafts.append(ReviewDraft(job_id, platform, response.image_urls[index], caption, hashtags))
            continue
        if len(response.channels) != 1 or response.channels[0] not in PLATFORMS:
            raise HTTPException(422, "Select separate platform drafts from Quick Campaign.")
        platform = response.channels[0]
        if platform in platforms:
            raise HTTPException(422, "Choose only one draft per platform.")
        platforms.add(platform)
        caption = (response.platform_captions or {}).get(platform) or response.caption or ""
        if not caption.strip():
            raise HTTPException(409, "Each draft needs a caption before sending.")
        hashtags = (response.platform_hashtags or {}).get(platform) or response.hashtags or ""
        drafts.append(ReviewDraft(job_id, platform, response.image_urls[0], caption, hashtags))
    # Prevent double-clicks, repeated requests and unlimited global mail traffic.
    try:
        if not await redis.set(f"approval-email:cooldown:{user.id}", "1", ex=60, nx=True):
            raise HTTPException(429, "Please wait one minute before sending another approval email.")
        async with redis.pipeline(transaction=True) as pipe:
            key = "approval-email:global-limit"
            pipe.incr(key)
            pipe.expire(key, 3600, nx=True)
            count, _ = await pipe.execute()
        if count > 100:
            raise HTTPException(429, "Email sending limit reached. Try again later.")
    except (RedisError, OSError, ConnectionError):
        raise HTTPException(503, "Email sending is temporarily unavailable.") from None
    # Release database resources before the outbound SMTP connection.
    recipient = user.email
    await session.rollback()

    def deliver():
        message = build_message(recipient=recipient, sender=settings.SMTP_FROM_EMAIL,
                                base=settings.PUBLIC_BASE_URL, output_dir=settings.OUTPUT_DIR, drafts=drafts,
                                shared_image_index=request.shared_image_index,
                                shared_caption_tone=request.shared_caption_tone)
        send_message(settings, message)

    try:
        await asyncio.to_thread(deliver)
    except Exception as exc:
        logger.warning("Approval email failed (%s)", type(exc).__name__)
        raise HTTPException(502, "Could not send approval email. Check SMTP configuration or try again later.") from None
    return {"status": "sent", "recipient": recipient, "draft_count": len(drafts)}
