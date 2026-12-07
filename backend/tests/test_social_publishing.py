from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch
import pytest

from app.db.repository import ScheduleRepository, UserRepository
from app.services.publisher import SocialMediaPublisher
from app.worker.tasks import check_and_publish_due_posts


@pytest.mark.asyncio
async def test_dispatch_multi_channel_sandbox_all_platforms():
    """Verify LinkedIn, Instagram, and Facebook sandbox dispatches succeed without TypeError."""
    publisher = SocialMediaPublisher()
    outcome = await publisher.dispatch_multi_channel(
        platforms=["linkedin", "instagram", "facebook"],
        caption="Launch announcement!",
        image_url="https://zorvyn.metrova.in/images/demo.png",
        hashtags="#AI #GenAI",
        user_credentials={
            "linkedin_access_token": "oauth_linkedin_verified_token_2026",
            "linkedin_author_urn": "urn:li:person:demo_creator",
            "meta_access_token": "oauth_instagram_verified_token_2026",
            "instagram_account_id": "17841400000000000",
            "facebook_page_id": "109283746592817",
        },
    )

    assert set(outcome.keys()) == {"linkedin", "instagram", "facebook"}
    for plat in ("linkedin", "instagram", "facebook"):
        assert outcome[plat]["success"] is True
        assert outcome[plat]["post_id"]


@pytest.mark.asyncio
async def test_social_connect_linkedin_auto_detects_urn(client):
    """Verify POST /api/v1/social/connect auto-resolves LinkedIn URN from /v2/userinfo."""
    signup = await client.post(
        "/api/v1/auth/signup",
        json={"email": "li_auto@example.com", "password": "password123", "full_name": "LI User"},
    )
    assert signup.status_code == 201
    token = signup.json()["access_token"]

    mock_userinfo = MagicMock()
    mock_userinfo.status_code = 200
    mock_userinfo.json.return_value = {"sub": "abcXYZ123", "name": "Ashish Pimple"}

    with patch("app.api.social_oauth_routes.httpx.AsyncClient") as mock_client_cls:
        mock_client = AsyncMock()
        mock_client.get = AsyncMock(return_value=mock_userinfo)
        mock_client_cls.return_value.__aenter__.return_value = mock_client

        preview = await client.post(
            "/api/v1/social/linkedin/profile",
            headers={"Authorization": f"Bearer {token}"},
            json={"access_token": "AQW_REAL_LINKEDIN_TOKEN"},
        )
        assert preview.status_code == 200
        assert preview.json() == {"author_urn": "urn:li:person:abcXYZ123", "account_name": "Ashish Pimple"}
        before_connect = await client.get("/api/v1/social/status", headers={"Authorization": f"Bearer {token}"})
        assert before_connect.json()["platforms"]["linkedin"]["connected"] is False

        resp = await client.post(
            "/api/v1/social/connect",
            headers={"Authorization": f"Bearer {token}"},
            json={"platform": "linkedin", "access_token": "AQW_REAL_LINKEDIN_TOKEN"},
        )

    assert resp.status_code == 200
    li = resp.json()["platforms"]["linkedin"]
    assert li["connected"] is True
    assert li["account_id"] == "urn:li:person:abcXYZ123"
    assert li["account_name"] == "Ashish Pimple"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("provider_status", "expected_status", "message"),
    [(401, 400, "rejected this access token"), (403, 400, "openid"), (429, 503, "temporarily unavailable")],
)
async def test_social_connect_linkedin_reports_lookup_failure(client, provider_status, expected_status, message):
    signup = await client.post(
        "/api/v1/auth/signup",
        json={"email": "li_denied@example.com", "password": "password123"},
    )
    assert signup.status_code == 201
    token = signup.json()["access_token"]

    mock_denied = MagicMock()
    mock_denied.status_code = provider_status

    with patch("app.api.social_oauth_routes.httpx.AsyncClient") as mock_client_cls:
        mock_client = AsyncMock()
        mock_client.get = AsyncMock(return_value=mock_denied)
        mock_client_cls.return_value.__aenter__.return_value = mock_client

        resp = await client.post(
            "/api/v1/social/connect",
            headers={"Authorization": f"Bearer {token}"},
            json={"platform": "linkedin", "access_token": "AQW_W_MEMBER_SOCIAL_ONLY"},
        )

    assert resp.status_code == expected_status
    assert message in resp.json()["detail"]


@pytest.mark.asyncio
async def test_worker_due_posts_loads_user_credentials(test_session_factory, db_session):
    """Verify background worker passes the post owner's social tokens to publisher."""
    user_repo = UserRepository(db_session)
    user = await user_repo.create(email="sched_worker@example.com", hashed_password="hashed_pw")
    user.linkedin_access_token = "REAL_USER_LI_TOKEN"
    user.linkedin_author_urn = "urn:li:person:owner123"
    await db_session.commit()

    sched_repo = ScheduleRepository(db_session)
    due_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    await sched_repo.create(
        user_id=user.id,
        job_id=None,
        image_url=None,
        platforms=["linkedin"],
        caption="Scheduled worker test",
        hashtags="#Test",
        scheduled_at=due_at,
    )

    async def dispatch_while_another_sweep_runs(**kwargs):
        assert await check_and_publish_due_posts({"session_factory": test_session_factory}) == 0
        return {"linkedin": {"success": True, "post_id": "urn:li:share:999"}}

    mock_publisher = MagicMock()
    mock_publisher.dispatch_multi_channel = AsyncMock(side_effect=dispatch_while_another_sweep_runs)

    with patch("app.services.publisher.get_social_publisher", return_value=mock_publisher):
        published = await check_and_publish_due_posts({"session_factory": test_session_factory})

    assert published == 1
    mock_publisher.dispatch_multi_channel.assert_awaited_once()
    call_kwargs = mock_publisher.dispatch_multi_channel.await_args.kwargs
    assert call_kwargs["user_credentials"]["linkedin_access_token"] == "REAL_USER_LI_TOKEN"
    assert call_kwargs["user_credentials"]["linkedin_author_urn"] == "urn:li:person:owner123"


@pytest.mark.asyncio
async def test_near_future_schedule_stays_queued(client, test_session_factory):
    scheduled_at = datetime.now(timezone.utc) + timedelta(seconds=30)
    response = await client.post("/api/v1/schedules", json={
        "caption": "Scheduled for later",
        "platforms": ["linkedin"],
        "scheduled_at": scheduled_at.isoformat(),
    })

    assert response.status_code == 201
    assert response.json()["status"] == "scheduled"
    assert datetime.fromisoformat(response.json()["scheduled_at"]) == scheduled_at
    assert await check_and_publish_due_posts({"session_factory": test_session_factory}) == 0


@pytest.mark.asyncio
async def test_due_schedule_without_live_account_is_failed(client, test_session_factory, db_session):
    repo = ScheduleRepository(db_session)
    post = await repo.create(
        user_id=None,
        job_id=None,
        image_url=None,
        platforms=["linkedin"],
        caption="Cannot publish without live credentials",
        hashtags=None,
        scheduled_at=datetime.now(timezone.utc) - timedelta(seconds=1),
    )

    with patch("app.services.publisher.get_social_publisher") as publisher:
        assert await check_and_publish_due_posts({"session_factory": test_session_factory}) == 0
    publisher.assert_not_called()

    response = await client.get(f"/api/v1/schedules/{post.id}")
    assert response.json()["status"] == "failed"
    assert "Connect a live account" in response.json()["error_message"]
    retry = await client.post(f"/api/v1/schedules/{post.id}/publish-now")
    assert retry.status_code == 409
