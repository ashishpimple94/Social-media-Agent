import asyncio
import logging
from typing import Any
from uuid import UUID

from app.core.events import publish_job_event
from app.db.models import _parse_json_field as _parse_meta
from app.db.repository import JobRepository, ScheduleRepository
from app.ml.base import ImageGenerator
from app.ml.hiring_visual import hiring_background_prompt, render_hiring_copy
from app.schemas import GenerationRequest, HiringBrief
from app.services.creative_variation import creative_variation, fresh_seed
from app.services.storage import ImageStorage

logger = logging.getLogger(__name__)


async def generate_image(ctx: dict[str, Any], job_id: str | UUID) -> None:
    """ARQ background task to execute image generation.
    
    Idempotent: only a queued job can be claimed for execution.
    Guaranteed: errors are trapped, logged, and written to the database (never crashes worker).
    """
    job_uuid = UUID(str(job_id))
    session_factory = ctx["session_factory"]
    generator: ImageGenerator = ctx["generator"]
    storage: ImageStorage = ctx["storage"]

    async with session_factory() as session:
        repo = JobRepository(session)
        job = await repo.mark_running(job_uuid)
        if not job:
            logger.info("Generation job %s is no longer queued", job_uuid)
            return

        logger.info(f"Starting execution of job {job_uuid}")
        try:
            await publish_job_event(
                job_id=str(job_uuid),
                status="running",
                user_id=str(job.user_id) if job.user_id else None,
            )
            effective_prompt = job.prompt
            # Old queued jobs may not have a seed; assign an independent one for execution.
            generation_seed = job.seed if job.seed is not None else fresh_seed()
            meta = _parse_meta(job.campaign_metadata)
            hiring = HiringBrief.model_validate(meta["hiring"]) if meta.get("hiring") else None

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
                    language=meta.get("language") or "en",
                    cta=meta.get("cta"),
                    creative_strategy=meta.get("creative_strategy"),
                    brand_knowledge=meta.get("brand_context"),
                    hiring=hiring,
                    brand_visual_format=meta.get("brand_visual_format"),
                    allow_llm=bool(job.enhance_prompt and job.user_id),
                    variation=creative_variation(job.user_id, generation_seed) if job.enhance_prompt and not hiring else "",
                )
                effective_prompt = (
                    hiring_background_prompt(hiring, meta.get("brand_colors") or [])
                    if hiring else (graph_res.get("flux_visual_prompt") or job.prompt) if job.enhance_prompt else job.prompt
                )
                await repo.record_enhanced_prompt(job_uuid, effective_prompt)

                campaign_data = {
                    **meta,
                    "creative_plan_source": graph_res.get("creative_plan_source", "local"),
                    "creative_strategy": graph_res.get("creative_strategy"),
                    "visual_concept": graph_res.get("visual_concept"),
                    "cta": graph_res.get("cta") or meta.get("cta"),
                    "recommended_time": graph_res.get("recommended_time"),
                    "platform_captions": dict.fromkeys(job.channels, job.caption) if not job.enhance_prompt and job.caption and not hiring and not meta.get("brand_context") else graph_res.get("platform_captions") or {},
                    "platform_hashtags": dict.fromkeys(job.channels, job.hashtags or "") if not job.enhance_prompt and not hiring and not meta.get("brand_context") else graph_res.get("platform_hashtags") or {},
                    "content_variations": graph_res.get("content_variations") or [],
                    "knowledge_sources": (meta.get("brand_context") or {}).get("sources", []),
                }
                if (job.enhance_prompt or meta.get("hiring") or meta.get("brand_context") or not job.caption) and graph_res.get("social_caption"):
                    job.caption = graph_res.get("social_caption")
                if job.enhance_prompt or meta.get("hiring") or meta.get("brand_context") or (not job.hashtags and graph_res.get("hashtags")):
                    job.hashtags = graph_res.get("hashtags")
                await repo.record_campaign_metadata(job_uuid, campaign_data)

                logger.info(f"LangGraph campaign intelligence synthesized for job {job_uuid}")
            except Exception as e:
                if meta.get("brand_context") or meta.get("hiring") or meta.get("brand_visual_format"):
                    raise RuntimeError("Brand-grounded drafting failed") from e
                logger.warning(f"LangGraph campaign pipeline fallback for {job_uuid}: {e}")
                effective_prompt = job.prompt

            req = GenerationRequest(
                prompt=effective_prompt,
                negative_prompt=job.negative_prompt,
                width=job.width,
                height=job.height,
                steps=job.steps,
                guidance_scale=job.guidance_scale,
                seed=generation_seed,
                num_images=job.num_images,
                enhance_prompt=job.enhance_prompt,
                brand_visual_format=meta.get("brand_visual_format"),
                hiring=hiring,
            )

            # Offload heavy synchronous ML inference to worker thread pool
            images = await asyncio.to_thread(generator.generate, req)
            if len(images) != req.num_images:
                raise RuntimeError("The generator did not return the requested number of images")

            # Persist generated images to storage
            image_urls: list[str] = []
            for img in images:
                if hiring:
                    img = await asyncio.to_thread(render_hiring_copy, img, hiring)
                url = storage.save(img)
                image_urls.append(url)

            # Mark DONE first — this must succeed before anything else
            await repo.mark_done(job_uuid, image_urls)
            logger.info(f"Job {job_uuid} successfully generated {len(image_urls)} image(s).")

        except asyncio.CancelledError:
            await session.rollback()
            await repo.mark_failed(job_uuid, "Image generation was interrupted. Please try again.")
            raise
        except Exception as exc:
            error_msg = f"{type(exc).__name__}: {str(exc)}"
            logger.exception(f"Inference error during job {job_uuid}: {error_msg}")
            await session.rollback()
            failed_job = await repo.mark_failed(job_uuid, error_msg)
            await publish_job_event(
                job_id=str(job_uuid),
                status="failed",
                user_id=str(failed_job.user_id) if failed_job and failed_job.user_id else None,
                error=error_msg,
            )
            return  # stop here — don't run post-generation steps

        # ── Post-generation steps (SSE) ─────────
        # These run AFTER mark_done. If they crash, the job stays DONE
        # because mark_done already committed. Errors are only logged.
        try:
            meta_dict = _parse_meta(job.campaign_metadata)
            await publish_job_event(
                job_id=str(job_uuid),
                status="done",
                user_id=str(job.user_id) if job.user_id else None,
                image_urls=image_urls,
                extra={
                    "campaign_name": meta_dict.get("campaign_name"),
                    "recommended_time": meta_dict.get("recommended_time"),
                    "channels": job.channels if isinstance(job.channels, list) else [],
                },
            )
        except Exception as e:
            logger.warning(f"Post-generation SSE event failed (job still DONE): {e}")

        # Generated assets are scoped to this job; do not write a shared image cache.


async def check_and_publish_due_posts(ctx: dict[str, Any]) -> int:
    """Periodic & on-demand task to scan and publish due social media posts across channels.

    Finds all ScheduledPost entities where scheduled_at <= now and status == 'scheduled'.
    Dispatches to LinkedIn, Instagram, and Facebook in parallel.
    """
    session_factory = ctx.get("session_factory")
    if not session_factory:
        logger.warning("No session_factory in worker context. Skipping scheduled post sweep.")
        return 0

    from app.services.scheduled_publishing import publish_scheduled_post

    async with session_factory() as session:
        due_ids = [post.id for post in await ScheduleRepository(session).get_due_posts()]

    async def publish_due_post(schedule_id: UUID) -> bool:
        async with session_factory() as session:
            updated = await publish_scheduled_post(ScheduleRepository(session), schedule_id)
            return updated is not None and updated.status == "published"

    results = await asyncio.gather(*(publish_due_post(schedule_id) for schedule_id in due_ids))
    return sum(results)
