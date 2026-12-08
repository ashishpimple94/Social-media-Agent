import pytest
from httpx import AsyncClient

from app.schemas import GenerationRequest
from app.services.cache import compute_cache_key


def test_cache_key_computation():
    """Verify compute_cache_key returns None when seed is omitted."""
    req_unseeded = GenerationRequest(prompt="Test unseeded", seed=None)
    assert compute_cache_key(req_unseeded) is None

    req_seeded = GenerationRequest(prompt="Test seeded", seed=42)
    key = compute_cache_key(req_seeded)
    assert key is not None
    assert key.startswith("gen_cache:")


@pytest.mark.asyncio
async def test_cache_hit_with_seed_skips_queue(
    generation_client: AsyncClient,
    fake_redis,
    mock_arq,
):
    """Ensure seeded request reuses cached images and skips queue on hit."""
    payload = {
        "prompt": "Cyberpunk city skyline at night",
        "width": 512,
        "height": 512,
        "steps": 20,
        "guidance_scale": 7.5,
        "seed": 99999,
        "num_images": 1,
    }

    # First request: cache miss, enqueued
    res1 = await generation_client.post("/api/v1/generations", json=payload)
    assert res1.status_code == 202
    job1 = res1.json()
    assert job1["status"] == "queued"
    assert len(mock_arq.enqueued) == 1

    # Simulate worker saving result in cache
    from app.services.cache import GenerationCache
    cache = GenerationCache(fake_redis)
    cached_urls = ["http://testserver/images/cached_result.png"]
    req_obj = GenerationRequest(**payload)
    await cache.set(req_obj, cached_urls)

    # Second identical request with same seed: cache HIT
    res2 = await generation_client.post("/api/v1/generations", json=payload)
    assert res2.status_code == 202
    job2 = res2.json()
    assert job2["status"] == "done"
    assert job2["image_urls"] == cached_urls
    # Queue count must NOT have increased!
    assert len(mock_arq.enqueued) == 1


@pytest.mark.asyncio
async def test_unseeded_request_never_cached(
    generation_client: AsyncClient,
    fake_redis,
    mock_arq,
):
    """Ensure requests without seed are never served from cache."""
    payload = {
        "prompt": "Random artistic explosion",
        "width": 512,
        "height": 512,
        "seed": None,
    }

    # Request 1
    res1 = await generation_client.post("/api/v1/generations", json=payload)
    assert res1.status_code == 202
    assert len(mock_arq.enqueued) == 1

    # Request 2 with same prompt
    res2 = await generation_client.post("/api/v1/generations", json=payload)
    assert res2.status_code == 202
    assert res2.json()["status"] == "queued"
    # Queue count increases because unseeded request is non-deterministic
    assert len(mock_arq.enqueued) == 2
