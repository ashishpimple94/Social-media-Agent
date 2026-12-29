import asyncio
import logging
import re
from typing import Optional
from uuid import UUID
from arq.connections import ArqRedis

from app.db.repository import JobRepository, UserRepository
from app.schemas import GenerationRequest, JobListResponse, JobResponse
from app.services.brand_knowledge import retrieve_brand_context
from app.services.agent_memory import resolve_style
from app.services.cache import GenerationCache, compute_prompt_hash

logger = logging.getLogger(__name__)

_shared_generator = None


async def run_local_generation(job_id: UUID) -> None:
    """Execute image generation in-process using background task if ARQ worker is not active."""
    global _shared_generator
    from app.db.session import get_session_factory

    try:
        from app.core.config import get_settings
        from app.core.redis import get_redis_client
        from app.ml.factory import build_generator
        from app.services.cache import GenerationCache
        from app.services.prompt_enhancer import get_prompt_enhancer
        from app.services.storage import get_storage
        from app.worker.tasks import generate_image

        settings = get_settings()
        if _shared_generator is None:
            generator = build_generator(settings)
            generator.load()
            _shared_generator = generator

        ctx = {
            "session_factory": get_session_factory(),
            "generator": _shared_generator,
            "storage": get_storage(settings),
            "cache": GenerationCache(get_redis_client(), settings),
            "enhancer": get_prompt_enhancer(),
            "settings": settings,
        }
        await generate_image(ctx, job_id)
    except Exception as exc:
        logger.exception(f"In-process autonomous generation failed for job {job_id}: {exc}")
        session_factory = get_session_factory()
        async with session_factory() as session:
            await JobRepository(session).mark_failed(job_id, "Image generation could not start. Please try again.")


class JobService:
    """Orchestrates social media job submission, queueing, and retrieval."""

    def __init__(
        self,
        repo: JobRepository,
        arq_pool: Optional[ArqRedis],
        cache: GenerationCache,
    ) -> None:
        self.repo = repo
        self.arq_pool = arq_pool
        self.cache = cache

    async def submit(
        self,
        request: GenerationRequest,
        user_id: UUID,
    ) -> JobResponse:
        """Submit a generation request.
        
        Synthesizes social media captions & hashtags if not provided,
        checks Redis cache for deterministic hits, and queues background worker execution.
        """
        # Synthesize on-brand caption and hashtags if missing
        if not request.hiring and not request.brand_visual_format and (not request.caption or not request.hashtags):
            from app.services.prompt_enhancer import get_prompt_enhancer
            synth_caption, synth_tags = get_prompt_enhancer().synthesize_caption_and_hashtags(
                request.prompt, request.channels
            )
            if not request.caption:
                request.caption = synth_caption
            if not request.hashtags:
                request.hashtags = synth_tags

        style, learned_style = await resolve_style(
            self.repo.session, user_id, request.brand_name, request.creative_style,
            allow_memory=bool(request.enhance_prompt and not request.hiring and not request.brand_visual_format),
        )
        if style != request.creative_style:
            request = request.model_copy(update={"creative_style": style})
        prompt_hash = compute_prompt_hash(request)
        brand_context = None
        if user_id is not None and (not request.hiring or request.hiring.use_brand_kit):
            owner = await UserRepository(self.repo.session).get_by_id(user_id)
            brand_context = retrieve_brand_context(
                owner, "" if request.hiring else f"{request.prompt} {request.product_service or ''}"
            )

        # 1. Check cache (deterministic only if seed is provided)
        cached_urls = None if learned_style or brand_context or request.hiring or request.brand_visual_format else await self.cache.get(request)
        if cached_urls:
            logger.info(f"Cache hit for prompt hash {prompt_hash}. Skipping queue.")
            job = await self.repo.create(
                request, prompt_hash, user_id=user_id, reserve_credits=True, cached_urls=cached_urls
            )
            return job.to_response()

        # 2. Insert queued job record in database
        job = await self.repo.create(
            request, prompt_hash, user_id=user_id, brand_context=brand_context, reserve_credits=True,
            **({"learned_style": learned_style} if learned_style else {}),
        )
        logger.info(f"Created social post job {job.id} (user={user_id}) in state QUEUED.")

        # 3. Enqueue to ARQ worker, or fallback to in-process background task
        enqueued = False
        if self.arq_pool is not None:
            try:
                await self.arq_pool.enqueue_job("generate_image", str(job.id))
                enqueued = True
                logger.info(f"Enqueued job {job.id} to ARQ worker queue.")
            except Exception as e:
                logger.warning(f"Could not enqueue job to ARQ ({e}). Falling back to local task.")

        if not enqueued:
            asyncio.create_task(run_local_generation(job.id))
            logger.info(f"Launched in-process autonomous generator task for job {job.id}.")

        return job.to_response()

    async def get(self, job_id: UUID) -> Optional[JobResponse]:
        """Fetch job details from database."""
        job = await self.repo.get(job_id)
        if not job:
            return None
        return job.to_response()

    async def list_recent(
        self,
        limit: int = 20,
        offset: int = 0,
        user_id: Optional[UUID] = None,
    ) -> JobListResponse:
        """Fetch paginated generation history."""
        items, total = await self.repo.list_recent(limit=limit, offset=offset, user_id=user_id)
        return JobListResponse(
            items=[job.to_response() for job in items],
            total=total,
            limit=limit,
            offset=offset,
        )
