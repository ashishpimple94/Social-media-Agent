import asyncio
import logging
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from app.core.events import publish_job_event, publish_schedule_event
from app.db.models import _parse_json_field as _parse_meta, _parse_json_list
from app.db.repository import JobRepository, ScheduleRepository
from app.ml.base import ImageGenerator
from app.schemas import GenerationRequest, JobStatus
from app.services.cache import GenerationCache
from app.services.storage import ImageStorage

logger = logging.getLogger(__name__)


async def _auto_schedule_after_generation(session_factory: Any, job: Any) -> None:
    """After a job completes, automatically create a ScheduledPost if the
    LangGraph pipeline recommended a publish time.

    Uses `campaign_metadata.recommended_time` (a human string like
    "10:00 AM" or an ISO datetime) and falls back to the next optimal
    peak slot if parsing fails.
    """
    from app.api.schedule_routes import get_optimal_peak_time
    meta = _parse_meta(job.campaign_metadata)
    image_url = job.image_urls[0] if job.image_urls else None
    if not image_url:
        return

    # Parse the recommended_time from LangGraph, fall back to peak slot
    recommended_raw: str | None = meta.get("recommended_time")
    scheduled_dt: datetime = get_optimal_peak_time()
    if recommended_raw:
        try:
            scheduled_dt = datetime.fromisoformat(recommended_raw)
            if scheduled_dt.tzinfo is None:
                scheduled_dt = scheduled_dt.replace(tzinfo=timezone.utc)
        except (ValueError, TypeError):
            # LangGraph returns human strings like "10:00 AM" — keep peak slot
            pass

    platform_captions: dict = meta.get("platform_captions") or {}
    platform_hashtags: dict = meta.get("platform_hashtags") or {}
    caption = (
        platform_captions.get("instagram")
        or platform_captions.get("linkedin")
        or job.caption
        or meta.get("campaign_name", "AI-generated post")
    )
    hashtags = (
        platform_hashtags.get("instagram")
        or platform_hashtags.get("linkedin")
        or job.hashtags
        or "#ZorvynAI #AIContent"
    )
    channels = job.channels if isinstance(job.channels, list) else ["instagram", "linkedin", "facebook"]

    try:
        async with session_factory() as session:
            sched_repo = ScheduleRepository(session)
            scheduled_post = await sched_repo.create(
                user_id=job.user_id,
                job_id=job.id,
                image_url=image_url,
                platforms=channels,
                caption=caption,
                hashtags=hashtags,
                scheduled_at=scheduled_dt,
            )
            logger.info(
                f"Auto-scheduled post {scheduled_post.id} for job {job.id} "
                f"at {scheduled_dt.isoformat()} on {channels}"
            )
            await publish_schedule_event(
                schedule_id=str(scheduled_post.id),
                status="scheduled",
                job_id=str(job.id),
                user_id=str(job.user_id) if job.user_id else None,
                image_url=image_url,
                platforms=channels,
                caption=(caption or "")[:120],
                scheduled_at=scheduled_dt.isoformat(),
            )
    except Exception as exc:
        logger.warning(f"Auto-schedule failed for job {job.id}: {exc}")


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
        await publish_job_event(
            job_id=str(job_uuid),
            status="running",
            user_id=str(job.user_id) if job.user_id else None,
        )

        try:
            effective_prompt = job.prompt
            meta = _parse_meta(job.campaign_metadata)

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

            # Mark DONE first — this must succeed before anything else
            await repo.mark_done(job_uuid, image_urls)
            logger.info(f"Job {job_uuid} successfully generated {len(image_urls)} image(s).")

        except Exception as exc:
            error_msg = f"{type(exc).__name__}: {str(exc)}"
            logger.exception(f"Inference error during job {job_uuid}: {error_msg}")
            await repo.mark_failed(job_uuid, error_msg)
            await publish_job_event(
                job_id=str(job_uuid),
                status="failed",
                user_id=str(job.user_id) if job.user_id else None,
                error=error_msg,
            )
            return  # stop here — don't run post-generation steps

        # ── Post-generation steps (SSE, auto-schedule, cache) ─────────
        # These run AFTER mark_done. If they crash, the job stays DONE
        # because mark_done already committed. Errors are only logged.
        try:
            updated_job = await repo.get(job_uuid)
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

        try:
            updated_job = await repo.get(job_uuid)
            if updated_job:
                await _auto_schedule_after_generation(session_factory, updated_job)
        except Exception as e:
            logger.warning(f"Auto-schedule after generation failed (job still DONE): {e}")

        try:
            if cache is not None:
                await cache.set(req, image_urls)
        except Exception as e:
            logger.warning(f"Cache set failed (job still DONE): {e}")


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
                await publish_schedule_event(
                    schedule_id=str(post.id),
                    status="published",
                    job_id=str(post.job_id) if post.job_id else None,
                    user_id=str(post.user_id) if post.user_id else None,
                    image_url=post.image_url,
                    platforms=post.platforms or [],
                    published_at=datetime.now(timezone.utc).isoformat(),
                )
            except Exception as e:
                err = f"Failed to publish scheduled post {post.id}: {str(e)}"
                logger.error(err)
                await repo.mark_failed(post.id, error_message=err)

    return published_count

