"""Server-Sent Events endpoint for real-time job and schedule updates."""

import asyncio
import json
import logging
from typing import AsyncGenerator, Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_optional_current_user, security_optional
from app.core.events import get_job_channel, get_schedule_channel
from app.core.redis import get_redis_client
from app.db.session import get_session

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/stream", tags=["Real-Time Events"])


async def _event_stream(
    user_id: Optional[str],
    job_id: Optional[str],
) -> AsyncGenerator[str, None]:
    redis = get_redis_client()
    is_fake = type(redis).__name__ == "FakeRedis"

    if is_fake:
        # Graceful degradation: heartbeat-only when Redis unavailable
        yield f"data: {json.dumps({'type': 'connected', 'user_id': user_id, 'realtime': False})}\n\n"
        while True:
            yield ": heartbeat\n\n"
            await asyncio.sleep(25)
        return

    pubsub = redis.pubsub()
    try:
        await pubsub.subscribe(get_job_channel(), get_schedule_channel())
        yield f"data: {json.dumps({'type': 'connected', 'user_id': user_id, 'realtime': True})}\n\n"

        heartbeat_at = asyncio.get_event_loop().time()
        while True:
            message = await pubsub.get_message(
                ignore_subscribe_messages=True, timeout=1.0
            )
            if message and message.get("type") == "message":
                try:
                    payload = json.loads(message.get("data", ""))
                except json.JSONDecodeError:
                    continue

                # Per-user and per-job filtering
                ev_user = payload.get("user_id")
                ev_job = payload.get("job_id")
                if ev_user != user_id:
                    continue
                if job_id and ev_job and ev_job != job_id:
                    continue

                yield f"data: {json.dumps(payload)}\n\n"

            now = asyncio.get_event_loop().time()
            if now - heartbeat_at >= 25.0:
                yield ": heartbeat\n\n"
                heartbeat_at = now

    except asyncio.CancelledError:
        logger.info(f"SSE client disconnected — user={user_id}")
    except Exception as exc:
        logger.warning(f"SSE stream error: {exc}")
        yield f"data: {json.dumps({'type': 'error', 'detail': str(exc)})}\n\n"
    finally:
        try:
            await pubsub.unsubscribe()
            await pubsub.aclose()
        except Exception:
            pass


@router.get("/events", summary="Real-time SSE stream for job and schedule updates")
async def stream_events(
    job_id: Optional[str] = Query(default=None),
    token: Optional[str] = Query(default=None),
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_optional),
    session: AsyncSession = Depends(get_session),
) -> StreamingResponse:
    if credentials is None and token:
        credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    current_user = await get_optional_current_user(credentials, session)
    user_id = str(current_user.id) if current_user else None
    await session.close()
    return StreamingResponse(
        _event_stream(user_id=user_id, job_id=job_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )
