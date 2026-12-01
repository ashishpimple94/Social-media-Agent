import logging
from collections.abc import AsyncGenerator
from typing import Optional
from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_engine: Optional[AsyncEngine] = None
_session_factory: Optional[async_sessionmaker[AsyncSession]] = None


def get_engine(database_url: Optional[str] = None) -> AsyncEngine:
    """Retrieve or create the global async database engine."""
    global _engine, _session_factory
    url = database_url or get_settings().DATABASE_URL
    if _engine is None or (database_url and str(_engine.url) != database_url):
        connect_args = {}
        if "sqlite" in str(url):
            connect_args = {"check_same_thread": False}

        _engine = create_async_engine(
            url,
            echo=False,
            future=True,
            pool_pre_ping=True,
            connect_args=connect_args,
        )
        _session_factory = async_sessionmaker(
            bind=_engine,
            class_=AsyncSession,
            autoflush=False,
            autocommit=False,
            expire_on_commit=False,
        )
    return _engine


def get_session_factory(database_url: Optional[str] = None) -> async_sessionmaker[AsyncSession]:
    """Retrieve or create the global async session factory."""
    global _session_factory
    if _session_factory is None:
        get_engine(database_url)
    assert _session_factory is not None
    return _session_factory


async def init_db(engine: Optional[AsyncEngine] = None) -> None:
    """Ensure database tables exist, falling back to SQLite if PostgreSQL is unreachable."""
    global _engine, _session_factory
    eng = engine or get_engine()
    from app.db.models import Base  # noqa: deferred to avoid circular import

    # Test connectivity with short timeout
    try:
        async with eng.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception as exc:
        if "postgresql" in str(eng.url):
            logger.warning(
                f"PostgreSQL connection to {eng.url} failed ({exc}). "
                "Falling back automatically to local SQLite database (postpulse.db)."
            )
            # Close the broken engine AND update the globals so get_session uses SQLite
            await close_engine()
            eng = get_engine("sqlite+aiosqlite:///./postpulse.db")
            _engine = eng
            _session_factory = async_sessionmaker(
                bind=eng,
                class_=AsyncSession,
                autoflush=False,
                autocommit=False,
                expire_on_commit=False,
            )
        else:
            raise exc

    # Create tables if not present
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

        # Safe migration for new columns in existing tables
        for stmt in [
            "ALTER TABLE users ADD COLUMN role VARCHAR(50) DEFAULT 'admin'",
            "ALTER TABLE users ADD COLUMN tier VARCHAR(50) DEFAULT 'enterprise'",
            "ALTER TABLE users ADD COLUMN tokens_total INTEGER DEFAULT 2000",
            "ALTER TABLE users ADD COLUMN tokens_used INTEGER DEFAULT 0",
            "ALTER TABLE users ADD COLUMN linkedin_access_token VARCHAR(1000)",
            "ALTER TABLE users ADD COLUMN linkedin_author_urn VARCHAR(255)",
            "ALTER TABLE users ADD COLUMN meta_access_token VARCHAR(1000)",
            "ALTER TABLE users ADD COLUMN instagram_account_id VARCHAR(255)",
            "ALTER TABLE users ADD COLUMN facebook_page_id VARCHAR(255)",
            "ALTER TABLE users ADD COLUMN connected_platforms JSON DEFAULT '{}'",
            "ALTER TABLE jobs ADD COLUMN campaign_metadata TEXT DEFAULT '{}'",
            "ALTER TABLE jobs ADD COLUMN enhanced_prompt TEXT",
            "ALTER TABLE jobs ADD COLUMN started_at TIMESTAMP WITH TIME ZONE",
            "ALTER TABLE jobs ADD COLUMN finished_at TIMESTAMP WITH TIME ZONE",
        ]:
            try:
                await conn.execute(text(stmt))
            except Exception:
                pass

    logger.info(f"Database schema initialized successfully using: {eng.url.drivername}")


async def close_engine() -> None:
    """Dispose the database engine on shutdown."""
    global _engine, _session_factory
    if _engine is not None:
        await _engine.dispose()
        _engine = None
        _session_factory = None


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency for obtaining an isolated async database session."""
    factory = get_session_factory()
    async with factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
