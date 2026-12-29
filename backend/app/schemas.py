import re
import uuid
from datetime import datetime
from enum import Enum
from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


class JobStatus(str, Enum):
    """Execution status of an image generation job."""

    QUEUED = "queued"
    RUNNING = "running"
    DONE = "done"
    FAILED = "failed"


class UserRole(str, Enum):
    """User access classification roles (RBAC)."""

    ADMIN = "admin"  # Super Admin with full system and audit log access
    MANAGER = "manager"  # Brand Manager with campaign, logo and scheduler control
    CREATOR = "creator"  # Content Creator generating social visuals and copy
    VIEWER = "viewer"  # Client Reviewer with read-only preview and approval


class UserTier(str, Enum):
    """Business scale and API subscription tiers."""

    INDIVIDUAL = "individual"  # Solo creators / single brand
    SMALL_BUSINESS = "small_business"  # SMBs with up to 3 channels
    MEDIUM_BUSINESS = "medium_business"  # Growing brands with multi-channel + WhatsApp
    ENTERPRISE = "enterprise"  # Enterprise scale with dedicated Tier-1 OpenAI GPU cluster


class UserSignup(BaseModel):
    """Identity and password fields for local account provisioning."""

    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=5, max_length=255, description="User's email address")
    password: str = Field(min_length=10, max_length=128, description="Password (at least 10 characters)")
    full_name: Optional[str] = Field(default=None, max_length=255, description="User's display or full name")

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, value: str) -> str:
        trimmed = value.strip().lower()
        if not EMAIL_REGEX.match(trimmed):
            raise ValueError(f"Invalid email address format: {value}")
        return trimmed


class UserCreate(UserSignup):
    """Account provisioning by an authorized administrator."""

    role: Optional[UserRole] = UserRole.CREATOR
    tier: Optional[UserTier] = UserTier.SMALL_BUSINESS


