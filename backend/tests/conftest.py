import asyncio
import json
from collections.abc import AsyncGenerator
from typing import Any
import fakeredis.aioredis as fake_aioredis
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.arq_pool import get_arq
from app.api import auth_routes
from app.core.config import Settings, get_settings
from app.core.redis import get_redis
from app.core.security import create_access_token
from app.db.models import Base
from app.db.repository import UserRepository
from app.db.session import get_session
from app.main import app
from app.ml.mock_generator import MockImageGenerator
from app.services.storage import LocalImageStorage


class MockArqPool:
    """Mock ARQ pool to capture and verify background task enqueuing."""

    def __init__(self) -> None:
        self.enqueued: list[dict[str, Any]] = []

    async def enqueue_job(self, function: str, *args: Any, **kwargs: Any) -> str:
        self.enqueued.append({"function": function, "args": args, "kwargs": kwargs})
        return f"job-{len(self.enqueued)}"


@pytest_asyncio.fixture
async def test_settings(tmp_path: Any) -> Settings:
    """Fixture providing isolated test settings."""
    out_dir = tmp_path / "images"
    out_dir.mkdir(parents=True, exist_ok=True)
    return Settings(
        GENERATOR_BACKEND="mock",
        DATABASE_URL="sqlite+aiosqlite:///:memory:",
        REDIS_URL="redis://localhost:6379/0",
        OUTPUT_DIR=str(out_dir),
        PUBLIC_BASE_URL="http://testserver",
        RATE_LIMIT_PER_MINUTE=5,
        CACHE_TTL_SECONDS=3600,
    )


@pytest_asyncio.fixture
async def test_db_engine():
    """Create in-memory SQLite async engine for tests."""
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest_asyncio.fixture
async def test_session_factory(test_db_engine):
    """Session factory bound to test database engine."""
    return async_sessionmaker(
        bind=test_db_engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )


@pytest_asyncio.fixture
async def db_session(test_session_factory) -> AsyncGenerator[AsyncSession, None]:
    """Isolated database session fixture for repository tests."""
    async with test_session_factory() as session:
        yield session


@pytest_asyncio.fixture
async def fake_redis():
    """Fake Redis instance for unit/integration tests."""
    redis = fake_aioredis.FakeRedis(decode_responses=True)
    yield redis
    await redis.flushall()
    await redis.close()


@pytest_asyncio.fixture
def mock_arq():
    """Mock ARQ pool instance."""
    return MockArqPool()


@pytest_asyncio.fixture
async def client(
    test_session_factory,
    fake_redis,
    mock_arq,
    test_settings,
) -> AsyncGenerator[AsyncClient, None]:
    """HTTPX AsyncClient with overridden dependencies for end-to-end API tests."""

    async def override_get_session():
        async with test_session_factory() as session:
            yield session

    async def override_get_redis():
        yield fake_redis

    async def override_get_arq():
        yield mock_arq

    def override_get_settings():
        return test_settings

    app.dependency_overrides[get_session] = override_get_session
    app.dependency_overrides[get_redis] = override_get_redis
    app.dependency_overrides[get_arq] = override_get_arq
    app.dependency_overrides[get_settings] = override_get_settings

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def generation_client(client, db_session):
    user = await UserRepository(db_session).create(email="generation@example.com", hashed_password="test-hash")
    client.headers["Authorization"] = f"Bearer {create_access_token(subject=user.id)}"
    return client


@pytest.fixture
def google_signup(client, test_settings, monkeypatch):
    test_settings.GOOGLE_CLIENT_ID = "test.apps.googleusercontent.com"
    monkeypatch.setattr(auth_routes, "verify_google_credential", lambda credential, _audience: json.loads(credential))

    async def sign_in(email, name=None, *, subject=None, **overrides):
        config = await client.get("/api/v1/auth/google")
        assert config.status_code == 200
        claims = {
            "sub": subject or email,
            "email": email,
            "name": name,
            "email_verified": True,
            "nonce": config.json()["nonce"],
            **overrides,
        }
        return await client.post("/api/v1/auth/google", json={"credential": json.dumps(claims)})

    return sign_in
