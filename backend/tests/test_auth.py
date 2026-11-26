import pytest
from httpx import AsyncClient

from app.core.security import get_password_hash, verify_password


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
    assert "id" in data["user"]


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
