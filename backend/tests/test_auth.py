from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from httpx import AsyncClient

from app.api import auth_routes
from app.core.security import get_password_hash, verify_password
from app.db.repository import UserRepository


def test_password_hash_and_verify():
    """Verify password hashing and secure constant-time verification."""
    password = "SuperSecretPassword123!"
    hashed = get_password_hash(password)

    assert hashed.startswith("pbkdf2_sha256$")
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False
    assert verify_password("", hashed) is False


def test_google_credentials_are_verified_with_configured_audience(monkeypatch):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        auth_routes.google_keys, "get_signing_key_from_jwt", lambda _: SimpleNamespace(key=private_key.public_key())
    )
    now = datetime.now(timezone.utc)
    claims = {
        "iss": "https://accounts.google.com", "aud": "zorvyn", "iat": now, "exp": now + timedelta(minutes=1),
        "sub": "google-user", "nonce": "test-nonce", "email": "user@example.com", "email_verified": True,
    }
    token = jwt.encode(claims, private_key, algorithm="RS256")
    assert auth_routes.verify_google_credential(token, "zorvyn")["sub"] == "google-user"
    with pytest.raises(jwt.InvalidAudienceError):
        auth_routes.verify_google_credential(token, "another-app")
    with pytest.raises(jwt.InvalidIssuerError):
        wrong_issuer = jwt.encode({**claims, "iss": "https://wrong.example"}, private_key, algorithm="RS256")
        auth_routes.verify_google_credential(wrong_issuer, "zorvyn")
    with pytest.raises(jwt.ExpiredSignatureError):
        expired = jwt.encode({**claims, "exp": now - timedelta(seconds=1)}, private_key, algorithm="RS256")
        auth_routes.verify_google_credential(expired, "zorvyn")


@pytest.mark.asyncio
async def test_signup_success(client: AsyncClient, google_signup):
    """Verify successful user registration returns access token and user info."""
    response = await google_signup("alice@example.com", "Alice Wonderland")
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["full_name"] == "Alice Wonderland"
    assert data["user"]["is_active"] is True
    assert data["user"]["role"] == "creator"
    assert data["user"]["tier"] == "small_business"
    assert "id" in data["user"]


@pytest.mark.asyncio
async def test_public_signup_cannot_provision_admin(client: AsyncClient, google_signup):
    payload = {"email": "admin@example.com", "password": "secure-password-123"}
    assert (await client.post("/api/v1/auth/signup", json={**payload, "role": "admin", "tier": "enterprise"})).status_code == 403
    user = (await google_signup(payload["email"], role="admin", tier="enterprise")).json()
    assert user["user"]["role"] == "creator"
    assert user["user"]["tier"] == "small_business"
    headers = {"Authorization": f"Bearer {user['access_token']}"}
    assert (await client.get("/api/v1/auth/users", headers=headers)).status_code == 403


@pytest.mark.asyncio
async def test_existing_admin_can_classify_google_account(client: AsyncClient, db_session, google_signup):
    password = "secure-password-123"
    await UserRepository(db_session).create(
        email="operator@example.com", hashed_password=get_password_hash(password), role="admin", tier="enterprise",
    )
    login = await client.post("/api/v1/auth/login", json={"email": "operator@example.com", "password": password})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    created = await google_signup("manager@example.com")
    user_id = created.json()["user"]["id"]
    assert (await client.post("/api/v1/auth/users", headers=headers, json={
        "email": "bypass@example.com", "password": password,
    })).status_code == 405
    response = await client.patch(f"/api/v1/auth/users/{user_id}/classification", headers=headers, json={
        "role": "manager", "tier": "enterprise",
    })
    assert response.status_code == 200
    assert response.json()["role"] == "manager"
    assert response.json()["tier"] == "enterprise"


