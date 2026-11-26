import asyncio
import logging
from collections.abc import AsyncGenerator
from typing import Optional
import redis.asyncio as aioredis
from redis.asyncio import Redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_redis_pool: Optional[Redis] = None
_is_fake: bool = False
_redis_initialized: bool = False


async def init_redis(redis_url: Optional[str] = None) -> Redis:
    """Initialize Redis client pool with automatic fallback to FakeRedis if server is offline."""
    global _redis_pool, _is_fake, _redis_initialized
    if _redis_initialized and _redis_pool is not None:
        return _redis_pool

    _redis_initialized = True
    url = redis_url or get_settings().REDIS_URL
    try:
        client = aioredis.from_url(
            url,
            encoding="utf-8",
            decode_responses=True,
            socket_connect_timeout=0.6,
        )
        async with asyncio.timeout(0.6):
            await client.ping()
        _redis_pool = client
        _is_fake = False
        logger.info(f"Connected to Redis server at {url}")
        return _redis_pool
    except Exception as exc:
        logger.warning(
            f"Redis server at {url} offline ({exc}). "
            "Falling back to in-memory FakeRedis (zero external dependencies)."
        )
        try:
            if 'client' in locals():
                await client.aclose()
        except Exception:
            pass

        import fakeredis.aioredis
        _redis_pool = fakeredis.aioredis.FakeRedis(decode_responses=True)
        _is_fake = True
        return _redis_pool


def get_redis_client(redis_url: Optional[str] = None) -> Redis:
    """Retrieve the global async Redis client. Defaults to FakeRedis if not initialized."""
    global _redis_pool, _redis_initialized
    if _redis_pool is None:
        try:
            import fakeredis.aioredis
            _redis_pool = fakeredis.aioredis.FakeRedis(decode_responses=True)
            _redis_initialized = True
        except Exception:
            url = redis_url or get_settings().REDIS_URL
            _redis_pool = aioredis.from_url(
                url,
                encoding="utf-8",
                decode_responses=True,
            )
    return _redis_pool


async def close_redis() -> None:
    """Close the Redis client pool on shutdown."""
    global _redis_pool, _redis_initialized
    _redis_initialized = False
    if _redis_pool is not None:
        try:
            if hasattr(_redis_pool, "aclose"):
                await _redis_pool.aclose()
            elif hasattr(_redis_pool, "close"):
                await _redis_pool.close()
        except Exception:
            pass
        _redis_pool = None


async def get_redis() -> AsyncGenerator[Redis, None]:
    """FastAPI dependency for accessing the async Redis connection."""
    client = get_redis_client()
    yield client
