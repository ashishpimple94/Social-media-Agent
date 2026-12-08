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


def _is_pg(eng: AsyncEngine) -> bool:
    return "postgresql" in str(eng.url)


async def _safe_add_column(conn, table: str, column: str, col_type: str) -> None:
    """Add a column if it doesn't already exist. Works on both SQLite and PostgreSQL."""
    try:
        async with conn.begin_nested():
            await conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {col_type}"))
        logger.info(f"Migration: added column {table}.{column}")
    except Exception:
        pass  # column already exists or type mismatch — ignore


async def init_db(engine: Optional[AsyncEngine] = None) -> None:
    """Ensure database tables exist, falling back to SQLite if PostgreSQL is unreachable."""
    global _engine, _session_factory
    eng = engine or get_engine()
    from app.db.models import Base  # noqa: deferred to avoid circular import

    # Test connectivity
    try:
        async with eng.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception as exc:
        if _is_pg(eng):
            logger.warning(
                f"PostgreSQL at {eng.url} unreachable ({exc}). "
                "Falling back to SQLite (postpulse.db)."
            )
            await close_engine()
            eng = get_engine("sqlite+aiosqlite:///./postpulse.db")
            # Update globals so every get_session() call uses SQLite
            _engine = eng
            _session_factory = async_sessionmaker(
                bind=eng,
                class_=AsyncSession,
                autoflush=False,
                autocommit=False,
                expire_on_commit=False,
            )
        else:
            raise

    is_pg = _is_pg(eng)

    async with eng.begin() as conn:
        # Create all tables that don't exist yet
        await conn.run_sync(Base.metadata.create_all)

        # ------------------------------------------------------------------
        # Safe column migrations — add new columns to existing tables.
        # PostgreSQL and SQLite use slightly different type syntax.
        # ------------------------------------------------------------------
        json_type = "JSONB" if is_pg else "TEXT"
        ts_type = "TIMESTAMP WITH TIME ZONE" if is_pg else "DATETIME"

        # users table
        await _safe_add_column(conn, "users", "brand_guide", "TEXT")
        await _safe_add_column(conn, "users", "product_faq", "TEXT")
        await _safe_add_column(conn, "users", "brand_profile", json_type)
        await _safe_add_column(conn, "users", "google_subject", "VARCHAR(255)")
        await conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_google_subject ON users (google_subject)"))
        await _safe_add_column(conn, "users", "role", "VARCHAR(50) DEFAULT 'creator'")
        await _safe_add_column(conn, "users", "tier", "VARCHAR(50) DEFAULT 'small_business'")
        await _safe_add_column(conn, "users", "tokens_total", "INTEGER DEFAULT 2000")
        await _safe_add_column(conn, "users", "tokens_used", "INTEGER DEFAULT 0")
        await _safe_add_column(conn, "users", "linkedin_access_token", "VARCHAR(1000)")
        await _safe_add_column(conn, "users", "linkedin_author_urn", "VARCHAR(255)")
        await _safe_add_column(conn, "users", "meta_access_token", "VARCHAR(1000)")
        await _safe_add_column(conn, "users", "instagram_account_id", "VARCHAR(255)")
        await _safe_add_column(conn, "users", "facebook_page_id", "VARCHAR(255)")
        await _safe_add_column(conn, "users", "connected_platforms", json_type)

        # jobs table — social agent + campaign fields
        await _safe_add_column(conn, "jobs", "channels", json_type)
        await _safe_add_column(conn, "jobs", "caption", "TEXT")
        await _safe_add_column(conn, "jobs", "hashtags", "TEXT")
        await _safe_add_column(conn, "jobs", "scheduled_at", ts_type)
        await _safe_add_column(conn, "jobs", "social_format", "VARCHAR(50) DEFAULT 'square'")
        await _safe_add_column(conn, "jobs", "campaign_metadata", json_type)
        await _safe_add_column(conn, "jobs", "enhanced_prompt", "TEXT")
        await _safe_add_column(conn, "jobs", "started_at", ts_type)
        await _safe_add_column(conn, "jobs", "finished_at", ts_type)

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
