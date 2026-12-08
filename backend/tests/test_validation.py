import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_validation_short_prompt(generation_client: AsyncClient):
    """Ensure prompts under 3 characters fail validation."""
    response = await generation_client.post("/api/v1/generations", json={"prompt": "ab"})
    assert response.status_code == 422
    errors = response.json()["detail"]
    assert any("prompt" in str(err["loc"]) for err in errors)


@pytest.mark.asyncio
async def test_validation_bad_dimensions(generation_client: AsyncClient):
    """Ensure non-multiples of 64 or out-of-range sizes fail validation."""
    # Not multiple of 64
    res1 = await generation_client.post(
        "/api/v1/generations",
        json={"prompt": "Valid prompt here", "width": 500, "height": 512},
    )
    assert res1.status_code == 422

    # Under minimum (256)
    res2 = await generation_client.post(
        "/api/v1/generations",
        json={"prompt": "Valid prompt here", "width": 128, "height": 512},
    )
    assert res2.status_code == 422

    # Exceeding maximum (1024)
    res3 = await generation_client.post(
        "/api/v1/generations",
        json={"prompt": "Valid prompt here", "width": 2048, "height": 512},
    )
    assert res3.status_code == 422


@pytest.mark.asyncio
async def test_validation_too_many_images(generation_client: AsyncClient):
    """Ensure num_images greater than 4 fails validation."""
    response = await generation_client.post(
        "/api/v1/generations",
        json={"prompt": "Valid prompt here", "num_images": 5},
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_validation_valid_request(generation_client: AsyncClient):
    """Ensure valid request returns 202 Accepted with job metadata."""
    payload = {
        "prompt": "Futuristic neon cyberpunk city in rain, highly detailed",
        "negative_prompt": "blurry, low resolution",
        "width": 512,
        "height": 512,
        "steps": 25,
        "guidance_scale": 7.5,
        "seed": 123456,
        "num_images": 2,
    }
    response = await generation_client.post("/api/v1/generations", json=payload)
    assert response.status_code == 202
    data = response.json()
    assert data["status"] == "queued"
    assert data["request"]["prompt"] == payload["prompt"]
    assert data["request"]["num_images"] == 2
    assert "id" in data
