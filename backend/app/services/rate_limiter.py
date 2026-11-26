import logging
from typing import Optional
from fastapi import Depends, HTTPException, Request, status
from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import Settings, get_settings
from app.core.redis import get_redis

logger = logging.getLogger(__name__)


class RateLimiter:
    """Fixed-window Redis rate limiter dependency keyed by client IP address."""

    def __init__(self, requests_per_minute: Optional[int] = None) -> None:
        self.requests_per_minute = requests_per_minute

    async def __call__(
        self,
        request: Request,
        redis: Redis = Depends(get_redis),
        settings: Settings = Depends(get_settings),
    ) -> None:
        limit = self.requests_per_minute or settings.RATE_LIMIT_PER_MINUTE
        if limit <= 0:
            return

        client_ip = self._get_client_ip(request)
        key = f"rate_limit:{client_ip}"

        try:
            # Atomic execution of increment and ttl retrieval
            pipe = redis.pipeline()
            pipe.incr(key)
            pipe.ttl(key)
            results = await pipe.execute()
            current_count: int = results[0]
            ttl: int = results[1]

            # If the key was freshly created without TTL, set 60s expiration
            if ttl == -1 or ttl is None:
                await redis.expire(key, 60)
                ttl = 60

            if current_count > limit:
                retry_after = max(1, ttl)
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Rate limit exceeded. Maximum {limit} requests per minute.",
                    headers={"Retry-After": str(retry_after)},
                )
        except HTTPException:
            raise
        except (RedisError, ConnectionError, OSError) as e:
            logger.error(f"Redis rate limiting failed due to connection error: {e}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Rate limiting service temporarily unavailable.",
            ) from e

    @staticmethod
    def _get_client_ip(request: Request) -> str:
        """Extract client IP handling reverse proxy headers."""
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        real_ip = request.headers.get("X-Real-IP")
        if real_ip:
            return real_ip.strip()
        if request.client:
            return request.client.host
        return "127.0.0.1"


rate_limit_dependency = RateLimiter()
