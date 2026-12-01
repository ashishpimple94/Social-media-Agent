import logging
from datetime import datetime, timezone
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
import httpx

from app.api.auth import get_current_user
from app.db.models import User
from app.db.session import get_session
from app.schemas import (
    ConnectedPlatformsResponse,
    SocialConnectRequest,
    SocialPlatformStatus,
)
from app.services.publisher import is_sandbox_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/social", tags=["Social Media OAuth & Integration"])


async def _resolve_linkedin_identity(access_token: str) -> tuple[Optional[str], Optional[str]]:
    """Query LinkedIn OIDC userinfo or /v2/me to auto-discover member URN and display name."""
    headers = {"Authorization": f"Bearer {access_token}"}
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get("https://api.linkedin.com/v2/userinfo", headers=headers)
            if resp.status_code == 200:
                data = resp.json()
                sub = data.get("sub")
                name = data.get("name") or " ".join(
                    p for p in [data.get("given_name"), data.get("family_name")] if p
                )
                if sub:
                    return f"urn:li:person:{sub}", (name or None)

            me_resp = await client.get("https://api.linkedin.com/v2/me", headers=headers)
            if me_resp.status_code == 200:
                me_data = me_resp.json()
                member_id = me_data.get("id")
                first = me_data.get("localizedFirstName", "")
                last = me_data.get("localizedLastName", "")
                full_name = f"{first} {last}".strip()
                if member_id:
                    return f"urn:li:person:{member_id}", (full_name or None)
    except Exception as exc:
        logger.warning(f"LinkedIn profile lookup error: {exc}")
    return None, None


@router.get("/status", response_model=ConnectedPlatformsResponse)
async def get_connected_platforms(
    user: User = Depends(get_current_user),
) -> ConnectedPlatformsResponse:
    """Check connected status and details for LinkedIn, Instagram, and Facebook."""
    connected_meta = getattr(user, "connected_platforms", {}) or {}

    # LinkedIn
    li_connected = bool(getattr(user, "linkedin_access_token", None))
    li_status = SocialPlatformStatus(
        platform="linkedin",
        connected=li_connected,
        account_name=connected_meta.get("linkedin", {}).get("account_name", "LinkedIn Profile" if li_connected else None),
        account_id=getattr(user, "linkedin_author_urn", None),
        connected_at=connected_meta.get("linkedin", {}).get("connected_at"),
    )

    # Instagram
    ig_connected = bool(getattr(user, "instagram_account_id", None) and getattr(user, "meta_access_token", None))
    ig_status = SocialPlatformStatus(
        platform="instagram",
        connected=ig_connected,
        account_name=connected_meta.get("instagram", {}).get("account_name", "Instagram Business" if ig_connected else None),
        account_id=getattr(user, "instagram_account_id", None),
        connected_at=connected_meta.get("instagram", {}).get("connected_at"),
    )

    # Facebook
    fb_connected = bool(getattr(user, "facebook_page_id", None) and getattr(user, "meta_access_token", None))
    fb_status = SocialPlatformStatus(
        platform="facebook",
        connected=fb_connected,
        account_name=connected_meta.get("facebook", {}).get("account_name", "Facebook Page" if fb_connected else None),
        account_id=getattr(user, "facebook_page_id", None),
        connected_at=connected_meta.get("facebook", {}).get("connected_at"),
    )

    return ConnectedPlatformsResponse(
        platforms={
            "linkedin": li_status,
            "instagram": ig_status,
            "facebook": fb_status,
        }
    )


@router.post("/connect", response_model=ConnectedPlatformsResponse)
async def connect_social_platform(
    req: SocialConnectRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> ConnectedPlatformsResponse:
    """Connect social account by storing verified token & entity details."""
    platform = req.platform.lower().strip()
    now_iso = datetime.now(timezone.utc).isoformat()
    connected_meta = dict(getattr(user, "connected_platforms", {}) or {})

    if platform == "linkedin":
        token = req.access_token.strip()
        provided_urn = req.author_urn.strip() if req.author_urn else None
        detected_urn: Optional[str] = None
        detected_name: Optional[str] = None

        if not is_sandbox_token(token):
            detected_urn, detected_name = await _resolve_linkedin_identity(token)

        urn = provided_urn or detected_urn
        if not urn:
            if is_sandbox_token(token):
                urn = "urn:li:person:demo_creator"
            else:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        "Could not auto-detect your LinkedIn Author URN because this token does not have "
                        "'openid' + 'profile' permissions. Regenerate your token with 'openid', 'profile', "
                        "and 'w_member_social' scopes (enable 'Sign In with LinkedIn using OpenID Connect' in Products), "
                        "or enter your Author URN (urn:li:person:YOUR_ID) manually."
                    ),
                )

        if not urn.startswith("urn:li:"):
            urn = f"urn:li:person:{urn}"

        user.linkedin_access_token = token
        user.linkedin_author_urn = urn

        connected_meta["linkedin"] = {
            "account_name": detected_name or urn,
            "account_id": urn,
            "connected_at": now_iso,
        }

    elif platform == "facebook":
        user.meta_access_token = req.access_token
        page_id = req.page_id or getattr(user, "facebook_page_id", None) or "default_page"
        user.facebook_page_id = page_id

        connected_meta["facebook"] = {
            "account_name": f"FB Page ({page_id})",
            "account_id": page_id,
            "connected_at": now_iso,
        }

    elif platform == "instagram":
        user.meta_access_token = req.access_token
        ig_id = req.account_id or getattr(user, "instagram_account_id", None) or "default_ig"
        user.instagram_account_id = ig_id

        connected_meta["instagram"] = {
            "account_name": f"IG Account (@{ig_id})",
            "account_id": ig_id,
            "connected_at": now_iso,
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported social platform: {platform}. Supported: linkedin, instagram, facebook",
        )

    user.connected_platforms = connected_meta
    await session.commit()
    await session.refresh(user)

    logger.info(f"User {user.id} successfully connected platform: {platform}")
    return await get_connected_platforms(user=user)


@router.delete("/disconnect/{platform}", response_model=ConnectedPlatformsResponse)
async def disconnect_social_platform(
    platform: str,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> ConnectedPlatformsResponse:
    """Disconnect and revoke credentials for a platform."""
    plat = platform.lower().strip()
    connected_meta = dict(getattr(user, "connected_platforms", {}) or {})

    if plat == "linkedin":
        user.linkedin_access_token = None
        user.linkedin_author_urn = None
        connected_meta.pop("linkedin", None)
    elif plat == "instagram":
        user.instagram_account_id = None
        connected_meta.pop("instagram", None)
        if not getattr(user, "facebook_page_id", None):
            user.meta_access_token = None
    elif plat == "facebook":
        user.facebook_page_id = None
        connected_meta.pop("facebook", None)
        if not getattr(user, "instagram_account_id", None):
            user.meta_access_token = None
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported platform: {platform}",
        )

    user.connected_platforms = connected_meta
    await session.commit()
    await session.refresh(user)

    logger.info(f"User {user.id} disconnected platform: {plat}")
    return await get_connected_platforms(user=user)
