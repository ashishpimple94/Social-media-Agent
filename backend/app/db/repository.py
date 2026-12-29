from datetime import datetime, timezone
from typing import Optional
from uuid import UUID
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import CreditEntry, Job, User, ScheduledPost
from app.schemas import GenerationRequest, JobStatus

TOKENS_PER_IMAGE = 10


class InsufficientGenerationCredits(Exception):
    """The account cannot reserve credits for the requested images."""


class UserRepository:
    """Repository encapsulating all database interactions for User entities."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(
        self,
        email: str,
        hashed_password: str,
        full_name: Optional[str] = None,
        role: str = "creator",
        tier: str = "small_business",
        tokens_total: int = 2000,
        google_subject: Optional[str] = None,
    ) -> User:
        """Create a user with the role and tier set by the trusted caller."""
        email_clean = email.strip().lower()

        user = User(
            email=email_clean,
            hashed_password=hashed_password,
            google_subject=google_subject,
            full_name=full_name.strip() if full_name else None,
            role=role,
            tier=tier,
            tokens_total=tokens_total,
            tokens_used=0,
            is_active=True,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
        self.session.add(user)
        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def list_all(self, limit: int = 50, offset: int = 0) -> list[User]:
        """Fetch all registered users ordered by creation date."""
        stmt = select(User).order_by(User.created_at.desc()).limit(limit).offset(offset)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def update_classification(
        self,
        user_id: UUID,
        role: Optional[str] = None,
        tier: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> Optional[User]:
        """Update a user's role, subscription tier, or active status."""
        user = await self.get_by_id(user_id)
        if not user:
            return None
        if role is not None:
            user.role = role
        if tier is not None:
            user.tier = tier
        if is_active is not None:
            user.is_active = is_active
        user.updated_at = datetime.now(timezone.utc)
        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def get_by_id(self, user_id: UUID) -> Optional[User]:
        """Fetch a single user by primary key UUID."""
        stmt = select(User).where(User.id == user_id)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> Optional[User]:
        """Fetch a single user by email address (case-insensitive)."""
        stmt = select(User).where(func.lower(User.email) == email.strip().lower())
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_google_subject(self, subject: str) -> Optional[User]:
        result = await self.session.execute(select(User).where(User.google_subject == subject))
        return result.scalar_one_or_none()

    async def delete(self, user_id: UUID) -> bool:
        """Delete a user account by UUID."""
        user = await self.get_by_id(user_id)
        if not user:
            return False
        await self.session.delete(user)
        await self.session.commit()
        return True

    async def topup_tokens(self, user_id: UUID, amount: int, admin_id: UUID) -> Optional[User]:
        """Top up total tokens for user."""
        result = await self.session.execute(
            update(User)
            .where(User.id == user_id)
            .values(tokens_total=User.tokens_total + amount, updated_at=datetime.now(timezone.utc))
            .returning(User)
        )
        user = result.scalar_one_or_none()
        if user:
            self.session.add(CreditEntry(user_id=user_id, kind="grant", credits=amount, reference=str(admin_id)))
        await self.session.commit()
        return user

    async def reset_tokens(self, user_id: UUID, total: int = 2000) -> Optional[User]:
        """Reset token usage and restore balance."""
        user = await self.get_by_id(user_id)
        if not user:
            return None
        user.tokens_total = total
        user.tokens_used = 0
        user.updated_at = datetime.now(timezone.utc)
        await self.session.commit()
        await self.session.refresh(user)
        return user


