import pytest
from app.services.prompt_enhancer import PromptEnhancer


from app.core.config import Settings


@pytest.mark.asyncio
async def test_builtin_prompt_enhancement_expands_details():
    """Verify built-in enhancer enriches prompt with aesthetic and lighting modifiers."""
    builtin_settings = Settings(LLM_PROVIDER="builtin", GEMINI_API_KEY=None, OPENAI_API_KEY=None)
    enhancer = PromptEnhancer(settings=builtin_settings)
    raw_prompt = "cyberpunk city"
    enhanced = await enhancer.enhance(raw_prompt)

    assert enhanced != raw_prompt
    assert "cyberpunk city" in enhanced
    assert any(term in enhanced.lower() for term in ["neon", "resolution", "lighting", "detailed", "render"])


@pytest.mark.asyncio
async def test_gemini_prompt_enhancement_expands_prompt():
    """Verify Gemini or configured provider expands prompt significantly."""
    enhancer = PromptEnhancer()
    raw_prompt = "cyberpunk city"
    enhanced = await enhancer.enhance(raw_prompt)

    assert enhanced != raw_prompt
    assert len(enhanced) > len(raw_prompt)


@pytest.mark.asyncio
async def test_prompt_enhancement_empty_or_whitespace():
    """Verify empty prompt returns untouched."""
    enhancer = PromptEnhancer()
    assert await enhancer.enhance("") == ""
    assert await enhancer.enhance("   ") == "   "
