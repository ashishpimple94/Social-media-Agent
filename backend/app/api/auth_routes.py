import logging
from secrets import compare_digest, token_urlsafe
from typing import Any, Optional
import jwt
from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from uuid import UUID
from app.api.auth import get_current_user, require_admin
from app.core.config import Settings, get_settings
from app.core.security import (
    create_access_token,
    verify_password,
)
from app.db.models import User
from app.db.repository import TOKENS_PER_IMAGE, UserRepository
from app.db.session import get_session
from app.schemas import (
    BrandProfile,
    CreditBalanceResponse,
    CreditTopUpRequest,
    TokenResponse,
    UserClassificationUpdate,
    UserLogin,
    UserResponse,
)

logger = logging.getLogger(__name__)

auth_router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

GOOGLE_NONCE_COOKIE = "zorvyn_google_nonce"
GOOGLE_AUTH_PATH = "/api/v1/auth/google"
google_keys = jwt.PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", timeout=5)


class GoogleCredential(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)


def verify_google_credential(credential: str, client_id: str) -> dict:
    key = google_keys.get_signing_key_from_jwt(credential).key
    claims = jwt.decode(
        credential,
        key,
        algorithms=["RS256"],
        audience=client_id,
        options={"require": ["iss", "aud", "exp", "iat", "sub", "nonce", "email", "email_verified"]},
    )
    if claims["iss"] not in ("https://accounts.google.com", "accounts.google.com"):
        raise jwt.InvalidIssuerError()
    return claims


@auth_router.post("/signup", include_in_schema=False)
async def password_signup_disabled() -> None:
    raise HTTPException(status_code=403, detail="New accounts must sign up with Google.")


@auth_router.get("/google")
async def begin_google_auth(
    request: Request, response: Response, settings: Settings = Depends(get_settings),
) -> dict[str, str]:
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured.")
    nonce = token_urlsafe(32)
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(
        GOOGLE_NONCE_COOKIE, nonce, max_age=600, httponly=True, samesite="lax",
        secure=request.url.scheme == "https" or settings.PUBLIC_BASE_URL.startswith("https://"),
        path=GOOGLE_AUTH_PATH,
    )
    return {"client_id": settings.GOOGLE_CLIENT_ID, "nonce": nonce}


@auth_router.post("/google", response_model=TokenResponse)
async def google_auth(
    payload: GoogleCredential,
    response: Response,
    nonce: Optional[str] = Cookie(None, alias=GOOGLE_NONCE_COOKIE),
    settings: Settings = Depends(get_settings),
    session: AsyncSession = Depends(get_session),
) -> TokenResponse:
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured.")
    if not nonce:
        raise HTTPException(status_code=401, detail="Google sign-in expired. Reload and try again.")
    try:
        claims = await run_in_threadpool(verify_google_credential, payload.credential, settings.GOOGLE_CLIENT_ID)
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(status_code=503, detail="Google sign-in is temporarily unavailable.") from None
    except (jwt.PyJWTError, ValueError):
        raise HTTPException(status_code=401, detail="Google could not verify this sign-in.") from None

    email = claims.get("email")
    subject = claims.get("sub")
    claim_nonce = claims.get("nonce")
    if not (
        isinstance(email, str) and 0 < len(email) <= 255 and "@" in email
        and isinstance(subject, str) and 0 < len(subject) <= 255
        and claims.get("email_verified") is True
        and isinstance(claim_nonce, str) and compare_digest(claim_nonce.encode(), nonce.encode())
    ):
        raise HTTPException(status_code=401, detail="Google could not verify this sign-in.")

    repo = UserRepository(session)
    user = await repo.get_by_google_subject(subject)
    created = False
    if not user:
        if await repo.get_by_email(email):
            raise HTTPException(status_code=409, detail="This email already has an account. Use your existing sign-in method.")
        name = claims.get("name")
        try:
            user = await repo.create(
                email=email, hashed_password="google-only", full_name=name[:255] if isinstance(name, str) else None,
                tokens_total=TOKENS_PER_IMAGE, google_subject=subject,
            )
            created = True
        except IntegrityError:
            await session.rollback()
            user = await repo.get_by_google_subject(subject)
            if not user:
                if await repo.get_by_email(email):
                    raise HTTPException(status_code=409, detail="This email already has an account. Use your existing sign-in method.") from None
                raise
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This user account has been deactivated.")
    response.headers["Cache-Control"] = "no-store"
    response.delete_cookie(GOOGLE_NONCE_COOKIE, path=GOOGLE_AUTH_PATH)
    return TokenResponse(
        access_token=create_access_token(subject=user.id, extra_claims={"email": user.email}),
        token_type="bearer",
        user=user.to_response(),
        is_new_user=created,
    )


