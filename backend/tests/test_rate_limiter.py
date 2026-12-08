from unittest.mock import AsyncMock, MagicMock
import pytest
from httpx import AsyncClient
from redis.exceptions import ConnectionError as RedisConnectionError

from app.core.redis import get_redis
from app.main import app


@pytest.mark.asyncio
async def test_rate_limiter_returns_429_with_retry_after(generation_client: AsyncClient):
    """Ensure rate limiter returns 429 with Retry-After header once limit is exceeded."""
    payload = {"prompt": "Testing rate limit", "width": 512, "height": 512}

    # test_settings configured RATE_LIMIT_PER_MINUTE = 5
    for _ in range(5):
        resp = await generation_client.post("/api/v1/generations", json=payload)
        assert resp.status_code == 202

    # 6th request must exceed quota
    blocked = await generation_client.post("/api/v1/generations", json=payload)
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers
    retry_after = int(blocked.headers["Retry-After"])
    assert retry_after >= 1


@pytest.mark.asyncio
async def test_rate_limiter_returns_503_when_redis_unreachable(generation_client: AsyncClient):
    """Ensure 503 is returned if Redis is down during rate limiting check."""
    failing_redis = MagicMock()
    pipe_mock = MagicMock()
    pipe_mock.incr = MagicMock()
    pipe_mock.ttl = MagicMock()
    pipe_mock.execute = AsyncMock(side_effect=RedisConnectionError("Redis connection refused"))
    failing_redis.pipeline.return_value = pipe_mock

    async def override_failing_redis():
        yield failing_redis

    app.dependency_overrides[get_redis] = override_failing_redis

    try:
        response = await generation_client.post(
            "/api/v1/generations",
            json={"prompt": "Valid test prompt", "width": 512, "height": 512},
        )
        assert response.status_code == 503
    finally:
        del app.dependency_overrides[get_redis]
