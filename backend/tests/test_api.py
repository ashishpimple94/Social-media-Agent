from unittest.mock import AsyncMock
from uuid import UUID, uuid4
import pytest
from httpx import AsyncClient

from app.api.auth import get_current_user, get_optional_current_user
from app.core.redis import get_redis
from app.core.security import create_access_token
from app.db.models import User
from app.db.repository import JobRepository, UserRepository
from app.main import app


@pytest.mark.asyncio
async def test_get_unknown_job_returns_404(client: AsyncClient):
    """Ensure accessing non-existent UUID returns HTTP 404."""
    unknown_id = uuid4()
    response = await client.get(f"/api/v1/generations/{unknown_id}")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


@pytest.mark.asyncio
async def test_history_pagination(client: AsyncClient, db_session):
    """Ensure history endpoint supports limit and offset pagination."""
    test_user = User(
        id=uuid4(),
        email="test_pagination@example.com",
        full_name="Pagination Test User",
        hashed_password="hash",
        is_active=True,
    )
    db_session.add(test_user)
    await db_session.commit()
    app.dependency_overrides[get_current_user] = lambda: test_user
    app.dependency_overrides[get_optional_current_user] = lambda: test_user

    try:
        # Create 5 distinct jobs
        for i in range(5):
            created = await client.post(
                "/api/v1/generations",
                json={"prompt": f"History pagination prompt #{i}", "width": 512, "height": 512},
            )
            assert created.status_code == 202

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
        del app.dependency_overrides[get_current_user]
        del app.dependency_overrides[get_optional_current_user]


@pytest.mark.asyncio
async def test_signup_trial_returns_failed_credit_once(client: AsyncClient, db_session, google_signup):
    signup = await google_signup("trial@example.com")
    assert signup.status_code == 200
    token = signup.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    payload = {"prompt": "A trial image of a sunrise", "width": 512, "height": 512}
    endpoint = "/api/v1/generations"

    assert signup.json()["user"]["tokens_remaining"] == 10
    assert (await client.post(endpoint, json=payload)).status_code in (401, 403)
    assert (await client.post(endpoint, headers=headers, json={**payload, "num_images": 2})).status_code == 402
    assert (await client.post("/api/v1/auth/credits/topup", headers=headers, json={"amount": 500})).status_code == 403
    first = await client.post(endpoint, headers=headers, json=payload)
    assert first.status_code == 202
    assert (await client.post(endpoint, headers=headers, json=payload)).status_code == 402

    repo = JobRepository(db_session)
    job_id = UUID(first.json()["id"])
    await repo.mark_failed(job_id, "Test failure")
    await repo.mark_failed(job_id, "Repeated failure")
    balance = await client.get("/api/v1/auth/credits", headers=headers)
    assert balance.json()["tokens_remaining"] == 10

    activity = (await client.get("/api/v1/billing", headers=headers)).json()["entries"]
    assert sorted((e["kind"], e["credits"]) for e in activity) == [("generation", -10), ("refund", 10)]
    retry = await client.post(endpoint, headers=headers, json=payload)
    assert retry.status_code == 202
    await repo.mark_done(UUID(retry.json()["id"]), ["/images/trial.png"])
    balance = await client.get("/api/v1/auth/credits", headers=headers)
    assert balance.json()["tokens_remaining"] == 0


@pytest.mark.asyncio
async def test_admin_can_grant_paid_image_credits(client: AsyncClient, db_session):
    repo = UserRepository(db_session)
    admin = await repo.create(email="admin@example.com", hashed_password="test-hash", role="admin")
    user = await repo.create(email="paid@example.com", hashed_password="test-hash", tokens_total=10)
    user.tokens_used = 10
    await db_session.commit()
    headers = {"Authorization": f"Bearer {create_access_token(subject=user.id)}"}
    request = {"prompt": "Two skyline variations", "width": 512, "height": 512, "num_images": 2}
    assert (await client.post("/api/v1/generations", headers=headers, json=request)).status_code == 402

    grant = await client.post(
        "/api/v1/auth/credits/topup",
        headers={"Authorization": f"Bearer {create_access_token(subject=admin.id)}"},
        json={"amount": 20, "user_id": str(user.id)},
    )
    assert grant.status_code == 200
    assert grant.json()["tokens_remaining"] == 20
    entry = (await client.get("/api/v1/billing", headers=headers)).json()["entries"][0]
    assert entry["kind"] == "grant" and entry["credits"] == 20
    assert (await client.post("/api/v1/generations", headers=headers, json=request)).status_code == 202
    assert (await client.post("/api/v1/generations", headers=headers, json=request)).status_code == 402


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
