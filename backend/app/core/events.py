"""Real-time event bus using Redis Pub/Sub.

Workers publish job status transitions here; the FastAPI SSE endpoint
subscribes and streams them directly to connected browsers.
"""

import json
import logging
from typing import Any, Optional

from app.core.redis import get_redis_client

logger = logging.getLogger(__name__)

# Redis channel prefix
_CHANNEL_JOB = "job_events"
_CHANNEL_SCHEDULE = "schedule_events"


async def publish_job_event(
    job_id: str,
    status: str,
    user_id: Optional[str] = None,
    image_urls: Optional[list[str]] = None,
    error: Optional[str] = None,
    extra: Optional[dict[str, Any]] = None,
) -> None:
    """Publish a job status-change event to the Redis channel.

    Called by the worker after every state transition (queued→running,
    running→done, running→failed) so the SSE endpoint can push it to
    the right browser session.
    """
    payload: dict[str, Any] = {
        "type": "job_update",
        "job_id": job_id,
        "status": status,
        "user_id": user_id,
        "image_urls": image_urls or [],
        "error": error,
    }
    if extra:
        payload.update(extra)

    try:
        redis = get_redis_client()
        await redis.publish(_CHANNEL_JOB, json.dumps(payload))
    except Exception as exc:
        # Pub/Sub failures must never crash the worker
        logger.warning(f"Failed to publish job event for {job_id}: {exc}")


async def publish_schedule_event(
    schedule_id: str,
    status: str,
    job_id: Optional[str] = None,
    user_id: Optional[str] = None,
    image_url: Optional[str] = None,
    platforms: Optional[list[str]] = None,
    caption: Optional[str] = None,
    scheduled_at: Optional[str] = None,
    published_at: Optional[str] = None,
) -> None:
    """Publish a schedule status-change event (created / published / failed)."""
    payload: dict[str, Any] = {
        "type": "schedule_update",
        "schedule_id": schedule_id,
        "status": status,
        "job_id": job_id,
        "user_id": user_id,
        "image_url": image_url,
        "platforms": platforms or [],
        "caption": caption,
        "scheduled_at": scheduled_at,
        "published_at": published_at,
    }
    try:
        redis = get_redis_client()
        await redis.publish(_CHANNEL_SCHEDULE, json.dumps(payload))
    except Exception as exc:
        logger.warning(f"Failed to publish schedule event for {schedule_id}: {exc}")


def get_job_channel() -> str:
    return _CHANNEL_JOB


def get_schedule_channel() -> str:
    return _CHANNEL_SCHEDULE
