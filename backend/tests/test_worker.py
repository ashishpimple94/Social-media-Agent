from typing import Any
from unittest.mock import MagicMock
from uuid import uuid4
import pytest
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
