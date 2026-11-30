import gc
import logging
from typing import Any
from arq.connections import RedisSettings
from arq.cron import cron

from app.core.config import get_settings
from app.core.redis import close_redis, get_redis_client
from app.db.session import close_engine, get_session_factory
from app.ml.factory import build_generator
from app.services.cache import GenerationCache
from app.services.storage import get_storage
from app.worker.tasks import generate_image, check_and_publish_due_posts

logger = logging.getLogger(__name__)


async def startup(ctx: dict[str, Any]) -> None:
    """Initialize worker resources on startup.
    
    Loads ML model weights ONCE into memory / device.
    """
    settings = get_settings()
    logger.info("Initializing ARQ worker context...")

    # Set up database session factory
    session_factory = get_session_factory(settings.DATABASE_URL)
    ctx["session_factory"] = session_factory

    # Instantiate and load ML model
    generator = build_generator(settings)
    generator.load()
    ctx["generator"] = generator

    # Initialize storage and cache
    storage = get_storage(settings)
    ctx["storage"] = storage

    redis_client = get_redis_client(settings.REDIS_URL)
    ctx["cache"] = GenerationCache(redis_client, settings)
    from app.services.prompt_enhancer import get_prompt_enhancer
    ctx["enhancer"] = get_prompt_enhancer()
    ctx["settings"] = settings

    logger.info("ARQ worker started and ready to process generation jobs.")


async def shutdown(ctx: dict[str, Any]) -> None:
    """Clean up worker connections and free memory on shutdown."""
    logger.info("Shutting down ARQ worker...")
    await close_engine()
    await close_redis()

    # Clear references and memory
    ctx.clear()
    gc.collect()

    try:
        import torch
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
    except ImportError:
        pass

    logger.info("ARQ worker cleanup complete.")


class WorkerSettings:
    """Configuration class consumed by the ARQ CLI/runner."""

    settings = get_settings()
    functions = [generate_image, check_and_publish_due_posts]
    cron_jobs = [cron(check_and_publish_due_posts, minute=None, second={0, 30})]
    on_startup = startup
    on_shutdown = shutdown
    redis_settings = RedisSettings.from_dsn(settings.REDIS_URL)
    max_jobs = 1
    job_timeout = 120
    max_tries = 2
