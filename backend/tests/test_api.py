from unittest.mock import AsyncMock
from uuid import uuid4
import pytest
from httpx import AsyncClient

from app.api.auth import get_optional_current_user
from app.core.redis import get_redis
from app.db.models import User
from app.main import app


@pytest.mark.asyncio
async def test_get_unknown_job_returns_404(client: AsyncClient):
    """Ensure accessing non-existent UUID returns HTTP 404."""
    unknown_id = uuid4()
    response = await client.get(f"/api/v1/generations/{unknown_id}")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


@pytest.mark.asyncio
async def test_history_pagination(client: AsyncClient):
    """Ensure history endpoint supports limit and offset pagination."""
    test_user = User(
        id=uuid4(),
        email="test_pagination@example.com",
        full_name="Pagination Test User",
        hashed_password="hash",
        is_active=True,
    )
    app.dependency_overrides[get_optional_current_user] = lambda: test_user

    try:
        # Create 5 distinct jobs
        for i in range(5):
            await client.post(
                "/api/v1/generations",
                json={"prompt": f"History pagination prompt #{i}", "width": 512, "height": 512},
            )

        # Page 1: limit 2, offset 0
        page1 = await client.get("/api/v1/generations?limit=2&offset=0")
        assert page1.status_code == 200
        data1 = page1.json()
        assert len(data1["items"]) == 2
        assert data1["total"] == 5
        assert data1["limit"] == 2
        assert data1["offset"] == 0

        # Page 2: limit 2, offset 2
        page2 = await client.get("/api/v1/generations?limit=2&offset=2")
        assert page2.status_code == 200
        data2 = page2.json()
        assert len(data2["items"]) == 2
        assert data2["offset"] == 2

        # Page 3: limit 2, offset 4
        page3 = await client.get("/api/v1/generations?limit=2&offset=4")
        assert page3.status_code == 200
        data3 = page3.json()
        assert len(data3["items"]) == 1
    finally:
        del app.dependency_overrides[get_optional_current_user]


@pytest.mark.asyncio
async def test_health_check_healthy(client: AsyncClient):
    """Ensure health endpoint returns 200 when DB and Redis are up."""
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "up"
    assert data["redis"] == "up"


@pytest.mark.asyncio
async def test_health_check_fails_when_redis_is_down(client: AsyncClient):
    """Ensure health endpoint returns 503 when Redis ping fails."""
    failing_redis = AsyncMock()
    failing_redis.ping.side_effect = RuntimeError("Redis connection error")

    app.dependency_overrides[get_redis] = lambda: failing_redis

    try:
        response = await client.get("/api/v1/health")
        assert response.status_code == 503
        data = response.json()["detail"]
        assert data["status"] == "unhealthy"
        assert data["redis"] == "down"
    finally:
        del app.dependency_overrides[get_redis]