class BrandProfile(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    brandName: str = Field(min_length=1, max_length=120)
    tagline: str = Field(default="", max_length=200)
    industry: str = Field(default="", max_length=120)
    brandTone: str = Field(default="Warm & Empathetic", max_length=120)
    targetAudience: str = Field(default="", max_length=200)
    primaryColor: str = Field(default="#0f172a", pattern=r"^#[0-9a-fA-F]{6}$")
    secondaryColor: str = Field(default="#38bdf8", pattern=r"^#[0-9a-fA-F]{6}$")
    accentColor: str = Field(default="#ea580c", pattern=r"^#[0-9a-fA-F]{6}$")
    brandFont: str = Field(default="Plus Jakarta Sans", max_length=80)
    logoUrl: Optional[str] = Field(default=None, max_length=500)
    website: str = Field(default="", max_length=2048)
    products: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("logoUrl")
    @classmethod
    def validate_logo_url(cls, value: str | None) -> str | None:
        if value and not value.startswith(("https://", "http://", "/images/")):
            raise ValueError("Brand logo must be an uploaded image URL")
        return value


class UserClassificationUpdate(BaseModel):
    """Payload for updating user role and tier."""

    role: Optional[UserRole] = None
    tier: Optional[UserTier] = None
    is_active: Optional[bool] = None


class UserLogin(BaseModel):
    """Payload for user authentication."""

    email: str = Field(min_length=3, max_length=255, description="User's registered email address")
    password: str = Field(description="User's password")

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UserResponse(BaseModel):
    """Public representation of a user account with tokenized credit management."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: Optional[str] = None
    is_active: bool
    role: str = "creator"
    tier: str = "enterprise"
    tokens_total: int = 2000
    tokens_used: int = 0
    tokens_remaining: int = 2000
    created_at: datetime
    brand_profile: Optional[BrandProfile] = None


class CreditTopUpRequest(BaseModel):
    """Payload for purchasing / allocating additional generation tokens."""

    amount: int = Field(gt=0, le=100000, default=500, description="Number of tokens to add")
    user_id: UUID | None = None


class CreditBalanceResponse(BaseModel):
    """Live credit and token balance information."""

    tokens_total: int = 2000
    tokens_used: int = 0
    tokens_remaining: int = 2000
    cost_per_generation: int = 10
    tier: str = "enterprise"


class TokenResponse(BaseModel):
    """Authentication token response upon signup or login."""

    access_token: str
    token_type: str = "bearer"
    user: UserResponse
    is_new_user: bool = False


class HiringBrief(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    company: str = Field(min_length=1, max_length=120)
    department: str = Field(min_length=1, max_length=80)
    role: str = Field(min_length=1, max_length=120)
    location: str = Field(min_length=1, max_length=120)
    application_url: HttpUrl
    angle: Literal["opening", "candidate-tips", "team-spotlight"] = "opening"
    use_brand_kit: bool = False

    @field_validator("application_url")
    @classmethod
    def validate_application_url(cls, value: HttpUrl) -> HttpUrl:
        if value.username or value.password:
            raise ValueError("Application URLs must not include credentials")
        return value


class GenerationRequest(BaseModel):
    """Input payload for a social media generation and scheduling job."""

    prompt: str = Field(
        ...,
        min_length=3,
        max_length=2000,
        description="Text prompt describing the desired post content and visuals",
        examples=["Announcing our brand new AI productivity suite, minimalist modern 3D art"],
    )
    negative_prompt: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Optional negative prompt describing unwanted elements",
        examples=["blurry, low quality, distorted"],
    )
    width: int = Field(
        default=512,
        ge=256,
        le=1024,
        description="Image width in pixels (must be a multiple of 64)",
    )
    height: int = Field(
        default=512,
        ge=256,
        le=1024,
        description="Image height in pixels (must be a multiple of 64)",
    )
    steps: int = Field(
        default=20,
        ge=1,
        le=50,
        description="Number of denoising inference steps",
    )
    guidance_scale: float = Field(
        default=7.5,
        ge=0.0,
        le=20.0,
        description="Classifier-free guidance scale",
    )
    seed: Optional[int] = Field(
        default=None,
        ge=0,
        le=2**32 - 1,
        description="RNG seed for deterministic generation (0 to 4294967295)",
    )
    num_images: int = Field(
        default=1,
        ge=1,
        le=4,
        description="Number of images to generate",
    )
    enhance_prompt: bool = Field(
        default=False,
        description="Enhance prompt and synthesize platform captions via AI",
    )

    # Social Media Agent Specific Fields
    channels: list[str] = Field(
        default_factory=lambda: ["instagram", "linkedin", "facebook", "twitter"],
        description="Target social media channels (instagram, linkedin, facebook, twitter)",
    )
    caption: Optional[str] = Field(
        default=None,
        description="Pre-composed or synthesized social media caption",
    )
    hashtags: Optional[str] = Field(
        default=None,
        description="Recommended social hashtags for visibility",
    )
    scheduled_at: Optional[datetime] = Field(
        default=None,
        description="Scheduled publication timestamp (null for immediate draft)",
    )
    social_format: Optional[str] = Field(
        default="square",
        description="Target social format: square (1:1), landscape (16:9), portrait (9:16)",
    )

    # Advanced Smart Campaign Brief Fields
    campaign_name: Optional[str] = Field(default=None, description="Campaign title or identifier")
    brand_name: Optional[str] = Field(default="Zorvyn AI", description="Brand name")
    product_service: Optional[str] = Field(default=None, description="Product or service featured")
    objective: Optional[str] = Field(default=None, description="Campaign marketing objective")
    target_audience: Optional[str] = Field(default=None, description="Target customer segment / audience")
    industry: Optional[str] = Field(default=None, description="Industry sector")
    tone_of_voice: Optional[str] = Field(default="Bold & Visionary", description="Tone of voice")
    creative_style: Optional[str] = Field(default=None, description="Visual advertising art direction style")
    brand_colors: Optional[list[str]] = Field(default_factory=list, description="Primary & accent hex colors")
    cta: Optional[str] = Field(default=None, description="Primary Call to Action")
    hiring: Optional[HiringBrief] = None
    brand_visual_format: Literal["catalog", "billboard", "billboard3d", "lifestyle"] | None = None
    language: str = Field(default="en", max_length=80)

    @field_validator("width", "height")
    @classmethod
    def validate_multiple_of_64(cls, value: int) -> int:
        """Ensure dimensions are multiples of 64 for VAE compatibility."""
        if value % 64 != 0:
            raise ValueError(f"Dimension must be a multiple of 64, got {value}")
        return value


class DraftFeedback(BaseModel):
    rating: Literal["like", "dislike"] | None = None
    style: str | None = Field(default=None, max_length=80)
    rated_at: str | None = None


class JobResponse(BaseModel):
    """Public representation of a social media generation & scheduling job."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: Optional[UUID] = None
    status: JobStatus
    request: GenerationRequest
    enhanced_prompt: Optional[str] = None
    channels: list[str] = Field(default_factory=lambda: ["instagram", "linkedin", "facebook"])
    caption: Optional[str] = None
    hashtags: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    social_format: Optional[str] = "square"
    image_urls: list[str] = Field(default_factory=list)
    error: Optional[str] = None

    # Generated Campaign Intelligence
    campaign_name: Optional[str] = None
    creative_strategy: Optional[str] = None
    visual_concept: Optional[str] = None
    cta: Optional[str] = None
    recommended_time: Optional[str] = None
    platform_captions: Optional[dict[str, str]] = Field(default_factory=dict)
    knowledge_sources: list[str] = Field(default_factory=list)
    learned_style: str | None = None
    agent_feedback: DraftFeedback | None = None
    platform_hashtags: Optional[dict[str, str]] = Field(default_factory=dict)
    content_variations: Optional[list[dict]] = Field(default_factory=list)

    created_at: datetime
    finished_at: Optional[datetime] = None


class JobListResponse(BaseModel):
    """Paginated list of historical generation jobs."""

    items: list[JobResponse]
    total: int
    limit: int
    offset: int


class BrandScanRequest(BaseModel):
    """Payload for website scanner."""

    url: str = Field(description="Brand website URL to analyze (e.g. nike.com or https://brand.com)")


class BrandProfileResponse(BaseModel):
    """Structured brand identity parsed from website."""

    brand_name: str
    website: str
    domain: str
    tagline: Optional[str] = None
    description: Optional[str] = None
    tone: str = "Warm, expert"
    colors: list[str] = Field(default_factory=list)
    logo_url: Optional[str] = None
    favicon_url: Optional[str] = None
    products: list[str] = Field(default_factory=list)
    suggested_hashtags: list[str] = Field(default_factory=list)
    products_count: int = 0
    status: str = "success"
    scanned_live: bool = False


# ============================================================================
# SOCIAL MEDIA POST SCHEDULING & AUTOMATIONS
# ============================================================================

class ScheduleStatus(str, Enum):
    SCHEDULED = "scheduled"
    PUBLISHING = "publishing"
    PUBLISHED = "published"
    FAILED = "failed"
    CANCELLED = "cancelled"


class SocialPlatform(str, Enum):
    LINKEDIN = "linkedin"
    INSTAGRAM = "instagram"
    FACEBOOK = "facebook"
    X = "x"
    TELEGRAM = "telegram"


class CreateScheduleRequest(BaseModel):
    """Payload to schedule an automated social media post."""
    job_id: Optional[uuid.UUID] = Field(default=None, description="Optional associated generation Job ID")
    image_url: Optional[str] = Field(default=None, description="Direct URL of the image to post")
    platforms: list[str] = Field(default=["instagram", "linkedin", "facebook"], description="Target platforms to publish to")
    caption: str = Field(..., description="Post caption or headline copy")
    hashtags: Optional[str] = Field(default=None, description="Hashtags string, e.g. #AI #GenAI #Tech")
    scheduled_at: datetime = Field(..., description="Target UTC datetime when the post should be published automatically")
    auto_slot: bool = Field(default=False, description="Automatically snap to AI peak engagement time")
    campaign_name: Optional[str] = Field(default=None, description="Optional marketing campaign tag")


class ScheduledPostResponse(BaseModel):
    """Public representation of a scheduled post."""
    id: uuid.UUID
    user_id: Optional[uuid.UUID] = None
    job_id: Optional[uuid.UUID] = None
    image_url: Optional[str] = None
    platforms: list[str]
    caption: str
    hashtags: Optional[str] = None
    scheduled_at: datetime
    status: ScheduleStatus
    published_at: Optional[datetime] = None
    platform_post_ids: dict[str, str] = Field(default_factory=dict)
    error_message: Optional[str] = None
    created_at: datetime


class ScheduleListResponse(BaseModel):
    """List of upcoming & historical scheduled posts."""
    items: list[ScheduledPostResponse]
    total: int
    scheduled_count: int = 0
    published_count: int = 0


class SocialConnectRequest(BaseModel):
    """Payload to connect or update social media platform credentials."""
    platform: str = Field(..., description="Platform: linkedin, facebook, instagram")
    access_token: str = Field(..., description="OAuth or Graph API access token")
    author_urn: Optional[str] = Field(default=None, description="LinkedIn author URN e.g. urn:li:person:xyz or urn:li:organization:xyz")
    account_id: Optional[str] = Field(default=None, description="Instagram business account ID or user ID")
    page_id: Optional[str] = Field(default=None, description="Facebook page ID")


class SocialPlatformStatus(BaseModel):
    """Status details for a single social platform connection."""
    connected: bool
    platform: str
    account_name: Optional[str] = None
    account_id: Optional[str] = None
    connected_at: Optional[datetime] = None


class ConnectedPlatformsResponse(BaseModel):
    """Summary of all connected social accounts for the user."""
    platforms: dict[str, SocialPlatformStatus]



