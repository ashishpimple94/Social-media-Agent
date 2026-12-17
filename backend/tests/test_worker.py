from typing import Any
from unittest.mock import MagicMock
from uuid import uuid4
import pytest
from PIL import Image
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.db.repository import JobRepository
from app.ml.mock_generator import MockImageGenerator
from app.schemas import GenerationRequest, JobStatus
from app.services.cache import GenerationCache
from app.services.storage import LocalImageStorage
from app.worker.tasks import generate_image


@pytest.fixture
def worker_ctx(test_session_factory, fake_redis, test_settings, tmp_path) -> dict[str, Any]:
    """Construct worker context containing generator, storage, repo, and cache."""
    generator = MockImageGenerator()
    generator.load()

    storage = LocalImageStorage(
        output_dir=str(tmp_path / "images"),
        public_base_url="http://testserver",
    )
    cache = GenerationCache(fake_redis, test_settings)

    return {
        "session_factory": test_session_factory,
        "generator": generator,
        "storage": storage,
        "cache": cache,
        "settings": test_settings,
    }


@pytest.mark.asyncio
async def test_job_lifecycle_queued_running_done(test_session_factory, worker_ctx):
    """Test full job lifecycle: queued -> running -> done via real worker task."""
    req = GenerationRequest(
        prompt="A serene mountain lake at sunrise",
        width=512,
        height=512,
        steps=10,
        num_images=1,
    )

    async with test_session_factory() as session:
        repo = JobRepository(session)
        job = await repo.create(req, prompt_hash="test_hash")
        assert job.status == JobStatus.QUEUED

    # Execute worker task
    await generate_image(worker_ctx, job.id)

    async with test_session_factory() as session:
        repo = JobRepository(session)
        updated = await repo.get(job.id)
        assert updated is not None
        assert updated.status == JobStatus.DONE
        assert len(updated.image_urls) == 1
        assert updated.image_urls[0].startswith("http://testserver/images/")
        assert updated.started_at is not None
        assert updated.finished_at is not None
        assert updated.error is None


@pytest.mark.asyncio
async def test_brand_knowledge_grounding_is_private_and_saved_for_publishing(client, worker_ctx, google_signup):
    async def signup(email):
        response = await google_signup(email)
        assert response.status_code == 200
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    owner = await signup("lantern-owner@example.com")
    other = await signup("lantern-other@example.com")
    source = {
        "brand_guide": "Tone: friendly\nVisual: warm amber backdrop\nHashtags: #NightTrail\nPrompt[Trail Lantern]: pine forest at dusk\nPrompt[Kettle]: kitchen counter",
        "product_faq": (
            "Q: How long does the Trail Lantern last?\n"
            "A: The Trail Lantern runs for eight hours.\n\n"
            "Q: What does the Kettle cost?\nA: The Kettle costs $39."
        ),
    }
    url = "/api/v1/brand/knowledge"
    assert (await client.put(url, json=source, headers=owner)).json() == source
    assert (await client.get(url, headers=other)).json() == {"brand_guide": "", "product_faq": ""}

    brief = {"prompt": "Announce the Trail Lantern", "brand_name": "NightTrail", "channels": ["linkedin"]}
    draft_url = "/api/v1/generations/enhance-prompt"
    draft = (await client.post(draft_url, json=brief, headers=owner)).json()
    assert "eight hours" in draft["caption"]
    assert "$39" not in draft["caption"]
    assert "warm amber backdrop" in draft["enhanced_prompt"]
    assert "pine forest at dusk" in draft["enhanced_prompt"]
    assert "kitchen counter" not in draft["enhanced_prompt"]
    assert draft["hashtags"] == "#NightTrail"
    assert (await client.post(draft_url, json=brief, headers=other)).json()["knowledge_sources"] == []
    unmatched = (await client.post(
        draft_url, json={**brief, "prompt": "Announce the Compass"}, headers=owner
    )).json()
    assert unmatched["knowledge_sources"] == ["Brand guide"]
    assert "eight hours" not in unmatched["caption"]

    queued = await client.post("/api/v1/generations", json={**brief, "width": 256, "height": 256}, headers=owner)
    assert queued.status_code == 202
    job_id = queued.json()["id"]
    assert (await client.put(url, json={"brand_guide": "", "product_faq": ""}, headers=owner)).status_code == 200
    await generate_image(worker_ctx, job_id)

    result_url = f"/api/v1/generations/{job_id}"
    assert (await client.get(result_url, headers=other)).status_code == 404
    result = (await client.get(result_url, headers=owner)).json()
    assert result["status"] == "done"
    assert result["knowledge_sources"] == ["Brand guide", "Product FAQ"]
    assert "pine forest at dusk" in result["enhanced_prompt"]
    assert "eight hours" in result["caption"]
    schedules = (await client.get("/api/v1/schedules", headers=owner)).json()["items"]
    assert schedules == []

    approval = {
        "job_id": job_id,
        "caption": result["caption"],
        "hashtags": result["hashtags"],
        "platforms": ["linkedin"],
        "scheduled_at": "2099-01-01T10:00:00Z",
    }
    assert (await client.post("/api/v1/schedules", headers=other, json=approval)).status_code == 404
    approved = await client.post("/api/v1/schedules", headers=owner, json=approval)
    assert approved.status_code == 201
    assert approved.json()["caption"] == result["caption"]
    assert approved.json()["hashtags"] == "#NightTrail"
    repeat = await client.post("/api/v1/schedules", headers=owner, json={**approval, "caption": "Edited"})
    assert repeat.json()["id"] == approved.json()["id"]
    assert repeat.json()["caption"] == result["caption"]
    assert (await client.get("/api/v1/schedules", headers=owner)).json()["total"] == 1


