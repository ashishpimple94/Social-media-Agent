import logging
import traceback
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.auth_routes import auth_router
from app.api.billing import billing_router
from app.api.routes import router
from app.api.approval_email_routes import router as approval_email_router
from app.api.schedule_routes import router as schedule_router
from app.api.social_oauth_routes import router as social_router
from app.api.stream_routes import router as stream_router
from app.api.metrics_routes import router as metrics_router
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
    logger.info("🚀 Launching Zorvyn AI — Autonomous Social Media Agent by Zorvyn")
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

    logger.info("✅ Zorvyn AI Backend online at http://localhost:8000")
    logger.info("📖 Interactive API Docs available at http://localhost:8000/docs")
    logger.info("=" * 60)
    yield

    logger.info("Stopping Zorvyn AI backend...")
    await close_arq_pool()
    await close_redis()
    await close_engine()
    logger.info("Zorvyn AI cleanup complete.")


def create_app() -> FastAPI:
    """Build and configure the FastAPI application instance."""
    settings = get_settings()
    app = FastAPI(
        title="Zorvyn AI API — A Product of Zorvyn",
        version="2.0.0",
        description="Autonomous Social Media Agent for Instagram, LinkedIn, and Facebook by Zorvyn.",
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
    app.include_router(billing_router)
    app.include_router(router)
    app.include_router(approval_email_router)
    app.include_router(schedule_router, prefix="/api/v1")
    app.include_router(social_router, prefix="/api/v1")
    app.include_router(stream_router, prefix="/api/v1")
    app.include_router(metrics_router, prefix="/api/v1")

    # Global 500 handler — always returns JSON with detail so errors are visible
    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        tb = traceback.format_exc()
        logger.error(f"Unhandled exception on {request.method} {request.url}: {tb}")
        return JSONResponse(
            status_code=500,
            content={"detail": f"{type(exc).__name__}: {str(exc)}", "path": str(request.url.path)},
        )

    return app


app = create_app()
