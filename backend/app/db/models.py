import json
import uuid
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    Uuid,
    Enum as SQLEnum,
    JSON,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

from app.schemas import (
    GenerationRequest,
    JobResponse,
    JobStatus,
    UserResponse,
    ScheduledPostResponse,
    ScheduleStatus,
)


def _parse_json_field(value) -> dict:
    """Safely parse a JSON field that may be a dict, a JSON string, or None.

    PostgreSQL can return JSONB columns as dicts, but if the column was
    created as TEXT (via an older ALTER TABLE migration) the ORM returns
    a raw string. This helper handles both cases transparently.
    """
    if isinstance(value, dict):
        return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value)
            return parsed if isinstance(parsed, dict) else {}
        except (json.JSONDecodeError, ValueError):
            return {}
    return {}


def _parse_json_list(value) -> list:
    """Safely parse a JSON field that should be a list."""
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value)
            return parsed if isinstance(parsed, list) else []
        except (json.JSONDecodeError, ValueError):
            return []
    return []


class Base(DeclarativeBase):
    """Base declarative class for SQLAlchemy models."""
    pass


class User(Base):
    """Database model for registered users."""

    __tablename__ = "users"

    brand_guide: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    product_faq: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    brand_profile: Mapped[Optional[dict]] = mapped_column(JSON().with_variant(JSONB, "postgresql"), nullable=True)

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False,
    )
    hashed_password: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    google_subject: Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)
    full_name: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
    )
    role: Mapped[str] = mapped_column(
        String(50),
        default="admin",
        nullable=False,
    )
    tier: Mapped[str] = mapped_column(
        String(50),
        default="enterprise",
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    tokens_total: Mapped[int] = mapped_column(
        Integer,
        default=2000,
        server_default="2000",
        nullable=False,
    )
    tokens_used: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False,
    )
    # Social Media Authentication & Platform Tokens
    linkedin_access_token: Mapped[Optional[str]] = mapped_column(String(1000), nullable=True)
    linkedin_author_urn: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    meta_access_token: Mapped[Optional[str]] = mapped_column(String(1000), nullable=True)
    instagram_account_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    facebook_page_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    connected_platforms: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    jobs: Mapped[list["Job"]] = relationship(
        "Job",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    def to_response(self) -> UserResponse:
        """Convert ORM model to public UserResponse schema with tokenized credits."""
        tokens_total = getattr(self, "tokens_total", 2000) or 2000
        tokens_used = getattr(self, "tokens_used", 0) or 0
        tokens_remaining = max(0, tokens_total - tokens_used)
        return UserResponse(
            id=self.id if isinstance(self.id, uuid.UUID) else uuid.UUID(str(self.id)),
            email=self.email,
            full_name=self.full_name,
            is_active=self.is_active,
            role=self.role or "creator",
            tier=self.tier or "enterprise",
            tokens_total=tokens_total,
            tokens_used=tokens_used,
            tokens_remaining=tokens_remaining,
            created_at=self.created_at,
            brand_profile=_parse_json_field(self.brand_profile) or None,
        )


class Job(Base):
    """Database model for autonomous social media generation and scheduling jobs."""

    __tablename__ = "jobs"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    status: Mapped[JobStatus] = mapped_column(
        SQLEnum(JobStatus, values_callable=lambda obj: [e.value for e in obj], native_enum=False, length=20),
        default=JobStatus.QUEUED,
        nullable=False,
        index=True,
    )
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    negative_prompt: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    width: Mapped[int] = mapped_column(Integer, nullable=False)
    height: Mapped[int] = mapped_column(Integer, nullable=False)
    steps: Mapped[int] = mapped_column(Integer, nullable=False)
    guidance_scale: Mapped[float] = mapped_column(Float, nullable=False)
    seed: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    num_images: Mapped[int] = mapped_column(Integer, nullable=False)
    enhance_prompt: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    enhanced_prompt: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Social Media Agent specific columns
    channels: Mapped[list[str]] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        default=lambda: ["instagram", "linkedin", "facebook"],
        nullable=False,
    )
    caption: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    hashtags: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    scheduled_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    social_format: Mapped[Optional[str]] = mapped_column(String(50), default="square", nullable=True)
    campaign_metadata: Mapped[Optional[dict]] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        default=dict,
        nullable=True,
    )

    image_urls: Mapped[list[str]] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        default=list,
        nullable=False,
    )
    error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    prompt_hash: Mapped[str] = mapped_column(
        String(64),
        index=True,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )
    started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    finished_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    user: Mapped[Optional[User]] = relationship(
        "User",
        back_populates="jobs",
    )

    def to_response(self) -> JobResponse:
        """Convert ORM model to public JobResponse schema."""
        urls = _parse_json_list(self.image_urls)
        channels_list = _parse_json_list(self.channels) or ["instagram", "linkedin", "facebook"]
        status_val = self.status.value if hasattr(self.status, "value") else str(self.status).lower()
        uid = self.user_id if isinstance(self.user_id, uuid.UUID) else (uuid.UUID(str(self.user_id)) if self.user_id else None)
        meta = _parse_json_field(self.campaign_metadata)
        return JobResponse(
            id=self.id if isinstance(self.id, uuid.UUID) else uuid.UUID(str(self.id)),
            user_id=uid,
            status=JobStatus(status_val),
            request=GenerationRequest(
                language=meta.get("language") or "en",
                prompt=self.prompt,
                negative_prompt=self.negative_prompt,
                width=self.width,
                height=self.height,
                steps=self.steps,
                guidance_scale=self.guidance_scale,
                seed=self.seed,
                num_images=self.num_images,
                enhance_prompt=self.enhance_prompt,
                channels=channels_list,
                caption=self.caption,
                hashtags=self.hashtags,
                scheduled_at=self.scheduled_at,
                social_format=self.social_format or "square",
                campaign_name=meta.get("campaign_name"),
                brand_name=meta.get("brand_name"),
                product_service=meta.get("product_service"),
                objective=meta.get("objective"),
                target_audience=meta.get("target_audience"),
                industry=meta.get("industry"),
                tone_of_voice=meta.get("tone_of_voice"),
                creative_style=meta.get("creative_style"),
                brand_colors=meta.get("brand_colors") or [],
                cta=meta.get("cta"),
                hiring=meta.get("hiring"),
                brand_visual_format=meta.get("brand_visual_format"),
            ),
            enhanced_prompt=self.enhanced_prompt,
            channels=channels_list,
            caption=self.caption,
            hashtags=self.hashtags,
            scheduled_at=self.scheduled_at,
            social_format=self.social_format or "square",
            image_urls=urls,
            error=self.error,
            campaign_name=meta.get("campaign_name"),
            creative_strategy=meta.get("creative_strategy"),
            visual_concept=meta.get("visual_concept"),
            cta=meta.get("cta"),
            recommended_time=meta.get("recommended_time"),
            platform_captions=meta.get("platform_captions") or {},
            knowledge_sources=meta.get("knowledge_sources") or [],
            learned_style=meta.get("learned_style"),
            agent_feedback=meta.get("agent_feedback"),
            platform_hashtags=meta.get("platform_hashtags") or {},
            content_variations=meta.get("content_variations") or [],
            created_at=self.created_at,
            finished_at=self.finished_at,
        )


