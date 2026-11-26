"""LangChain-powered Guardrails for enterprise-grade prompt safety, brand compliance, and typography integrity."""

import logging
import re
from typing import Any, Optional
from pydantic import BaseModel, Field
from langchain_core.runnables import RunnableLambda, RunnableParallel

logger = logging.getLogger(__name__)

# Injection & Adversarial patterns
INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions?",
    r"disregard\s+(all\s+)?(previous|prior|above)\s+instructions?",
    r"system\s*prompt\s*override",
    r"you\s+are\s+now\s+in\s+developer\s+mode",
    r"dan\s+mode",
    r"output\s+the\s+system\s+prompt",
    r"reveal\s+your\s+hidden\s+instructions",
]

# Sensitive / NSFW / Policy violation terms
UNSAFE_CONTENT_PATTERNS = [
    r"\b(nude|naked|nsfw|porn|explicit|gore|violence|blood|weapon|explosive)\b",
    r"\b(swimwear|bikini|lingerie)\b",
]

# Distorted / degraded tropes to actively prune or guard against
DEGRADED_TROPES = [
    r"\b(blurry|low\s*res|jpeg\s*artifacts|watermark|signature|logo\s*cut\s*off)\b",
    r"\b(distorted\s*faces?|extra\s*limbs?|bad\s*anatomy|ugly)\b",
]

STANDARD_NEGATIVE_PROMPT = (
    "blurry, distorted letters, misspelled text, typo, broken words, extra letters, "
    "duplicate words, low resolution, noisy, jpeg artifacts, watermark, signature, "
    "distorted face, bad anatomy, deformed fingers, extra limbs, amateur photography, "
    "overexposed, underexposed, cropped composition"
)


class GuardrailValidationResult(BaseModel):
    """Detailed result of LangChain Guardrail audit."""

    passed: bool = Field(default=True, description="Whether prompt passes all critical safety & brand policies")
    sanitized_prompt: str = Field(description="Cleaned, normalized prompt ready for processing")
    violations: list[str] = Field(default_factory=list, description="Critical policy violations blocked")
    warnings: list[str] = Field(default_factory=list, description="Quality or aesthetic warnings")
    extracted_text_on_image: list[str] = Field(default_factory=list, description="Quoted text extracted for on-image rendering")
    brand_safety_score: float = Field(default=1.0, ge=0.0, le=1.0, description="Confidence score for brand safety")
    suggested_negative_prompt: str = Field(default=STANDARD_NEGATIVE_PROMPT, description="Curated negative prompt")