@pytest.mark.asyncio
async def test_brand_profile_is_persisted_for_only_the_signed_in_account(client: AsyncClient, google_signup):
    async def signup(email):
        response = await google_signup(email)
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    owner = await signup("brand-owner@example.com")
    other = await signup("different-brand@example.com")
    profile = {"brandName": "Relay Systems", "industry": "Software", "targetAudience": "Engineering leaders"}
    endpoint = "/api/v1/auth/me/brand-profile"
    assert (await client.put(endpoint, headers=owner, json={**profile, "primaryColor": "incorrect"})).status_code == 422
    saved = await client.put(endpoint, headers=owner, json=profile)
    assert saved.status_code == 200
    result = (await client.get("/api/v1/auth/me", headers=owner)).json()["brand_profile"]
    assert {key: result[key] for key in profile} == profile
    assert (await client.get("/api/v1/auth/me", headers=other)).json()["brand_profile"] is None


@pytest.mark.asyncio
async def test_google_signup_reuses_subject_without_granting_another_trial(google_signup):
    first = await google_signup("duplicate@example.com", subject="google-id")
    assert first.status_code == 200
    assert first.json()["is_new_user"] is True

    second = await google_signup("new-email@example.com", subject="google-id")
    assert second.status_code == 200
    assert second.json()["is_new_user"] is False
    assert second.json()["user"]["id"] == first.json()["user"]["id"]


@pytest.mark.asyncio
async def test_password_signup_is_disabled(client: AsyncClient):
    response = await client.post("/api/v1/auth/signup", json={
        "email": "new@example.com", "password": "securepassword",
    })
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_google_rejects_invalid_claims_and_email_collisions(google_signup, db_session):
    assert (await google_signup("unverified@example.com", email_verified=False)).status_code == 401
    assert (await google_signup("wrong-nonce@example.com", nonce="different")).status_code == 401
    await UserRepository(db_session).create(
        email="legacy@example.com", hashed_password=get_password_hash("legacy-password"), role="admin",
    )
    assert (await google_signup("legacy@example.com")).status_code == 409


@pytest.mark.asyncio
async def test_login_success(client: AsyncClient, db_session):
    """Verify valid login returns access token and user profile."""
    await UserRepository(db_session).create(
        email="bob@example.com", hashed_password=get_password_hash("password456"), full_name="Bob Builder",
    )

    # Login
    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "bob@example.com",
            "password": "password456",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "bob@example.com"


@pytest.mark.asyncio
async def test_login_invalid_credentials(client: AsyncClient, db_session):
    """Verify login with wrong password or non-existent email returns 401."""
    # Non-existent user
    res1 = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "nobody@example.com",
            "password": "anypassword",
        },
    )
    assert res1.status_code == 401

    # Wrong password
    await UserRepository(db_session).create(
        email="charlie@example.com", hashed_password=get_password_hash("correct_password"),
    )
    res2 = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "charlie@example.com",
            "password": "wrong_password",
        },
    )
    assert res2.status_code == 401


@pytest.mark.asyncio
async def test_get_me_endpoints(client: AsyncClient, google_signup):
    """Verify /api/v1/auth/me returns current user with valid Bearer token."""
    signup_res = await google_signup("dave@example.com", "Dave Developer")
    token = signup_res.json()["access_token"]

    # Valid token
    me_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "dave@example.com"
    assert me_res.json()["full_name"] == "Dave Developer"

    # Missing token
    unauth_res = await client.get("/api/v1/auth/me")
    assert unauth_res.status_code in (401, 403)

    # Invalid token
    bad_token_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert bad_token_res.status_code == 401


@pytest.mark.asyncio
async def test_authenticated_generation_associates_user(client: AsyncClient, google_signup):
    """Verify generation submitted with Bearer token is linked to the user."""
    signup_res = await google_signup("artist@example.com", "Digital Artist")
    token = signup_res.json()["access_token"]
    user_id = signup_res.json()["user"]["id"]

    # Submit generation with user token
    gen_res = await client.post(
        "/api/v1/generations",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "prompt": "Cyberpunk city at dusk, neon reflections, 8k",
            "width": 512,
            "height": 512,
            "steps": 10,
            "guidance_scale": 7.5,
            "num_images": 1,
        },
    )
    assert gen_res.status_code == 202
    job_data = gen_res.json()
    assert job_data["user_id"] == user_id

    # List generations as this user
    list_res = await client.get(
        "/api/v1/generations",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert list_res.status_code == 200
    items = list_res.json()["items"]
    assert len(items) >= 1
    assert items[0]["user_id"] == user_id
