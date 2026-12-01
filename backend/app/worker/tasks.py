import asyncio
import logging
from typing import Any
from uuid import UUID

from app.db.repository import JobRepository
from app.ml.base import ImageGenerator
from app.schemas import GenerationRequest, JobStatus
from app.services.cache import GenerationCache
from app.services.storage import ImageStorage

logger = logging.getLogger(__name__)


async def generate_image(ctx: dict[str, Any], job_id: str | UUID) -> None:
    """ARQ background task to execute image generation.
    
    Idempotent: if the job has already reached DONE status, returns immediately.
    Guaranteed: errors are trapped, logged, and written to the database (never crashes worker).
    """
    job_uuid = UUID(str(job_id))
    session_factory = ctx["session_factory"]
    generator: ImageGenerator = ctx["generator"]
    storage: ImageStorage = ctx["storage"]
    cache: GenerationCache | None = ctx.get("cache")

    async with session_factory() as session:
        repo = JobRepository(session)
        job = await repo.get(job_uuid)

        if not job:
            logger.error(f"Generation task failed: job {job_uuid} not found in database.")
            return

        # Idempotency check: do not regenerate completed jobs
        if job.status == JobStatus.DONE:
            logger.info(f"Job {job_uuid} is already marked as DONE. Skipping generation.")
            return

        logger.info(f"Starting execution of job {job_uuid}")
        await repo.mark_running(job_uuid)

        try:
            effective_prompt = job.prompt
            meta = job.campaign_metadata if isinstance(job.campaign_metadata, dict) else {}

            try:
                from app.services.langgraph_prompt_engine import run_langgraph_prompt_pipeline
                graph_res = await run_langgraph_prompt_pipeline(
                    prompt=job.prompt,
                    campaign_name=meta.get("campaign_name"),
                    brand_name=meta.get("brand_name"),
                    product_service=meta.get("product_service"),
                    objective=meta.get("objective"),
                    target_audience=meta.get("target_audience"),
                    industry=meta.get("industry"),
                    brand_tone=meta.get("tone_of_voice"),
                    creative_style=meta.get("creative_style"),
                    brand_colors=meta.get("brand_colors") or [],
                    channels=job.channels,
                    cta=meta.get("cta"),
                    creative_strategy=meta.get("creative_strategy"),
                )
                effective_prompt = graph_res.get("flux_visual_prompt") or job.prompt
                await repo.record_enhanced_prompt(job_uuid, effective_prompt)

                campaign_data = {
                    **meta,
                    "creative_strategy": graph_res.get("creative_strategy"),
                    "visual_concept": graph_res.get("visual_concept"),
                    "cta": graph_res.get("cta") or meta.get("cta"),
                    "recommended_time": graph_res.get("recommended_time"),
                    "platform_captions": graph_res.get("platform_captions") or {},
                    "platform_hashtags": graph_res.get("platform_hashtags") or {},
                    "content_variations": graph_res.get("content_variations") or [],
                }
                await repo.record_campaign_metadata(job_uuid, campaign_data)

                if not job.caption and graph_res.get("social_caption"):
                    job.caption = graph_res.get("social_caption")
                if not job.hashtags and graph_res.get("hashtags"):
                    job.hashtags = graph_res.get("hashtags")

                logger.info(f"LangGraph campaign intelligence synthesized for job {job_uuid}")
            except Exception as e:
                logger.warning(f"LangGraph campaign pipeline fallback for {job_uuid}: {e}")
                if getattr(job, "enhance_prompt", False):
                    from app.services.prompt_enhancer import get_prompt_enhancer
                    enhancer = ctx.get("enhancer") or get_prompt_enhancer()
                    effective_prompt = await enhancer.enhance(job.prompt)
                    await repo.record_enhanced_prompt(job_uuid, effective_prompt)
                    logger.info(f"AI enhanced prompt applied for job {job_uuid}: {effective_prompt}")

            req = GenerationRequest(
                prompt=effective_prompt,
                negative_prompt=job.negative_prompt,
                width=job.width,
                height=job.height,
                steps=job.steps,
                guidance_scale=job.guidance_scale,
                seed=job.seed,
                num_images=job.num_images,
                enhance_prompt=job.enhance_prompt,
            )

            # Offload heavy synchronous ML inference to worker thread pool
            images = await asyncio.to_thread(generator.generate, req)

            # Persist generated images to storage
            image_urls: list[str] = []
            for img in images:
                url = storage.save(img)
                image_urls.append(url)

            # Update job status and image URLs
            await repo.mark_done(job_uuid, image_urls)
            logger.info(f"Job {job_uuid} successfully generated {len(image_urls)} image(s).")

            # Store in cache if request was seeded
            if cache is not None:
                await cache.set(req, image_urls)

        except Exception as exc:
            error_msg = f"{type(exc).__name__}: {str(exc)}"
            logger.exception(f"Inference error during job {job_uuid}: {error_msg}")
            await repo.mark_failed(job_uuid, error_msg)


async def check_and_publish_due_posts(ctx: dict[str, Any]) -> int:
    """Periodic & on-demand task to scan and publish due social media posts across channels.

    Finds all ScheduledPost entities where scheduled_at <= now and status == 'scheduled'.
    Dispatches to LinkedIn, Instagram, and Facebook in parallel.
    """
    session_factory = ctx.get("session_factory")
    if not session_factory:
        logger.warning("No session_factory in worker context. Skipping scheduled post sweep.")
        return 0

    from app.db.repository import ScheduleRepository, UserRepository
    from app.services.publisher import extract_user_social_credentials, get_social_publisher

    publisher = get_social_publisher()
    published_count = 0

    async with session_factory() as session:
        repo = ScheduleRepository(session)
        user_repo = UserRepository(session)
        due_posts = await repo.get_due_posts()

        if not due_posts:
            return 0

        logger.info(f"Found {len(due_posts)} scheduled post(s) ready for automatic publishing.")

        for post in due_posts:
            try:
                await repo.mark_publishing(post.id)
                owner = await user_repo.get_by_id(post.user_id) if post.user_id else None
                user_creds = extract_user_social_credentials(owner)
                outcome = await publisher.dispatch_multi_channel(
                    platforms=post.platforms,
                    caption=post.caption,
                    image_url=post.image_url,
                    hashtags=post.hashtags,
                    user_credentials=user_creds,
                )
                post_ids = {
                    k: v.get("post_id", "")
                    for k, v in outcome.items()
                    if isinstance(v, dict) and v.get("success")
                }
                errors = {
                    k: v.get("error", "Unknown publish error")
                    for k, v in outcome.items()
                    if isinstance(v, dict) and not v.get("success")
                }
                if not post_ids and errors:
                    err_summary = "; ".join(f"{k}: {msg}" for k, msg in errors.items())
                    await repo.mark_failed(post.id, error_message=err_summary)
                    logger.error(f"Scheduled post {post.id} failed on all channels: {err_summary}")
                    continue

                await repo.mark_published(post.id, platform_post_ids=post_ids)
                published_count += 1
                logger.info(f"Successfully auto-published post {post.id} to {post.platforms}: {post_ids}")
            except Exception as e:
                err = f"Failed to publish scheduled post {post.id}: {str(e)}"
                logger.error(err)
                await repo.mark_failed(post.id, error_message=err)

    return published_count