@pytest.mark.asyncio
async def test_hiring_draft_uses_confirmed_opening_details(generation_client, worker_ctx):
    response = await generation_client.post("/api/v1/generations", json={
        "prompt": "Recruitment visual with a simple headline",
        "channels": ["linkedin"],
        "width": 256,
        "height": 256,
        "hiring": {
            "company": "Relay Cloud",
            "department": "Customer Success",
            "role": "Customer Success Manager",
            "location": "Remote in India",
            "application_url": "https://example.com/jobs/customer-success",
            "angle": "team-spotlight",
        },
    })
    assert response.status_code == 202
    job_id = response.json()["id"]
    await generate_image(worker_ctx, job_id)
    draft = (await generation_client.get(f"/api/v1/generations/{job_id}")).json()
    assert draft["status"] == "done"
    assert "Customer Success Manager" in draft["caption"]
    assert "Remote in India" in draft["caption"]
    assert "https://example.com/jobs/customer-success" in draft["platform_captions"]["linkedin"]
    assert "Bangalore" not in draft["caption"]
    assert "text-free recruitment campaign background" in draft["enhanced_prompt"]
    assert "Relay Cloud" not in draft["enhanced_prompt"]
    assert "Customer Success Manager" not in draft["enhanced_prompt"]
    assert "Bangalore" not in draft["enhanced_prompt"]
    filename = draft["image_urls"][0].rsplit("/", 1)[-1]
    with Image.open(worker_ctx["storage"].output_dir / filename) as artwork:
        assert artwork.getpixel((0, artwork.height - 1)) == (15, 23, 42)
        assert (255, 255, 255) in artwork.crop((0, artwork.height // 2, artwork.width, artwork.height)).getdata()
    assert draft["request"]["hiring"]["angle"] == "team-spotlight"
    assert (await generation_client.get("/api/v1/schedules")).json()["total"] == 0


@pytest.mark.asyncio
async def test_brand_billboard_preserves_custom_size_and_art_direction(generation_client, worker_ctx):
    response = await generation_client.post("/api/v1/generations", json={
        "prompt": "Flat billboard artwork for a travel mug. Build a text-free visual with no added lettering.",
        "channels": ["facebook"],
        "brand_name": "Trail Works",
        "product_service": "insulated travel mug",
        "brand_visual_format": "billboard",
        "width": 896,
        "height": 512,
    })
    assert response.status_code == 202
    job_id = response.json()["id"]
    await generate_image(worker_ctx, job_id)
    draft = (await generation_client.get(f"/api/v1/generations/{job_id}")).json()
    assert draft["status"] == "done"
    assert draft["request"]["brand_visual_format"] == "billboard"
    assert draft["request"]["width"] == 896
    assert draft["request"]["height"] == 512
    assert "text-free" in draft["enhanced_prompt"]
    assert "Times Square" not in draft["enhanced_prompt"]
    assert draft["platform_captions"]["facebook"] == "From Trail Works: insulated travel mug"


@pytest.mark.asyncio
async def test_job_failure_path_stores_error(test_session_factory, worker_ctx):
    """Test failure path records error message and marks status failed without crashing."""
    failing_generator = MagicMock()
    failing_generator.generate.side_effect = RuntimeError("GPU Out of Memory simulated")
    worker_ctx["generator"] = failing_generator

    req = GenerationRequest(
        prompt="Prompt triggering error",
        width=512,
        height=512,
    )

    async with test_session_factory() as session:
        repo = JobRepository(session)
        job = await repo.create(req, prompt_hash="err_hash")

    # Run task - should catch error and not raise
    await generate_image(worker_ctx, job.id)

    async with test_session_factory() as session:
        repo = JobRepository(session)
        updated = await repo.get(job.id)
        assert updated is not None
        assert updated.status == JobStatus.FAILED
        assert "GPU Out of Memory" in (updated.error or "")
        assert updated.finished_at is not None


@pytest.mark.asyncio
async def test_job_idempotent_task_skips_done_job(test_session_factory, worker_ctx):
    """Ensure worker does not regenerate an already-completed job."""
    req = GenerationRequest(prompt="Already completed job", width=512, height=512)
    original_urls = ["http://testserver/images/original.png"]

    async with test_session_factory() as session:
        repo = JobRepository(session)
        job = await repo.create(req, prompt_hash="done_hash")
        await repo.mark_done(job.id, original_urls)

    # Replace generator with spy
    mock_gen = MagicMock()
    worker_ctx["generator"] = mock_gen

    # Execute task
    await generate_image(worker_ctx, job.id)

    # Generator should NOT have been called
    mock_gen.generate.assert_not_called()

    async with test_session_factory() as session:
        repo = JobRepository(session)
        updated = await repo.get(job.id)
        assert updated is not None
        assert updated.status == JobStatus.DONE
        assert updated.image_urls == original_urls