@auth_router.post(
    "/login",
    response_model=TokenResponse,
    summary="Authenticate and obtain JWT access token",
)
async def login(
    payload: UserLogin,
    session: AsyncSession = Depends(get_session),
) -> TokenResponse:
    """Validate user credentials and return an access token with user details."""
    user_repo = UserRepository(session)
    user = await user_repo.get_by_email(payload.email)

    if not user or user.google_subject or not await run_in_threadpool(verify_password, payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This user account has been deactivated.",
        )

    access_token = create_access_token(
        subject=user.id,
        extra_claims={"email": user.email},
    )
    logger.info("User logged in successfully: %s", user.id)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user.to_response(),
    )


@auth_router.get(
    "/me",
    response_model=UserResponse,
    summary="Get profile of currently authenticated user",
)
async def get_me(
    current_user: User = Depends(get_current_user),
) -> UserResponse:
    """Return the profile information of the currently authenticated user."""
    return current_user.to_response()


@auth_router.put("/me/brand-profile", response_model=UserResponse)
async def update_brand_profile(
    profile: BrandProfile,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserResponse:
    """Save the signed-in account's brand identity."""
    current_user.brand_profile = profile.model_dump(mode="json")
    await session.commit()
    await session.refresh(current_user)
    return current_user.to_response()


@auth_router.get(
    "/credits",
    response_model=CreditBalanceResponse,
    summary="Get live credit and token balance of authenticated user",
)
async def get_credits(
    current_user: User = Depends(get_current_user),
) -> CreditBalanceResponse:
    """Return the remaining diffusion tokens and per-generation cost."""
    total = getattr(current_user, "tokens_total", 2000) or 2000
    used = getattr(current_user, "tokens_used", 0) or 0
    remaining = max(0, total - used)
    return CreditBalanceResponse(
        tokens_total=total,
        tokens_used=used,
        tokens_remaining=remaining,
        cost_per_generation=TOKENS_PER_IMAGE,
        tier=current_user.tier or "enterprise",
    )


@auth_router.post(
    "/credits/topup",
    response_model=UserResponse,
    summary="Top up diffusion generation credits",
)
async def topup_credits(
    payload: CreditTopUpRequest,
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
) -> UserResponse:
    """Grant image credits to an account after payment has been confirmed."""
    user_repo = UserRepository(session)
    updated = await user_repo.topup_tokens(payload.user_id or admin.id, payload.amount, admin.id)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    logger.info("Admin %s granted %s credits to account %s", admin.id, payload.amount, updated.id)
    return updated.to_response()


@auth_router.post(
    "/logout",
    summary="Log out of the current session",
)
async def logout(
    current_user: User = Depends(get_current_user),
) -> dict[str, str]:
    """Acknowledge user logout on the server."""
    logger.info(f"User logged out: {current_user.id}")
    return {"message": "Successfully logged out."}


@auth_router.get(
    "/users",
    response_model=list[UserResponse],
    summary="List all users with their classification (Admin only)",
)
async def list_users(
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> list[UserResponse]:
    """Return all registered users with their role, subscription tier, and status."""
    user_repo = UserRepository(session)
    users = await user_repo.list_all(limit=100)
    return [u.to_response() for u in users]


@auth_router.patch(
    "/users/{user_id}/classification",
    response_model=UserResponse,
    summary="Update a user's role and business tier (Admin only)",
)
async def update_user_classification(
    user_id: UUID,
    payload: UserClassificationUpdate,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> UserResponse:
    """Update role (admin/manager/creator/viewer) and subscription tier for a user."""
    user_repo = UserRepository(session)
    updated = await user_repo.update_classification(
        user_id=user_id,
        role=payload.role.value if payload.role else None,
        tier=payload.tier.value if payload.tier else None,
        is_active=payload.is_active,
    )
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User {user_id} not found.",
        )
    logger.info(f"Admin {admin.email} updated user {user_id} classification: role={updated.role}, tier={updated.tier}")
    return updated.to_response()


@auth_router.delete(
    "/users/{user_id}",
    summary="Delete a user account (Admin only)",
)
async def delete_user(
    user_id: UUID,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict[str, Any]:
    """Permanently delete a user account. Super Admin cannot delete their own active account."""
    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own active administrator account.",
        )
    user_repo = UserRepository(session)
    success = await user_repo.delete(user_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User {user_id} not found.",
        )
    logger.info(f"Admin {admin.email} deleted user account {user_id}")
    return {"status": "success", "message": f"User {user_id} successfully deleted."}


@auth_router.patch(
    "/me/classification",
    response_model=UserResponse,
    summary="Update active user's business tier preference",
)
async def update_my_tier(
    payload: UserClassificationUpdate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserResponse:
    """Allow an authenticated user to update their selected business scale tier."""
    user_repo = UserRepository(session)
    updated = await user_repo.update_classification(
        user_id=current_user.id,
        tier=payload.tier.value if payload.tier else None,
    )
    return (updated or current_user).to_response()
