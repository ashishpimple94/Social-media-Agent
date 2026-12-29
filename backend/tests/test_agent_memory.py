import importlib.util
import unittest
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from app.services.agent_memory import (
    ADAPTIVE_STYLE, MAX_FEEDBACK, brand_key, resolve_style, summarize_feedback,
)


class MemoryScoringTests(unittest.TestCase):
    def test_feedback_changes_preferred_style(self):
        rows = [
            {"rating": "like", "style": "Cinematic"},
            {"rating": "like", "style": "Cinematic"},
            {"rating": "dislike", "style": "Luxury Commercial"},
            {"rating": "like", "style": "Minimalist"},
        ]
        self.assertEqual(summarize_feedback(rows)["preferred_style"], "Cinematic")
        rows = [{"rating": "dislike", "style": "Cinematic"}] * 2 + rows
        self.assertEqual(summarize_feedback(rows)["preferred_style"], "Minimalist")

    def test_no_positive_feedback_no_preference(self):
        result = summarize_feedback([
            {"rating": "dislike", "style": "Minimalist"},
            {"rating": "like", "style": "unknown prompt injection"},
            {"rating": "invalid", "style": "Cinematic"},
        ])
        self.assertIsNone(result["preferred_style"])
        self.assertEqual(result["feedback_count"], 2)
        self.assertEqual(len(result["scores"]), 1)

    def test_history_is_bounded_and_brand_is_normalized(self):
        rows = [{"rating": "like", "style": "Cinematic"}] * (MAX_FEEDBACK + 20)
        self.assertEqual(summarize_feedback(rows)["feedback_count"], MAX_FEEDBACK)
        self.assertEqual(brand_key("  Metrova "), "metrova")


class MemoryRoutingTests(unittest.IsolatedAsyncioTestCase):
    async def test_only_adaptive_mode_queries_memory(self):
        with patch("app.services.agent_memory.get_brand_memory", new_callable=AsyncMock) as memory:
            memory.return_value = {"preferred_style": "Minimalist"}
            uid = uuid4()
            self.assertEqual(await resolve_style(None, uid, "Metrova", "Cinematic"), ("Cinematic", None))
            self.assertEqual(await resolve_style(None, uid, "Metrova", ADAPTIVE_STYLE, allow_memory=False), (None, None))
            self.assertEqual(await resolve_style(None, None, "Metrova", ADAPTIVE_STYLE), (None, None))
            memory.assert_not_awaited()
            self.assertEqual(await resolve_style(None, uid, "Metrova", ADAPTIVE_STYLE), ("Minimalist", "Minimalist"))
            memory.assert_awaited_once_with(None, uid, "Metrova")


@unittest.skipUnless(importlib.util.find_spec("sqlalchemy") and importlib.util.find_spec("aiosqlite"),
                     "SQLite integration dependencies are not installed")
class MemoryDatabaseTests(unittest.IsolatedAsyncioTestCase):
    async def test_isolation_update_and_forget(self):
        from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
        from app.db.models import Base, Job, User
        from app.schemas import JobStatus
        from app.services.agent_memory import get_brand_memory, set_draft_feedback

        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        self.addAsyncCleanup(engine.dispose)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        sessions = async_sessionmaker(engine, expire_on_commit=False)
        async with sessions() as session:
            one = User(email="one@example.test", hashed_password="unused")
            two = User(email="two@example.test", hashed_password="unused")
            session.add_all([one, two])
            await session.flush()
            def draft(owner, brand):
                return Job(user_id=owner.id, status=JobStatus.DONE, prompt="Original brief",
                           width=512, height=512, steps=20, guidance_scale=7.5, num_images=1,
                           campaign_metadata={"brand_name": brand, "unrelated": True},
                           prompt_hash="a" * 64)
            first, other_brand, other_user = draft(one, "Metrova"), draft(one, "Other"), draft(two, "Metrova")
            session.add_all([first, other_brand, other_user])
            await session.commit()
            self.assertIsNone(await set_draft_feedback(session, two.id, first.id, "like", "Minimalist"))
            await set_draft_feedback(session, one.id, first.id, "like", "Cinematic")
            await set_draft_feedback(session, one.id, other_brand.id, "like", "Minimalist")
            await set_draft_feedback(session, two.id, other_user.id, "like", "Minimalist")
            memory = await get_brand_memory(session, one.id, " metrova ")
            self.assertEqual(memory["feedback_count"], 1)
            self.assertEqual(memory["preferred_style"], "Cinematic")
            updated = await set_draft_feedback(session, one.id, first.id, "dislike", "Cinematic")
            self.assertTrue(updated.campaign_metadata["unrelated"])
            self.assertIsNone((await get_brand_memory(session, one.id, "Metrova"))["preferred_style"])
            await set_draft_feedback(session, one.id, first.id, None, None)
            self.assertEqual((await get_brand_memory(session, one.id, "Metrova"))["feedback_count"], 0)
            self.assertEqual((await get_brand_memory(session, two.id, "Metrova"))["preferred_style"], "Minimalist")


if __name__ == "__main__":
    unittest.main()