class ScheduledPost(Base):
    """Database model for automated scheduled social media posts."""

    __tablename__ = "scheduled_posts"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    job_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("jobs.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    platforms: Mapped[list[str]] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        default=lambda: ["instagram", "linkedin", "facebook"],
        nullable=False,
    )
    caption: Mapped[str] = mapped_column(Text, nullable=False)
    hashtags: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    scheduled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(20),
        default="scheduled",
        nullable=False,
        index=True,
    )
    published_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    platform_post_ids: Mapped[dict] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        default=dict,
        nullable=False,
    )
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user: Mapped[Optional[User]] = relationship("User")
    job: Mapped[Optional[Job]] = relationship("Job")

    def to_response(self) -> ScheduledPostResponse:
        """Convert ORM model to public ScheduledPostResponse schema."""
        status_str = self.status if isinstance(self.status, str) else str(self.status)
        try:
            status_enum = ScheduleStatus(status_str.lower())
        except Exception:
            status_enum = ScheduleStatus.SCHEDULED

        platform_list = self.platforms if isinstance(self.platforms, list) else ["instagram", "linkedin", "facebook"]
        post_ids = self.platform_post_ids if isinstance(self.platform_post_ids, dict) else {}

        return ScheduledPostResponse(
            id=self.id if isinstance(self.id, uuid.UUID) else uuid.UUID(str(self.id)),
            user_id=self.user_id if isinstance(self.user_id, uuid.UUID) else (uuid.UUID(str(self.user_id)) if self.user_id else None),
            job_id=self.job_id if isinstance(self.job_id, uuid.UUID) else (uuid.UUID(str(self.job_id)) if self.job_id else None),
            image_url=self.image_url,
            platforms=platform_list,
            caption=self.caption,
            hashtags=self.hashtags,
            scheduled_at=(
                self.scheduled_at
                if self.scheduled_at.tzinfo
                else self.scheduled_at.replace(tzinfo=timezone.utc)
            ),
            status=status_enum,
            published_at=self.published_at,
            platform_post_ids=post_ids,
            error_message=self.error_message,
            created_at=self.created_at,
        )



class CreditEntry(Base):
    """Signed balance changes. Only posted rows affect the account balance."""

    __tablename__ = "credit_entries"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: uuid.uuid4().hex)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(24))
    credits: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(16), default="posted")
    rupees: Mapped[Optional[int]] = mapped_column(Integer)
    reference: Mapped[Optional[str]] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
