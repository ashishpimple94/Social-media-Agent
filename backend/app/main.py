import logging
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.auth_routes import auth_router
from app.api.routes import router
from app.core.arq_pool import close_arq_pool, get_arq_redis
from app.core.config import get_settings
from app.core.redis import close_redis, init_redis
from app.db.session import close_engine, init_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("app.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI lifespan managing database schema, Redis connection, and background pools."""
    settings = get_settings()
    logger.info("=" * 60)
    logger.info("🚀 Launching PostPulse AI — Autonomous Social Media Agent by Metrova")
    logger.info("=" * 60)

    # Ensure static output directory exists
    Path(settings.OUTPUT_DIR).mkdir(parents=True, exist_ok=True)

    # 1. Initialize database (creates tables if needed, falls back to SQLite if Postgres offline)
    try:
        await init_db()
    except Exception as e:
        logger.error(f"Database initialization error: {e}")

    # 2. Initialize Redis (falls back to in-memory FakeRedis if Redis server is offline)
    try:
        await init_redis(settings.REDIS_URL)
    except Exception as e:
        logger.warning(f"Redis initialization notice: {e}")

    # 3. Initialize ARQ connection if Redis is active
    try:
        await get_arq_redis(settings.REDIS_URL)
    except Exception as e:
        logger.warning(f"ARQ Redis client notice: {e}")

    logger.info("✅ PostPulse AI Backend online at http://localhost:8000")
    logger.info("📖 Interactive API Docs available at http://localhost:8000/docs")
    logger.info("=" * 60)
    yield

    logger.info("Stopping PostPulse AI backend...")
    await close_arq_pool()
    await close_redis()
    await close_engine()
    logger.info("PostPulse AI cleanup complete.")


def create_app() -> FastAPI:
    """Build and configure the FastAPI application instance."""
    settings = get_settings()
    app = FastAPI(
        title="PostPulse AI API — A Product of Metrova",
        version="2.0.0",
        description="Autonomous Social Media Agent for Instagram, LinkedIn, and Facebook by Metrova.",
        lifespan=lifespan,
    )

    # CORS configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS or ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Mount static images directory
    Path(settings.OUTPUT_DIR).mkdir(parents=True, exist_ok=True)
    app.mount(
        "/images",
        StaticFiles(directory=settings.OUTPUT_DIR),
        name="images",
    )

    # Register API routes
    app.include_router(auth_router)
    app.include_router(router)

    return app


app = create_app()