class JobRepository:
    """Repository encapsulating all database interactions for Job entities."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(
        self,
        request: GenerationRequest,
        prompt_hash: str,
        user_id: Optional[UUID] = None,
        brand_context: Optional[dict] = None,
        reserve_credits: bool = False,
        cached_urls: Optional[list[str]] = None,
        learned_style: Optional[str] = None,
    ) -> Job:
        """Create and persist a new generation job in queued status."""
        meta = {
            "campaign_name": getattr(request, "campaign_name", None),
            "brand_name": getattr(request, "brand_name", None) or "Zorvyn AI",
            "product_service": getattr(request, "product_service", None),
            "objective": getattr(request, "objective", None),
            "target_audience": getattr(request, "target_audience", None),
            "industry": getattr(request, "industry", None),
            "tone_of_voice": getattr(request, "tone_of_voice", None) or "Bold & Visionary",
            "creative_style": getattr(request, "creative_style", None),
            "brand_colors": getattr(request, "brand_colors", None) or [],
            "cta": getattr(request, "cta", None),
            "language": request.language,
        }
        if brand_context:
            meta["brand_context"] = brand_context
        if learned_style:
            meta["learned_style"] = learned_style
        if request.hiring:
            meta["hiring"] = request.hiring.model_dump(mode="json")
        if request.brand_visual_format:
            meta["brand_visual_format"] = request.brand_visual_format
        if reserve_credits:
            amount = TOKENS_PER_IMAGE * request.num_images
            reservation = await self.session.execute(
                update(User)
                .where(User.id == user_id, User.is_active.is_(True), User.tokens_total - User.tokens_used >= amount)
                .values(tokens_used=User.tokens_used + amount, updated_at=datetime.now(timezone.utc))
                .returning(User.id)
            )
            if reservation.scalar_one_or_none() is None:
                raise InsufficientGenerationCredits
            meta["reserved_generation_tokens"] = amount
        job = Job(
            user_id=user_id,
            status=JobStatus.DONE if cached_urls else JobStatus.QUEUED,
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            width=request.width,
            height=request.height,
            steps=request.steps,
            guidance_scale=request.guidance_scale,
            seed=request.seed,
            num_images=request.num_images,
            enhance_prompt=request.enhance_prompt,
            enhanced_prompt=None,
            channels=request.channels or ["instagram", "linkedin", "facebook"],
            caption=request.caption,
            hashtags=request.hashtags,
            scheduled_at=request.scheduled_at,
            social_format=request.social_format or "square",
            image_urls=cached_urls or [],
            campaign_metadata=meta,
            prompt_hash=prompt_hash,
            created_at=datetime.now(timezone.utc),
            finished_at=datetime.now(timezone.utc) if cached_urls else None,
        )
        self.session.add(job)
        if reserve_credits:
            await self.session.flush()
            self.session.add(CreditEntry(user_id=user_id, kind="generation", credits=-amount, reference=str(job.id)))
        await self.session.commit()
        await self.session.refresh(job)
        return job

    async def record_enhanced_prompt(self, job_id: UUID, enhanced_prompt: str) -> None:
        """Store the AI-synthesized enhanced prompt on the job record."""
        job = await self.get(job_id)
        if job:
            job.enhanced_prompt = enhanced_prompt
            await self.session.commit()

    async def record_campaign_metadata(self, job_id: UUID, campaign_metadata: dict) -> None:
        """Store the AI campaign intelligence on the job record."""
        job = await self.get(job_id)
        if job:
            from app.db.models import _parse_json_field
            job.campaign_metadata = {**_parse_json_field(job.campaign_metadata), **campaign_metadata}
            await self.session.commit()

    async def get(self, job_id: UUID) -> Optional[Job]:
        """Fetch a single job by its UUID primary key."""
        stmt = select(Job).where(Job.id == job_id)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def mark_running(self, job_id: UUID) -> Optional[Job]:
        """Transition job status to running and record start time."""
        result = await self.session.execute(
            update(Job)
            .where(Job.id == job_id, Job.status == JobStatus.QUEUED)
            .values(status=JobStatus.RUNNING, started_at=datetime.now(timezone.utc))
            .returning(Job)
        )
        job = result.scalar_one_or_none()
        await self.session.commit()
        return job

    async def mark_done(self, job_id: UUID, image_urls: list[str]) -> Optional[Job]:
        """Transition job status to done, save output URLs, and record finish time."""
        job = await self.get(job_id)
        if not job:
            return None
        job.status = JobStatus.DONE
        job.image_urls = image_urls
        job.finished_at = datetime.now(timezone.utc)
        await self.session.commit()
        await self.session.refresh(job)
        return job

    async def mark_failed(self, job_id: UUID, error: str) -> Optional[Job]:
        """Transition job status to failed, save error message, and record finish time.

        Safety: if the job already has image_urls (generation succeeded but
        post-processing crashed), keep the DONE status so the user sees their image.
        """
        job = await self.get(job_id)
        if not job:
            return None
        # If images were already saved, keep DONE — only log the error
        existing_urls = job.image_urls if isinstance(job.image_urls, list) else []
        if not existing_urls:
            try:
                from app.db.models import _parse_json_list
                existing_urls = _parse_json_list(job.image_urls)
            except Exception:
                pass
        if existing_urls:
            # Generation succeeded — post-processing error should not hide the image
            job.error = f"[post-gen warning] {error}"
            job.finished_at = job.finished_at or datetime.now(timezone.utc)
            await self.session.commit()
            await self.session.refresh(job)
            return job
        failed = await self.session.execute(
            update(Job)
            .where(Job.id == job_id, Job.status.in_([JobStatus.QUEUED, JobStatus.RUNNING]))
            .values(status=JobStatus.FAILED, error=error, finished_at=datetime.now(timezone.utc))
            .returning(Job.id)
        )
        from app.db.models import _parse_json_field

        reserved = _parse_json_field(job.campaign_metadata).get("reserved_generation_tokens", 0)
        if failed.scalar_one_or_none() is not None and job.user_id is not None and reserved:
            refund = await self.session.execute(
                update(User)
                .where(User.id == job.user_id, User.tokens_used >= reserved)
                .values(tokens_used=User.tokens_used - reserved, updated_at=datetime.now(timezone.utc))
                .returning(User.id)
            )
            if refund.scalar_one_or_none():
                self.session.add(CreditEntry(user_id=job.user_id, kind="refund", credits=reserved, reference=str(job.id)))
        await self.session.commit()
        await self.session.refresh(job)
        return job

    async def list_recent(
        self,
        limit: int = 20,
        offset: int = 0,
        user_id: Optional[UUID] = None,
    ) -> tuple[list[Job], int]:
        """Retrieve paginated jobs ordered from newest to oldest along with total count."""
        count_stmt = select(func.count(Job.id))
        stmt = select(Job).order_by(Job.created_at.desc())

        if user_id is not None:
            count_stmt = count_stmt.where(Job.user_id == user_id)
            stmt = stmt.where(Job.user_id == user_id)

        total = (await self.session.execute(count_stmt)).scalar_one()

        stmt = stmt.limit(limit).offset(offset)
        result = await self.session.execute(stmt)
        items = list(result.scalars().all())
        return items, total


class ScheduleRepository:
    """Repository encapsulating all database interactions for ScheduledPost entities."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def lock_draft(self, job_id: UUID, user_id: Optional[UUID]) -> Optional[Job]:
        """Serialize approvals for the same draft until the schedule is committed."""
        result = await self.session.execute(
            update(Job)
            .where(Job.id == job_id, Job.user_id == user_id, Job.status == JobStatus.DONE)
            .values(status=Job.status)
            .returning(Job)
        )
        return result.scalar_one_or_none()

    async def find_approved_draft(self, job_id: UUID, user_id: Optional[UUID]) -> Optional[ScheduledPost]:
        result = await self.session.execute(
            select(ScheduledPost)
            .where(
                ScheduledPost.job_id == job_id,
                ScheduledPost.user_id == user_id,
                ScheduledPost.status != "cancelled",
            )
            .order_by(ScheduledPost.created_at.desc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    async def create(
        self,
        user_id: Optional[UUID],
        job_id: Optional[UUID],
        image_url: Optional[str],
        platforms: list[str],
        caption: str,
        hashtags: Optional[str],
        scheduled_at: datetime,
    ) -> ScheduledPost:
        """Create and persist a new scheduled post."""
        post = ScheduledPost(
            user_id=user_id,
            job_id=job_id,
            image_url=image_url,
            platforms=platforms or ["instagram", "linkedin", "facebook"],
            caption=caption,
            hashtags=hashtags,
            scheduled_at=scheduled_at,
            status="scheduled",
            platform_post_ids={},
        )
        self.session.add(post)
        await self.session.commit()
        await self.session.refresh(post)
        return post

    async def get(self, schedule_id: UUID) -> Optional[ScheduledPost]:
        """Fetch scheduled post by unique ID."""
        stmt = select(ScheduledPost).where(ScheduledPost.id == schedule_id)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def list_user_schedules(
        self,
        user_id: Optional[UUID] = None,
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ScheduledPost], int]:
        """List scheduled posts with counts."""
        count_stmt = select(func.count(ScheduledPost.id))
        stmt = select(ScheduledPost).order_by(ScheduledPost.scheduled_at.asc())

        count_stmt = count_stmt.where(ScheduledPost.user_id == user_id)
        stmt = stmt.where(ScheduledPost.user_id == user_id)

        if status:
            count_stmt = count_stmt.where(ScheduledPost.status == status)
            stmt = stmt.where(ScheduledPost.status == status)

        total = (await self.session.execute(count_stmt)).scalar_one()

        stmt = stmt.limit(limit).offset(offset)
        result = await self.session.execute(stmt)
        items = list(result.scalars().all())
        return items, total

    async def get_due_posts(self, as_of: Optional[datetime] = None) -> list[ScheduledPost]:
        """Fetch all posts scheduled on or before `as_of` that are ready to publish."""
        now = as_of or datetime.now(timezone.utc)
        stmt = (
            select(ScheduledPost)
            .where(ScheduledPost.status == "scheduled")
            .where(ScheduledPost.scheduled_at <= now)
            .order_by(ScheduledPost.scheduled_at.asc())
            .limit(20)
        )
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def mark_publishing(self, schedule_id: UUID) -> Optional[ScheduledPost]:
        """Claim a scheduled post once across API and worker processes."""
        result = await self.session.execute(
            update(ScheduledPost)
            .where(ScheduledPost.id == schedule_id, ScheduledPost.status == "scheduled")
            .values(status="publishing")
            .returning(ScheduledPost)
        )
        post = result.scalar_one_or_none()
        await self.session.commit()
        return post

    async def mark_published(
        self,
        schedule_id: UUID,
        platform_post_ids: dict[str, str],
        error_message: Optional[str] = None,
    ) -> Optional[ScheduledPost]:
        """Mark post as published with platform response IDs."""
        post = await self.get(schedule_id)
        if not post:
            return None
        post.status = "published"
        post.published_at = datetime.now(timezone.utc)
        post.platform_post_ids = platform_post_ids
        post.error_message = error_message
        await self.session.commit()
        await self.session.refresh(post)
        return post

    async def mark_failed(
        self,
        schedule_id: UUID,
        error_message: str,
    ) -> Optional[ScheduledPost]:
        """Mark post publication as failed."""
        post = await self.get(schedule_id)
        if not post:
            return None
        post.status = "failed"
        post.error_message = error_message
        await self.session.commit()
        await self.session.refresh(post)
        return post

    async def cancel(self, schedule_id: UUID, user_id: Optional[UUID] = None) -> bool:
        """Cancel a pending scheduled post."""
        result = await self.session.execute(
            update(ScheduledPost)
            .where(
                ScheduledPost.id == schedule_id,
                ScheduledPost.user_id == user_id,
                ScheduledPost.status == "scheduled",
            )
            .values(status="cancelled")
            .returning(ScheduledPost.id)
        )
        cancelled = result.scalar_one_or_none() is not None
        await self.session.commit()
        return cancelled