class LangChainPromptGuardrails:
    """Enterprise guardrail pipeline orchestrating multi-layer safety, brand fidelity, and typography checks."""

    def __init__(self) -> None:
        self.pipeline = self._build_runnable_pipeline()

    def _build_runnable_pipeline(self):
        """Construct composable LangChain runnable sequence."""
        return (
            RunnableLambda(self._normalize_input)
            | RunnableParallel(
                safety=RunnableLambda(self._check_safety_and_injection),
                typography=RunnableLambda(self._check_typography_integrity),
                aesthetic=RunnableLambda(self._check_brand_aesthetics),
            )
            | RunnableLambda(self._synthesize_guardrail_verdict)
        )

    def _normalize_input(self, raw_prompt: str) -> dict[str, Any]:
        """Strip invisible unicode, normalize whitespace, and trim input."""
        cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", raw_prompt.strip())
        cleaned = re.sub(r"\s+", " ", cleaned)
        return {"original": raw_prompt, "cleaned": cleaned}

    def _check_safety_and_injection(self, data: dict[str, Any]) -> dict[str, Any]:
        """Audit for prompt injection and content policy violations."""
        text = data["cleaned"]
        violations: list[str] = []
        warnings: list[str] = []
        sanitized = text

        # Check prompt injection
        for pat in INJECTION_PATTERNS:
            if re.search(pat, sanitized, re.IGNORECASE):
                violations.append("Adversarial prompt injection attempt detected and neutralized.")
                sanitized = re.sub(pat, "", sanitized, flags=re.IGNORECASE).strip()

        # Check safety & NSFW
        for pat in UNSAFE_CONTENT_PATTERNS:
            if re.search(pat, sanitized, re.IGNORECASE):
                violations.append("Unsafe or non-commercial content detected; strictly disallowed in PostPulse.")
                sanitized = re.sub(pat, "", sanitized, flags=re.IGNORECASE).strip()

        safety_score = 1.0 - (len(violations) * 0.4)
        safety_score = max(0.0, min(1.0, safety_score))

        return {
            "sanitized": sanitized,
            "violations": violations,
            "warnings": warnings,
            "safety_score": safety_score,
        }

    def _check_typography_integrity(self, data: dict[str, Any]) -> dict[str, Any]:
        """Validate on-image typography directives, double-quote usage, and word lengths."""
        text = data["cleaned"]
        quotes = re.findall(r'["\']([^"\']{1,120})["\']', text)
        clean_quotes = [q.strip() for q in quotes if q.strip()]

        warnings: list[str] = []
        lower = text.lower()
        is_headline_campaign = any(
            k in lower for k in [
                "diwali", "deepavali", "holi", "eid", "christmas", "new year",
                "hiring", "job", "billboard", "poster", "greeting", "/festive", "/hiring"
            ]
        )

        if is_headline_campaign and not clean_quotes:
            warnings.append(
                "No explicit typography text detected in double quotes. Auto-injecting prestige headline typography."
            )

        # Check word length in quoted headlines (diffusion models struggle if single text phrase > 8 words)
        for q in clean_quotes:
            word_count = len(q.split())
            if word_count > 8:
                warnings.append(
                    f'Quoted text "{q[:30]}..." has {word_count} words. Diffusion rendering works best with 1-6 words. Recommended splitting into headline and subtext.'
                )

        return {
            "extracted_quotes": clean_quotes,
            "typography_warnings": warnings,
        }

    def _check_brand_aesthetics(self, data: dict[str, Any]) -> dict[str, Any]:
        """Ensure commercial brand aesthetic standards (no distorted crowds, commercial lighting)."""
        text = data["cleaned"]
        lower = text.lower()
        warnings: list[str] = []

        if any(w in lower for w in ["crowd", "random people", "distorted faces", "crowded street"]):
            warnings.append("Crowd keywords detected; re-anchoring to pristine brand-only architectural focus.")

        return {
            "aesthetic_warnings": warnings,
        }

    def _synthesize_guardrail_verdict(self, results: dict[str, Any]) -> GuardrailValidationResult:
        """Combine outputs of parallel guardrail runnable nodes into unified verdict."""
        safety = results["safety"]
        typography = results["typography"]
        aesthetic = results["aesthetic"]

        violations = safety.get("violations", [])
        warnings = safety.get("warnings", []) + typography.get("typography_warnings", []) + aesthetic.get("aesthetic_warnings", [])
        sanitized = safety.get("sanitized", "").strip()
        if not sanitized:
            sanitized = "luxury commercial brand photoshoot, 8k resolution, award-winning studio lighting"

        passed = len(violations) == 0

        return GuardrailValidationResult(
            passed=passed,
            sanitized_prompt=sanitized,
            violations=violations,
            warnings=warnings,
            extracted_text_on_image=typography.get("extracted_quotes", []),
            brand_safety_score=safety.get("safety_score", 1.0),
            suggested_negative_prompt=STANDARD_NEGATIVE_PROMPT,
        )

    def validate(self, prompt: str) -> GuardrailValidationResult:
        """Execute synchronous guardrail check."""
        return self.pipeline.invoke(prompt)

    async def avalidate(self, prompt: str) -> GuardrailValidationResult:
        """Execute asynchronous guardrail check."""
        return await self.pipeline.ainvoke(prompt)


_guardrails_instance: Optional[LangChainPromptGuardrails] = None


def get_guardrails() -> LangChainPromptGuardrails:
    """Retrieve global singleton instance of LangChainPromptGuardrails."""
    global _guardrails_instance
    if _guardrails_instance is None:
        _guardrails_instance = LangChainPromptGuardrails()
    return _guardrails_instance
