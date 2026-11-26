import hashlib
import json
import logging
from typing import Optional
from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import Settings, get_settings
from app.schemas import GenerationRequest

logger = logging.getLogger(__name__)


def compute_cache_key(request: GenerationRequest) -> Optional[str]:
    """Compute deterministic cache key ONLY when a seed is provided.
    
    If no seed is provided, generation is non-deterministic and must not be cached.
    """
    if request.seed is None:
        return None

    canonical = (
        f"{request.prompt.strip()}|"
        f"{(request.negative_prompt or '').strip()}|"
        f"{request.width}|{request.height}|"
        f"{request.steps}|{request.guidance_scale:.4f}|"
        f"{request.seed}|{request.num_images}|"
        f"{getattr(request, 'enhance_prompt', False)}"
    )
    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    return f"gen_cache:{digest}"


def compute_prompt_hash(request: GenerationRequest) -> str:
    """Compute indexed prompt hash for database querying."""
    canonical = (
        f"{request.prompt.strip()}|{request.width}x{request.height}|"
        f"{request.seed}|{getattr(request, 'enhance_prompt', False)}"
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


class GenerationCache:
    """Redis-backed cache for deterministic generation results."""

    def __init__(self, redis: Redis, settings: Optional[Settings] = None) -> None:
        self.redis = redis
        self.settings = settings or get_settings()

    async def get(self, request: GenerationRequest) -> Optional[list[str]]:
        """Retrieve cached image URLs if available."""
        key = compute_cache_key(request)
        if not key:
            return None

        try:
            val = await self.redis.get(key)
            if val:
                urls = json.loads(val)
                if isinstance(urls, list) and len(urls) == request.num_images:
                    return urls
        except (RedisError, Exception) as e:
            logger.warning(f"Cache lookup failed for key {key}: {e}")
        return None

    async def set(self, request: GenerationRequest, image_urls: list[str]) -> None:
        """Store image URLs in cache with configured TTL."""
        key = compute_cache_key(request)
        if not key or not image_urls:
            return

        try:
            await self.redis.set(
                key,
                json.dumps(image_urls),
                ex=self.settings.CACHE_TTL_SECONDS,
            )
        except (RedisError, Exception) as e:
            logger.warning(f"Cache set failed for key {key}: {e}")
