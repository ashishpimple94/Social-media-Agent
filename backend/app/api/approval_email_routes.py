"""Send campaign previews to selected reviewers."""
import asyncio
import logging
import json
import time
from hashlib import sha256
from uuid import UUID
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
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
from app.services.approval_email import PLATFORMS, ReviewDraft, build_message, generated_caption, send_message, normalize_recipients, new_review_token, review_token_key, guest_review_url, REVIEW_TTL, smtp_error_message

router = APIRouter(prefix="/api/v1/approval-email", tags=["Campaign approval email"])
logger = logging.getLogger(__name__)


class ApprovalEmailRequest(BaseModel):
    recipients: list[str] | None = Field(default=None, min_length=1, max_length=3)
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
    try:
        recipients = normalize_recipients(request.recipients if request.recipients is not None else [user.email])
        guest_review_url(settings.PUBLIC_BASE_URL, new_review_token())
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None
    owner_id = str(user.id)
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
            pipe.incrby(key, len(recipients))
            pipe.expire(key, 3600, nx=True)
            count, _ = await pipe.execute()
        if count > 100:
            raise HTTPException(429, "Email sending limit reached. Try again later.")
        async with redis.pipeline(transaction=True) as pipe:
            key = f"approval-email:user-hour:{owner_id}"
            pipe.incrby(key, len(recipients))
            pipe.expire(key, 3600, nx=True)
            for email in recipients:
                key = "approval-email:destination:" + sha256(email.lower().encode()).hexdigest()
                pipe.incr(key)
                pipe.expire(key, 3600, nx=True)
            limits = await pipe.execute()
        if limits[0] > 15 or any(n > 10 for n in limits[2::2]):
            raise HTTPException(429, "Email sending limit reached. Try again later.")
    except (RedisError, OSError, ConnectionError):
        raise HTTPException(503, "Email sending is temporarily unavailable.") from None
    await session.rollback()
    sent, failed = [], []
    for recipient in recipients:
        token = new_review_token()
        key = review_token_key(token)
        review_key = f"approval-email:review:{key}"
        link = guest_review_url(settings.PUBLIC_BASE_URL, token)
        snapshot = {
            "owner_id": owner_id, "recipient": recipient, "created_at": int(time.time()),
            "drafts": [{"platform": d.platform, "image_url": d.image_url, "caption": d.caption, "hashtags": d.hashtags} for d in drafts],
        }
        try:
            async with redis.pipeline(transaction=True) as pipe:
                pipe.set(review_key, json.dumps(snapshot), ex=REVIEW_TTL)
                for job_id in request.job_ids:
                    index = f"approval-email:job:{job_id}"
                    pipe.zadd(index, {key: snapshot["created_at"]})
                    pipe.zremrangebyscore(index, "-inf", snapshot["created_at"] - REVIEW_TTL)
                    pipe.expire(index, REVIEW_TTL)
                await pipe.execute()
        except (RedisError, OSError):
            failed.append({"recipient": recipient, "message": "Review links temporarily unavailable."})
            continue

        def deliver():
            message = build_message(recipient=recipient, sender=settings.SMTP_FROM_EMAIL,
                                    base=settings.PUBLIC_BASE_URL, output_dir=settings.OUTPUT_DIR, drafts=drafts,
                                    shared_image_index=request.shared_image_index,
                                    shared_caption_tone=request.shared_caption_tone, guest_link=link)
            send_message(settings, message)

        try:
            await asyncio.to_thread(deliver)
            sent.append(recipient)
        except Exception as exc:
            logger.warning("Approval email failed (%s)", type(exc).__name__)
            failed.append({"recipient": recipient, "message": smtp_error_message(exc)})
            try:
                await redis.delete(review_key)
            except RedisError:
                logger.warning("Could not revoke failed email review link.")
    if not sent:
        raise HTTPException(502, failed[0]["message"] if failed else "Could not send approval email.")
    return {"status": "partial" if failed else "sent", "recipient": sent[0], "recipients": sent, "failed": failed, "draft_count": len(drafts)}


class GuestReviewRequest(BaseModel):
    token: str = Field(min_length=43, max_length=43)


class GuestDecision(GuestReviewRequest):
    decision: Literal["approved", "changes_requested"]


async def load_guest_review(token: str, redis: Redis):
    try:
        key = review_token_key(token)
    except ValueError:
        raise HTTPException(404, "Invalid or expired review link.") from None
    record = await redis.get(f"approval-email:review:{key}")
    if not record:
        raise HTTPException(404, "Invalid or expired review link.")
    return key, json.loads(record)


@router.post("/review")
async def guest_review(request: GuestReviewRequest, response: Response, redis: Redis = Depends(get_redis)):
    response.headers["Cache-Control"] = "no-store"
    key, record = await load_guest_review(request.token, redis)
    decision = await redis.get(f"approval-email:decision:{key}")
    return {"drafts": record["drafts"], "decision": decision or "pending"}


@router.post("/review/decision")
async def guest_decision(request: GuestDecision, response: Response, redis: Redis = Depends(get_redis)):
    response.headers["Cache-Control"] = "no-store"
    key, record = await load_guest_review(request.token, redis)
    ttl = record["created_at"] + REVIEW_TTL - int(time.time())
    if ttl <= 0:
        raise HTTPException(404, "Invalid or expired review link.")
    decision_key = f"approval-email:decision:{key}"
    await redis.set(decision_key, request.decision, ex=ttl, nx=True)
    decision = await redis.get(decision_key)
    return {"decision": decision or request.decision}


@router.get("/status/{job_id}")
async def approval_status(job_id: UUID, response: Response, user: User = Depends(get_current_user),
                          session: AsyncSession = Depends(get_session), redis: Redis = Depends(get_redis)):
    response.headers["Cache-Control"] = "no-store"
    job = await JobRepository(session).get(job_id)
    if job is None or job.user_id != user.id:
        raise HTTPException(404, "Draft not found.")
    owner_id = str(user.id)
    await session.rollback()
    keys = await redis.zrevrange(f"approval-email:job:{job_id}", 0, 29)
    if not keys:
        return []
    records = await redis.mget([f"approval-email:review:{key}" for key in keys])
    decisions = await redis.mget([f"approval-email:decision:{key}" for key in keys])
    result = []
    for raw, decision in zip(records, decisions):
        if raw:
            record = json.loads(raw)
            if record["owner_id"] == owner_id:
                result.append({"recipient": record["recipient"], "created_at": record["created_at"], "decision": decision or "pending"})
    return result
