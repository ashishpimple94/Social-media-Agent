import pytest
from httpx import AsyncClient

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


@pytest.mark.asyncio
async def test_signup_success(client: AsyncClient):
    """Verify successful user registration returns access token and user info."""
    response = await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "alice@example.com",
            "password": "mypassword123",
            "full_name": "Alice Wonderland",
        },
    )
    assert response.status_code == 201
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
async def test_public_signup_cannot_provision_admin(client: AsyncClient):
    payload = {"email": "admin@example.com", "password": "secure-password-123"}
    assert (await client.post("/api/v1/auth/signup", json={**payload, "role": "admin", "tier": "enterprise"})).status_code == 422
    user = (await client.post("/api/v1/auth/signup", json=payload)).json()
    assert user["user"]["role"] == "creator"
    assert user["user"]["tier"] == "small_business"
    headers = {"Authorization": f"Bearer {user['access_token']}"}
    assert (await client.get("/api/v1/auth/users", headers=headers)).status_code == 403


@pytest.mark.asyncio
async def test_existing_admin_can_provision_account(client: AsyncClient, db_session):
    password = "secure-password-123"
    await UserRepository(db_session).create(
        email="operator@example.com", hashed_password=get_password_hash(password), role="admin", tier="enterprise",
    )
    login = await client.post("/api/v1/auth/login", json={"email": "operator@example.com", "password": password})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    response = await client.post("/api/v1/auth/users", headers=headers, json={
        "email": "manager@example.com", "password": password, "role": "manager", "tier": "enterprise",
    })
    assert response.status_code == 201
    assert response.json()["role"] == "manager"
    assert response.json()["tier"] == "enterprise"


@pytest.mark.asyncio
async def test_brand_profile_is_persisted_for_only_the_signed_in_account(client: AsyncClient):
    async def signup(email):
        response = await client.post("/api/v1/auth/signup", json={"email": email, "password": "secure-password-123"})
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
async def test_signup_duplicate_email(client: AsyncClient):
    """Verify signup with an already registered email fails with 400."""
    payload = {
        "email": "duplicate@example.com",
        "password": "securepassword",
        "full_name": "Duplicate User",
    }
    res1 = await client.post("/api/v1/auth/signup", json=payload)
    assert res1.status_code == 201

    res2 = await client.post("/api/v1/auth/signup", json=payload)
    assert res2.status_code == 400
    assert "already exists" in res2.json()["detail"].lower()


@pytest.mark.asyncio
async def test_signup_short_password(client: AsyncClient):
    """Verify signup fails validation when password is too short."""
    response = await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "short@example.com",
            "password": "123",
            "full_name": "Short Pw",
        },
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_login_success(client: AsyncClient):
    """Verify valid login returns access token and user profile."""
    # Register first
    await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "bob@example.com",
            "password": "password456",
            "full_name": "Bob Builder",
        },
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
async def test_login_invalid_credentials(client: AsyncClient):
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
    await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "charlie@example.com",
            "password": "correct_password",
        },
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
async def test_get_me_endpoints(client: AsyncClient):
    """Verify /api/v1/auth/me returns current user with valid Bearer token."""
    signup_res = await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "dave@example.com",
            "password": "password789",
            "full_name": "Dave Developer",
        },
    )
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
async def test_authenticated_generation_associates_user(client: AsyncClient):
    """Verify generation submitted with Bearer token is linked to the user."""
    signup_res = await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "artist@example.com",
            "password": "artistpassword",
            "full_name": "Digital Artist",
        },
    )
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
