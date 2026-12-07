import logging
from datetime import datetime, timezone
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
import httpx
from pydantic import BaseModel, SecretStr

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

LINKEDIN_IDENTITY_MISSING = (
    "LinkedIn did not return a member ID. Check that your token has openid and profile "
    "for profile lookup and w_member_social for posting."
)


class LinkedInTokenLookup(BaseModel):
    access_token: SecretStr


class LinkedInProfilePreview(BaseModel):
    author_urn: str
    account_name: str | None


async def _resolve_linkedin_identity(access_token: str) -> tuple[Optional[str], Optional[str]]:
    """Query LinkedIn OIDC userinfo or /v2/me to auto-discover member URN and display name."""
    headers = {"Authorization": f"Bearer {access_token}"}
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get("https://api.linkedin.com/v2/userinfo", headers=headers)
            if resp.status_code == 401:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="LinkedIn rejected this access token. Generate a fresh LinkedIn access token and reconnect.",
                )
            if resp.status_code == 429 or resp.status_code >= 500:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="LinkedIn profile lookup is temporarily unavailable. Try connecting again in a few minutes.",
                )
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
    except httpx.RequestError as exc:
        logger.warning("LinkedIn profile lookup request failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Zorvyn could not reach LinkedIn to look up your profile. Try connecting again in a few minutes.",
        ) from None
    except (ValueError, AttributeError, TypeError):
        logger.warning("LinkedIn returned an unreadable profile response")
    return None, None


@router.post("/linkedin/profile", response_model=LinkedInProfilePreview)
async def lookup_linkedin_profile(
    payload: LinkedInTokenLookup,
    _user: User = Depends(get_current_user),
) -> LinkedInProfilePreview:
    """Look up a member without saving credentials or publishing a post."""
    token = payload.access_token.get_secret_value().strip()
    if not token or len(token) > 4096 or not token.isascii() or any(char.isspace() for char in token) or is_sandbox_token(token):
        raise HTTPException(status_code=400, detail="Enter a valid LinkedIn access token from the OAuth tool.")
    urn, name = await _resolve_linkedin_identity(token)
    if not urn:
        raise HTTPException(status_code=400, detail=LINKEDIN_IDENTITY_MISSING)
    return LinkedInProfilePreview(author_urn=urn, account_name=name)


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
                        "LinkedIn did not return a member ID for this access token. "
                        "Confirm that the token was issued with 'openid', 'profile', "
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


@router.get("/linkedin/callback")
async def linkedin_oauth_callback(
    code: str = None,
    error: str = None,
    error_description: str = None,
    state: str = None,
    session: AsyncSession = Depends(get_session),
) -> Any:
    """LinkedIn OAuth2 callback — exchanges auth code for access token and auto-connects."""
    from fastapi.responses import HTMLResponse
    from app.core.config import get_settings

    if error:
        return HTMLResponse(f"""
        <html><body style="font-family:sans-serif;padding:40px;background:#0f172a;color:#ef4444">
        <h2>LinkedIn OAuth Error</h2>
        <p><strong>{error}</strong></p>
        <p>{error_description or ''}</p>
        <p style="color:#94a3b8">Fix: In your LinkedIn app → Products tab → enable
        <strong>"Share on LinkedIn"</strong> and <strong>"Sign In with LinkedIn using OpenID Connect"</strong>
        then wait 15 mins and try again.</p>
        </body></html>
        """, status_code=400)

    if not code:
        return HTMLResponse("<html><body>No code received</body></html>", status_code=400)

    settings = get_settings()
    li_client_id = getattr(settings, "LINKEDIN_CLIENT_ID", None)
    li_client_secret = getattr(settings, "LINKEDIN_CLIENT_SECRET", None)
    redirect_uri = f"{settings.PUBLIC_BASE_URL}/api/v1/social/linkedin/callback"

    if not li_client_id or not li_client_secret:
        return HTMLResponse(f"""
        <html><body style="font-family:sans-serif;padding:40px;background:#0f172a;color:#fff">
        <h2>✅ LinkedIn Code Received</h2>
        <p>Your authorization code:</p>
        <code style="background:#1e293b;padding:12px;display:block;border-radius:8px;word-break:break-all;color:#38bdf8">{code}</code>
        <p style="color:#94a3b8;margin-top:20px">
        Add <strong>LINKEDIN_CLIENT_ID</strong> and <strong>LINKEDIN_CLIENT_SECRET</strong>
        to your backend .env to enable auto-exchange.<br><br>
        Or use this code manually in Settings → Connect LinkedIn.
        </p>
        </body></html>
        """)

    # Exchange code for token
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            token_resp = await client.post(
                "https://www.linkedin.com/oauth/v2/accessToken",
                data={
                    "grant_type": "authorization_code",
                    "code": code,
                    "client_id": li_client_id,
                    "client_secret": li_client_secret,
                    "redirect_uri": redirect_uri,
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            token_data = token_resp.json()
            access_token = token_data.get("access_token")

            if not access_token:
                return HTMLResponse(f"""
                <html><body style="font-family:sans-serif;padding:40px;background:#0f172a;color:#ef4444">
                <h2>Token Exchange Failed</h2>
                <pre>{token_data}</pre>
                </body></html>
                """, status_code=400)

        # Auto-detect URN
        urn, name = await _resolve_linkedin_identity(access_token)

        return HTMLResponse(f"""
        <html><body style="font-family:sans-serif;padding:40px;background:#0f172a;color:#fff;text-align:center">
        <div style="max-width:500px;margin:0 auto;background:#1e293b;padding:32px;border-radius:16px">
        <div style="font-size:3rem;margin-bottom:16px">✅</div>
        <h2 style="color:#22c55e">LinkedIn Connected!</h2>
        <p style="color:#94a3b8">Account: <strong style="color:#fff">{name or 'Your LinkedIn'}</strong></p>
        <p style="color:#94a3b8">URN: <code style="color:#38bdf8">{urn or 'auto-detected'}</code></p>
        <p style="margin-top:24px;color:#64748b;font-size:0.85rem">
        Your access token has been stored. Go back to Zorvyn AI and your LinkedIn is connected.
        </p>
        <a href="https://zorvyn.metrova.in/dashboard?tab=schedule"
           style="display:inline-block;margin-top:20px;padding:12px 28px;background:#ea580c;color:#fff;border-radius:10px;text-decoration:none;font-weight:700">
          Go to Post Scheduler →
        </a>
        </div>
        </body></html>
        """)

    except Exception as e:
        return HTMLResponse(f"""
        <html><body style="font-family:sans-serif;padding:40px;background:#0f172a;color:#ef4444">
        <h2>Error</h2><p>{str(e)}</p>
        </body></html>
        """, status_code=500)
