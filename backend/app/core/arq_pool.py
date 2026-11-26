import asyncio
import logging
from collections.abc import AsyncGenerator
from typing import Optional
from arq.connections import ArqRedis, RedisSettings, create_pool

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_arq_pool: Optional[ArqRedis] = None
_arq_checked: bool = False


async def get_arq_redis(redis_url: Optional[str] = None) -> Optional[ArqRedis]:
    """Retrieve or initialize the global ARQ client pool with short timeout."""
    global _arq_pool, _arq_checked
    if not _arq_checked:
        _arq_checked = True
        url = redis_url or get_settings().REDIS_URL
        try:
            settings = RedisSettings.from_dsn(url)
            settings.conn_timeout = 1
            settings.conn_retries = 1
            async with asyncio.timeout(0.8):
                _arq_pool = await create_pool(settings)
            logger.info("Connected to ARQ Redis pool successfully.")
        except Exception as exc:
            logger.warning(
                f"ARQ Redis unavailable ({exc}). Autonomous in-process background worker will be used."
            )
            _arq_pool = None
    return _arq_pool


async def close_arq_pool() -> None:
    """Close the ARQ client pool on shutdown."""
    global _arq_pool, _arq_checked
    _arq_checked = False
    if _arq_pool is not None:
        try:
            await _arq_pool.close()
        except Exception:
            pass
        _arq_pool = None


async def get_arq() -> AsyncGenerator[Optional[ArqRedis], None]:
    """FastAPI dependency yielding an ARQ Redis pool instance or None."""
    pool = await get_arq_redis()
    yield pool
