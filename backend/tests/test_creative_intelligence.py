import json
import unittest

import httpx

from app.services.creative_intelligence import combine_brief, create_creative_plan


class CreativeIntelligenceTests(unittest.IsolatedAsyncioTestCase):
    async def test_brief_specific_and_single_request(self):
        calls = []

        def handler(request):
            payload = json.loads(request.content)
            data = json.loads(payload["messages"][1]["content"])
            calls.append(data)
            brief = data["user_prompt"]
            plan = dict(category="Campaign", visual_direction=f"Art direction for {brief}",
                        strategy="Focus on the brief", concept=brief, caption=brief, hashtags="#Campaign",
                        platform_captions={"instagram": brief, "linkedin": f"Introducing {brief}"},
                        platform_hashtags={"instagram": "#Campaign", "linkedin": "#Brand"})
            return httpx.Response(200, json={"choices": [{"message": {"content": json.dumps(plan)}}]})

        transport = httpx.MockTransport(handler)
        outputs = []
        for brief in ("Holi with children in a park", "A minimalist blue headphone catalog"):
            plan = await create_creative_plan(
                {"user_prompt": brief, "channels": ["instagram", "linkedin"]},
                api_key="test", model="test-model", transport=transport)
            self.assertIsNotNone(plan)
            output = combine_brief(brief, plan.visual_direction)
            self.assertIn(brief, output)
            self.assertNotIn("no people", output)
            self.assertNotEqual(plan.platform_captions["instagram"], plan.platform_captions["linkedin"])
            outputs.append(output)
        self.assertEqual(len(calls), 2)
        self.assertNotEqual(*outputs)

    async def test_missing_key_and_malformed_json(self):
        def never_called(request):
            self.fail("No request should be made")
        self.assertIsNone(await create_creative_plan({}, api_key=None, model="test",
                         transport=httpx.MockTransport(never_called)))
        bad = httpx.MockTransport(lambda request: httpx.Response(200,
            json={"choices": [{"message": {"content": "{}"}}]}))
        self.assertIsNone(await create_creative_plan({"user_prompt": "Test"},
                         api_key="test", model="test", transport=bad))

    async def test_provider_error_does_not_retry(self):
        calls = []
        def handler(request):
            calls.append(request)
            return httpx.Response(429)
        self.assertIsNone(await create_creative_plan({"user_prompt": "Test"},
                         api_key="test", model="test", transport=httpx.MockTransport(handler)))
        self.assertEqual(len(calls), 1)

    def test_long_brief_never_truncated(self):
        brief = "a" * 1990
        self.assertEqual(combine_brief(brief, "extra art direction"), brief)


if __name__ == "__main__":
    unittest.main()
