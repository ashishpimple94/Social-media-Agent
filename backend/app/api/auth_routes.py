import logging
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from uuid import UUID
from app.api.auth import get_current_user, require_admin
from app.core.security import (
    create_access_token,
    get_password_hash,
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
    UserCreate,
    UserLogin,
    UserResponse,
    UserSignup,
)

logger = logging.getLogger(__name__)

auth_router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@auth_router.post(
    "/signup",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
)
async def signup(
    payload: UserSignup,
    session: AsyncSession = Depends(get_session),
) -> TokenResponse:
    """Register a new user account and return an access token."""
    user_repo = UserRepository(session)
    existing_user = await user_repo.get_by_email(payload.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists.",
        )

    hashed_pw = await run_in_threadpool(get_password_hash, payload.password)
    try:
        user = await user_repo.create(
            email=payload.email,
            hashed_password=hashed_pw,
            full_name=payload.full_name,
            tokens_total=TOKENS_PER_IMAGE,
        )
    except IntegrityError:
        await session.rollback()
        if await user_repo.get_by_email(payload.email):
            raise HTTPException(status_code=400, detail="An account with this email address already exists.") from None
        raise
    logger.info("Successfully registered new user: %s", user.id)

    access_token = create_access_token(
        subject=user.id,
        extra_claims={"email": user.email},
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user.to_response(),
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

    if not user or not await run_in_threadpool(verify_password, payload.password, user.hashed_password):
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
    updated = await user_repo.topup_tokens(payload.user_id or admin.id, payload.amount)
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


@auth_router.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Admin manual user provisioning",
)
async def admin_create_user(
    payload: UserCreate,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> UserResponse:
    """Allow Super Admin to directly provision a user account with specific role and subscription tier."""
    user_repo = UserRepository(session)
    existing_user = await user_repo.get_by_email(payload.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists.",
        )

    hashed_pw = await run_in_threadpool(get_password_hash, payload.password)
    user = await user_repo.create(
        email=payload.email,
        hashed_password=hashed_pw,
        full_name=payload.full_name,
        role=payload.role.value if payload.role else "creator",
        tier=payload.tier.value if payload.tier else "small_business",
    )
    logger.info(f"Admin {admin.email} manually provisioned user: {user.id} ({user.email}) as {user.role}/{user.tier}")
    return user.to_response()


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
