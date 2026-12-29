from functools import lru_cache
from pathlib import Path
from typing import Literal
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=[
            str(Path(__file__).resolve().parents[2] / ".env"),
            str(Path(__file__).resolve().parents[1] / ".env"),
            ".env",
        ],
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    CASHFREE_SANDBOX_APP_ID: str = ""
    CASHFREE_SANDBOX_SECRET: str = Field(default="", repr=False)

    GENERATOR_BACKEND: Literal["diffusers", "mock", "flux"] = Field(
        default="flux",
        description="Machine learning generator backend: flux, diffusers, or mock",
    )
    MODEL_ID: str = Field(
        default="stabilityai/sdxl-turbo",
        description="Hugging Face model ID for diffusers",
    )
    DEVICE: Literal["auto", "cuda", "mps", "cpu"] = Field(
        default="auto",
        description="Execution target device",
    )
    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/imagegen",
        description="SQLAlchemy async database connection string",
    )
    REDIS_URL: str = Field(
        default="redis://127.0.0.1:6379/0",
        description="Redis connection string for queue and caching",
    )
    OUTPUT_DIR: str = Field(
        default="static/images",
        description="Local directory path to save generated images",
    )
    PUBLIC_BASE_URL: str = Field(
        default="http://localhost:8000",
        description="Public base URL used to construct image URLs",
    )
    CORS_ORIGINS: list[str] = Field(
        default=["http://localhost:3000"],
        description="Allowed CORS origin URLs",
    )
    RATE_LIMIT_PER_MINUTE: int = Field(
        default=20,
        description="Maximum generation requests allowed per minute per client IP",
    )
    CACHE_TTL_SECONDS: int = Field(
        default=86400,
        description="Cache expiration time in seconds for seeded generations",
    )
    LLM_PROVIDER: Literal["builtin", "gemini", "openai", "openrouter", "auto"] = Field(
        default="openrouter",
        description="Provider for prompt enhancement: openrouter, gemini, openai, builtin, or auto",
    )
    CREATIVE_PLANNER_ENABLED: bool = True
    CREATIVE_PLANNER_MODEL: str = "openai/gpt-4o-mini"
    GEMINI_API_KEY: str | None = Field(
        default=None,
        description="Google Gemini / Imagen API key",
    )
    OPENAI_API_KEY: str | None = Field(
        default=None,
        description="OpenAI API key for DALL-E 3",
    )
    OPENROUTER_API_KEY: str | None = Field(
        default=None,
        description="OpenRouter API key for multi-LLM unified generation and image routing",
    )
    FAL_KEY: str | None = Field(
        default=None,
        description="Fal.ai API key for ultra-fast FLUX.1 generation",
    )
    TOGETHER_API_KEY: str | None = Field(
        default=None,
        description="Together AI API key for serverless FLUX.1 generation",
    )
    HF_TOKEN: str | None = Field(
        default=None,
        description="Hugging Face User Access Token for serverless inference",
    )
    LINKEDIN_CLIENT_ID: str | None = Field(
        default=None,
        description="LinkedIn OAuth2 App Client ID",
    )
    LINKEDIN_CLIENT_SECRET: str | None = Field(
        default=None,
        description="LinkedIn OAuth2 App Client Secret",
    )
    GOOGLE_CLIENT_ID: str = ""

    # Transactional approval mail is disabled until an authenticated SMTP mailbox is configured.
    SMTP_HOST: str = ""
    SMTP_PORT: int = Field(default=465, ge=1, le=65535)
    SMTP_SECURITY: Literal["ssl", "starttls"] = "ssl"
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = Field(default="", repr=False)
    SMTP_FROM_EMAIL: str = ""

    JWT_SECRET_KEY: str = Field(
        default="aura-diffusion-super-secret-jwt-key-2026-change-in-production",
        description="Secret key for signing and validating JWT tokens",
    )
    JWT_ALGORITHM: str = Field(
        default="HS256",
        description="Algorithm used for signing JWT tokens",
    )
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=1440,
        description="JWT access token expiration in minutes (default 24 hours)",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
