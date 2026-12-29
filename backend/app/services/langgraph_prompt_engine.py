"""LangGraph Fine-Tuned Multi-Agent Social Media Campaign & Creative Orchestrator.

Behaves as:
- Senior Social Media Strategist
- Creative Director & Art Director
- Marketing Copywriter
- AI Image Prompt Engineer
- Social Media Campaign Manager
"""

import json
import logging
import re
from typing import Any, Optional, TypedDict
from langgraph.graph import StateGraph, END
from app.schemas import HiringBrief
from app.services.brand_knowledge import BrandContext
from app.services.guardrails import get_guardrails, STANDARD_NEGATIVE_PROMPT

logger = logging.getLogger(__name__)


class PromptGraphState(TypedDict):
    """LangGraph State representation for full campaign synthesis and evaluation."""

    user_prompt: str
    allow_llm: bool
    variation: str
    requested_cta: str
    creative_plan_source: str
    typography_directive_text: str
    campaign_name: Optional[str]
    brand_name: Optional[str]
    product_service: Optional[str]
    objective: Optional[str]
    target_audience: Optional[str]
    industry: Optional[str]
    brand_tone: Optional[str]
    creative_style: Optional[str]
    brand_colors: list[str]
    brand_knowledge: BrandContext | None
    hiring: HiringBrief | None
    brand_visual_format: str | None
    channels: list[str]
    language: str
    category: str
    guardrail_result: dict[str, Any]
    extracted_headline: str
    extracted_subtext: str
    typography_style: str
    flux_visual_prompt: str
    negative_prompt: str
    social_caption: str
    hashtags: str

    # Comprehensive Campaign Intelligence
    creative_strategy: str
    visual_concept: str
    cta: str
    recommended_time: str
    platform_captions: dict[str, str]
    platform_hashtags: dict[str, str]
    content_variations: list[dict]

    critique_score: float
    critique_feedback: list[str]
    iteration: int


# ============================================================================
# LANGGRAPH NODE IMPLEMENTATIONS
# ============================================================================

def guardrails_node(state: PromptGraphState) -> dict[str, Any]:
    """Execute LangChain Guardrails for brand safety, injection defense, and safety checks."""
    guardrails = get_guardrails()
    result = guardrails.validate(state["user_prompt"])

    extracted = result.extracted_text_on_image
    headline = extracted[0] if extracted else ""
    subtext = extracted[1] if len(extracted) > 1 else ""

    return {
        "guardrail_result": result.model_dump(),
        "extracted_headline": headline,
        "extracted_subtext": subtext,
        "negative_prompt": result.suggested_negative_prompt,
    }


def intent_analysis_node(state: PromptGraphState) -> dict[str, Any]:
    """Analyze intent, classify creative vertical, determine strategy and typography aesthetics."""
    hiring = state.get("hiring")
    if hiring:
        return {
            "category": "Hiring",
            "extracted_headline": f"We’re hiring: {hiring.role}",
            "extracted_subtext": hiring.company,
            "typography_style": "bold modern sans-serif typography",
            "creative_strategy": "Introduce a confirmed company opening and its application link.",
            "cta": f"Apply: {hiring.application_url}",
        }
    visual_format = state.get("brand_visual_format")
    if visual_format:
        return {
            "category": {
                "catalog": "Catalog",
                "billboard": "Billboard",
                "billboard3d": "3D Billboard",
                "lifestyle": "Lifestyle",
            }[visual_format],
            "extracted_headline": state.get("extracted_headline", ""),
            "extracted_subtext": "",
            "typography_style": "",
            "creative_strategy": "Use the chosen visual format and the supplied brand brief.",
            "cta": state.get("cta") or "",
        }
    prompt = state["user_prompt"].lower()
    objective = (state.get("objective") or "").lower()
    creative_style = (state.get("creative_style") or "").lower()
    industry = (state.get("industry") or "").lower()
    product_service = (state.get("product_service") or "").lower()
    campaign_name = (state.get("campaign_name") or "").lower()
    full_text = f"{prompt} {objective} {creative_style} {industry} {product_service} {campaign_name}"

    # Classification
    if (
        any(k in full_text for k in ["hiring", "recruitment", "engineer", "designer", "architect", "talent", "career", "join our team", "we are hiring"])
        or ("bangalore" in full_text and any(k in full_text for k in ["lab", "tech", "ai", "office", "studio", "systems", "innovation"]))
    ):
        category = "Hiring"
        typo_style = "bold modern sans-serif typography"
    elif any(k in full_text for k in ["thanksgiving", "gratitude", "customer appreciation", "appreciation", "harvest"]):
        category = "Thanksgiving"
        typo_style = "warm elegant gold script typography"
    elif any(k in full_text for k in ["billboard", "3d billboard", "anamorphic", "times square", "curved screen", "ooh"]):
        category = "3D Billboard"
        typo_style = "illuminated 3D anamorphic typography"
    elif any(k in full_text for k in ["launch", "smart scheduling", "announce", "announcing", "product launch", "new feature"]):
        category = "Product Launch"
        typo_style = "sleek high-tech modern typography"
    elif any(k in full_text for k in ["brand awareness", "awareness", "introduce", "introducing", "ai-powered"]):
        category = "Brand Awareness"
        typo_style = "minimalist luxury serif branding typography"
    elif any(k in full_text for k in ["holi", "colors", "gulal"]):
        category = "Holi"
        typo_style = "dynamic artistic 3D typography"
    elif any(k in full_text for k in ["christmas", "xmas", "winter holiday", "holiday season"]):
        category = "Christmas"
        typo_style = "prestigious metallic festive script typography"
    elif any(k in full_text for k in ["new year", "nye"]):
        category = "New Year"
        typo_style = "bold luxury illuminated metallic 3D typography"
    elif any(k in full_text for k in ["eid", "ramadan", "mubarak"]):
        category = "Eid"
        typo_style = "prestigious royal gold calligraphy typography"
    elif any(k in full_text for k in ["diwali", "deepavali", "festival of light"]):
        category = "Diwali"
        typo_style = "3D metallic embossed gold typography"
    elif any(k in full_text for k in ["catalog", "ecommerce", "product showcase", "store collection"]):
        category = "Catalog & Showcase"
        typo_style = "minimalist luxury serif branding typography"
    else:
        category = "Commercial Brand"
        typo_style = "modern luxury commercial typography"

    # Headline Extraction or Generation
    headline = state.get("extracted_headline", "")
    subtext = state.get("extracted_subtext", "")

    if not headline:
        if category == "Hiring":
            headline = "WE ARE HIRING"
        elif category == "Thanksgiving":
            headline = "GRATEFUL FOR OUR JOURNEY TOGETHER"
            subtext = "Honoring Our Valued Community & Visionary Partners"
        elif category == "3D Billboard":
            headline = "THE FUTURE OF BRAND INTELLIGENCE"
            subtext = "Experience 3D Anamorphic Depth Worldwide"
        elif category == "Product Launch":
            headline = "MEET SMART AUTONOMOUS SCHEDULING"
            subtext = "AI-Driven Peak Engagement • Zero Guesswork"
        elif category == "Brand Awareness":
            headline = "THE AUTONOMOUS CREATIVE REVOLUTION"
            subtext = "Engineered for High-Velocity Global Brands"
        elif category == "Holi":
            headline = "HAPPY HOLI"
            subtext = "Festival of Colors • Innovation & Fresh Energy"
        elif category == "New Year":
            headline = "HAPPY NEW YEAR"
            subtext = "New Horizons & Breakthrough Milestones"
        elif category == "Christmas":
            headline = "MERRY CHRISTMAS"
            subtext = "Season's Warmest Greetings & Abundant Joy"
        elif category == "Eid":
            headline = "EID MUBARAK"
            subtext = "Peace, Harmony & Divine Blessings"
        elif category == "Diwali":
            headline = "SHUBH DEEPAVALI"
            subtext = "May Divine Radiance Bless Your Path with Prosperity"
        elif category == "Catalog & Showcase":
            headline = "CURATED STUDIO COLLECTION"
            subtext = "Mastery in Form, Function & Material Excellence"
        else:
            first_clause = state["user_prompt"].split(",")[0].split(".")[0].strip()
            headline = first_clause[:40].title() if len(first_clause) > 5 else "THE FUTURE OF INNOVATION"
            subtext = f"{state.get('brand_name') or 'Zorvyn AI'} • Commercial Intelligence"

    # Senior Strategist Output
    brand = state.get("brand_name") or "Zorvyn AI"
    target = state.get("target_audience") or "Global Tech Leaders & Innovators"
    tone = state.get("brand_tone") or "Bold & Visionary"
    user_cta = state.get("cta") or ""
    user_strategy = state.get("creative_strategy") or ""

    if category == "Hiring":
        strategy = f"Target high-intent senior engineering talent in Bangalore by emphasizing technical autonomy, architectural ownership, and venture-scale AI impact. Position {brand} as an engineering-first innovation sanctuary."
        recommended_time = "Tuesday at 8:30 AM (Peak executive & tech talent engagement window)"
        default_cta = "Apply directly via the careers link in bio or send your portfolio to careers@zorvyn.ai"
    elif category == "Thanksgiving":
        strategy = f"Build long-term enterprise brand affinity through authentic gratitude. Celebrate co-innovation milestones achieved with clients and partners while setting a humble, inspiring tone for the coming year."
        recommended_time = "Thursday at 9:00 AM (Optimal holiday morning reflection window)"
        default_cta = "Tag a teammate or partner you are grateful for in the comments below!"
    elif category == "3D Billboard":
        strategy = f"Maximise viral visual prestige by simulating an OOH Times Square installation. Leverage optical depth and metropolitan scale to demonstrate global market leadership."
        recommended_time = "Wednesday at 11:30 AM (Peak global creative & advertising sharing peak)"
        default_cta = "Experience the full 3D interactive showcase at zorvyn.ai/billboard"
    elif category == "Product Launch":
        strategy = f"Drive immediate product trial and feature adoption. Highlight the friction eliminated by autonomous scheduling and showcase measurable time saved for marketing teams."
        recommended_time = "Wednesday at 9:15 AM (Mid-week B2B decision-maker peak)"
        default_cta = "Try the new smart scheduling engine free today — link in bio!"
    elif category == "Brand Awareness":
        strategy = f"Establish category leadership in autonomous creative intelligence. Anchor the narrative on speed, visual excellence, and enterprise brand compliance."
        recommended_time = "Monday at 10:00 AM (Start-of-week inspiration window)"
        default_cta = "Discover how leading studios scale with Zorvyn — visit zorvyn.ai"
    elif category == "Catalog & Showcase":
        strategy = f"Highlight product craftsmanship, premium material textures, and industrial design details for {brand}. Drive direct e-commerce conversions with clean, high-contrast commercial studio art direction."
        recommended_time = "Thursday at 1:00 PM (Peak online shopping & lifestyle browsing hour)"
        default_cta = "Explore the full product collection and order today with complimentary shipping — link in bio."
    elif category in ["Diwali", "Holi", "Christmas", "New Year", "Eid"]:
        strategy = f"Engage community through culturally resonant, celebratory art direction that reinforces {brand}'s values of excellence, warmth, and shared prosperity."
        recommended_time = "Evening at 6:45 PM (Peak dwell time and social sharing hours)"
        if category == "Diwali":
            default_cta = f"Wishing you and your family abundant peace, light, and prosperity this Diwali from all of us at {brand}!"
        elif category == "Holi":
            default_cta = f"Wishing you a vibrant, joyful, and colorful Holi from the entire team at {brand}!"
        elif category == "Christmas":
            default_cta = f"Season's warmest greetings and joyful holidays from {brand} to you and your loved ones!"
        elif category == "New Year":
            default_cta = f"Here's to breakthrough milestones and shared success in 2026. Happy New Year from {brand}!"
        else:
            default_cta = f"Eid Mubarak to you and your family. May this season bring harmony and prosperity from {brand}."
    else:
        strategy = f"Position {brand} as an innovative market leader with pristine commercial visual storytelling, focused on high-conversion social engagement."
        recommended_time = "Tuesday at 9:30 AM (Peak professional engagement window)"
        default_cta = f"Discover our latest innovations and connect with {brand} — link in bio!"

    festive_keywords = ["celebration", "celebrations", "diwali", "festival", "holiday", "harvest", "eid", "christmas", "new year", "loved ones", "prosperity", "gratitude"]
    user_cta_is_festive = any(k in (user_cta or "").lower() for k in festive_keywords)
    category_is_festive = category in ["Diwali", "Holi", "Christmas", "New Year", "Eid", "Thanksgiving"]

    if user_cta and user_cta_is_festive and not category_is_festive:
        logger.info(f"Detected festive CTA leak '{user_cta}' in non-festive category '{category}'. Resetting to category default.")
        final_cta = default_cta
    elif user_cta and not user_cta_is_festive and category_is_festive:
        logger.info(f"Detected corporate CTA in festive category '{category}'. Resetting to festive greeting.")
        final_cta = default_cta
    else:
        final_cta = user_cta if user_cta else default_cta

    if state.get("brand_knowledge"):
        final_cta = user_cta or "Learn more."
        headline = state.get("extracted_headline", "")
        subtext = state.get("extracted_subtext", "")

    final_strategy = user_strategy if user_strategy else strategy

    return {
        "category": category,
        "typography_style": typo_style,
        "extracted_headline": headline,
        "extracted_subtext": subtext,
        "creative_strategy": final_strategy,
        "recommended_time": recommended_time,
        "cta": final_cta,
    }


def typography_designer_node(state: PromptGraphState) -> dict[str, Any]:
    """Engineer text-on-image directives optimized for advertising visual composition."""
    headline = state.get("extracted_headline", "")
    subtext = state.get("extracted_subtext", "")
    style = state.get("typography_style", "bold 3D metallic typography")

    if headline and subtext:
        directive = (
            f'featuring prominent {style} headline text "{headline}" clearly centered in the upper third '
            f'with elegant secondary subtext "{subtext}", crisp razor-sharp lettering contours, '
            f'generous high-contrast negative space'
        )
    elif headline:
        directive = f'featuring prominent {style} headline text "{headline}" clearly centered in the composition'
    else:
        directive = "clean negative space engineered for luxury corporate brand typography"

    return {"typography_directive_text": directive}


def flux_prompt_synthesizer_node(state: PromptGraphState) -> dict[str, Any]:
    """Preserve the brief even when the remote planner is unavailable."""
    from app.services.creative_intelligence import combine_brief
    raw = state["user_prompt"].strip()
    hints = {
        "/festive": "Create a culturally appropriate festive design for the specified occasion.",
        "/festival": "Create a culturally appropriate festive design for the specified occasion.",
        "/3dbillboard": "Use perspective-correct anamorphic depth and believable display geometry.",
        "/metaad": "Use clear visual hierarchy suited to a social advertising placement.",
        "/premiumshowcase": "Emphasize the specified product with deliberate premium art direction.",
        "/lifestyle": "Show the specified subject naturally in its requested setting.",
        "/catalog": "Prioritize accurate product appearance and clear catalog presentation.",
    }
    command = re.match(r"^(/[^\s:]+)", raw)
    direction = hints.get(command.group(1).lower(), "") if command else ""
    if state.get("creative_style"):
        direction += " Requested style: " + state["creative_style"]
    # Local planning still uses account-specific context if the remote model is unavailable.
    brand = state.get("brand_name") or ""
    if brand and brand.casefold() != "your brand":
        direction += " Brand context (not mandatory on-image text): " + brand[:100] + "."
    if state.get("industry"):
        direction += " Industry: " + state["industry"][:100] + "."
    if state.get("brand_colors"):
        direction += " Approved palette: " + ", ".join(state["brand_colors"][:3]) + "."
    knowledge = state.get("brand_knowledge") or {}
    if knowledge.get("visual"):
        direction += " Brand direction: " + knowledge["visual"]
    if state.get("variation"):
        direction += " " + state["variation"]
    return {
        "flux_visual_prompt": combine_brief(raw, direction) if direction.strip() else raw,
        "visual_concept": direction.strip() or raw,
    }


async def dynamic_creative_node(state: PromptGraphState) -> dict[str, Any]:
    from app.core.config import get_settings
    from app.services.creative_intelligence import create_creative_plan, combine_brief
    if not state.get("allow_llm") or state.get("hiring") or not state.get("guardrail_result", {}).get("passed", False):
        return {}
    cfg = get_settings()
    if not cfg.CREATIVE_PLANNER_ENABLED or cfg.LLM_PROVIDER not in ("openrouter", "auto"):
        return {}
    plan = await create_creative_plan({**state, "category": state.get("brand_visual_format"), "cta": state.get("requested_cta")}, api_key=cfg.OPENROUTER_API_KEY, model=cfg.CREATIVE_PLANNER_MODEL)
    if plan is None or not get_guardrails().validate(plan.visual_direction).passed:
        return {}
    result = {
        "creative_plan_source": "openrouter",
        "flux_visual_prompt": combine_brief(state["user_prompt"], " ".join(filter(None, [plan.visual_direction, state.get("variation")]))),
        "visual_concept": plan.concept,
        "creative_strategy": plan.strategy,
        "recommended_time": "",
        "content_variations": [],
    }
    # Retain approved-fact copy and structured brand format metadata.
    if not state.get("brand_knowledge") and not state.get("brand_visual_format"):
        first = next(iter(plan.platform_captions))
        result.update(category=plan.category, social_caption=plan.platform_captions[first],
            hashtags=plan.platform_hashtags[first], platform_captions=plan.platform_captions,
            platform_hashtags=plan.platform_hashtags, cta=plan.cta)
    return result


def social_copywriter_node(state: PromptGraphState) -> dict[str, Any]:
    """Generate platform-native captions, curated hashtags, and 3 diverse content variations."""
    knowledge = state.get("brand_knowledge")
    hiring = state.get("hiring")
    if hiring:
        headings = {
            "opening": f"{hiring.company} is hiring a {hiring.role}.",
            "candidate-tips": f"Applying for the {hiring.role} opening at {hiring.company}? Start with the role details below.",
            "team-spotlight": f"Interested in joining the {hiring.department} team at {hiring.company}? We’re hiring a {hiring.role}.",
        }
        cta = state["cta"]
        caption = f"{headings[hiring.angle]}\n\nDepartment: {hiring.department}\nLocation or work mode: {hiring.location}\n\n{cta}"
        brand_tag = re.sub(r"[^\w]", "", hiring.company)
        tags = " ".join(dict.fromkeys(["#Hiring", *([f"#{brand_tag}"] if brand_tag else []), *(knowledge["tags"] if knowledge else [])]))
        return {
            "social_caption": caption,
            "hashtags": tags,
            "platform_captions": dict.fromkeys(state["channels"], caption),
            "platform_hashtags": dict.fromkeys(state["channels"], tags),
            "content_variations": [{"angle": "Hiring", "headline": hiring.role, "caption": caption, "cta": ""}],
        }
    if knowledge and (knowledge["facts"] or knowledge["tone"] or knowledge["tags"]):
        brand = state.get("brand_name") or ""
        subject = state.get("product_service") or brand
        cta = state.get("requested_cta") or "Learn more."
        tone = knowledge["tone"].casefold()
        heading = f"A quick update from {brand}" if brand and "friendly" in tone else subject
        facts = knowledge["facts"]
        channels = state["channels"]
        captions = {
            channel: "\n\n".join(filter(None, [
                "" if "concise" in tone else heading,
                " ".join(facts[:1] if channel == "twitter" else facts),
                cta,
            ]))
            for channel in channels
        }
        brand_tag = re.sub(r"[^\w]", "", brand)
        tags = " ".join(knowledge["tags"] or ([f"#{brand_tag}"] if brand_tag else []))
        caption = captions[channels[0]]
        return {
            "social_caption": caption,
            "hashtags": tags,
            "platform_captions": captions,
            "platform_hashtags": dict.fromkeys(channels, tags),
            "content_variations": [{"angle": "Brand update", "headline": heading, "caption": caption, "cta": ""}],
        }
    if state.get("brand_visual_format"):
        brand = state.get("brand_name") or ""
        subject = state.get("product_service")
        caption = f"From {brand}: {subject}" if brand and subject else subject or brand
        return {
            "social_caption": caption,
            "hashtags": "",
            "platform_captions": dict.fromkeys(state["channels"], caption),
            "platform_hashtags": {},
            "content_variations": [],
        }
    # Local fallback is a faithful draft, not a fabricated campaign.
    brief = re.sub(r"^/[^\s:]+\s*:?\s*", "", state["user_prompt"].strip())
    return {
        "social_caption": brief,
        "hashtags": "",
        "platform_captions": dict.fromkeys(state["channels"], brief),
        "platform_hashtags": dict.fromkeys(state["channels"], ""),
        "content_variations": [],
        "recommended_time": "",
        "cta": state.get("requested_cta", ""),
        "extracted_headline": (state.get("guardrail_result", {}).get("extracted_text_on_image") or [""])[0],
    }


def quality_evaluator_node(state: PromptGraphState) -> dict[str, Any]:
    """Check brief retention rather than rewarding stock camera terminology."""
    prompt = state.get("flux_visual_prompt", "")
    retained = state["user_prompt"].strip() in prompt
    valid = retained and bool(prompt.strip()) and len(prompt) <= 2000
    return {"critique_score": 1.0 if valid else 0.5,
            "critique_feedback": [] if valid else ["Check brief retention and length."],
            "iteration": state.get("iteration", 0) + 1}


# ============================================================================
# LANGGRAPH BUILDER
# ============================================================================

def build_prompt_workflow_graph() -> Any:
    """Compile state graph orchestrating prompt generation, guardrails, and campaign synthesis."""
    workflow = StateGraph(PromptGraphState)

    workflow.add_node("guardrails", guardrails_node)
    workflow.add_node("intent_analysis", intent_analysis_node)
    workflow.add_node("typography_designer", typography_designer_node)
    workflow.add_node("flux_prompt_synthesizer", flux_prompt_synthesizer_node)
    workflow.add_node("social_copywriter", social_copywriter_node)
    workflow.add_node("quality_evaluator", quality_evaluator_node)
    workflow.add_node("dynamic_creative", dynamic_creative_node)

    workflow.set_entry_point("guardrails")
    workflow.add_edge("guardrails", "intent_analysis")
    workflow.add_edge("intent_analysis", "typography_designer")
    workflow.add_edge("typography_designer", "flux_prompt_synthesizer")
    workflow.add_edge("flux_prompt_synthesizer", "social_copywriter")
    workflow.add_edge("social_copywriter", "dynamic_creative")
    workflow.add_edge("dynamic_creative", "quality_evaluator")
    workflow.add_edge("quality_evaluator", END)

    return workflow.compile()


_compiled_graph = None


def get_prompt_graph():
    """Retrieve singleton compiled LangGraph prompt workflow."""
    global _compiled_graph
    if _compiled_graph is None:
        _compiled_graph = build_prompt_workflow_graph()
    return _compiled_graph


async def run_langgraph_prompt_pipeline(
    prompt: str,
    campaign_name: Optional[str] = None,
    brand_name: Optional[str] = None,
    product_service: Optional[str] = None,
    objective: Optional[str] = None,
    target_audience: Optional[str] = None,
    industry: Optional[str] = None,
    brand_tone: Optional[str] = None,
    creative_style: Optional[str] = None,
    brand_colors: Optional[list[str]] = None,
    channels: Optional[list[str]] = None,
    language: str = "en",
    cta: Optional[str] = None,
    creative_strategy: Optional[str] = None,
    brand_knowledge: BrandContext | None = None,
    hiring: HiringBrief | None = None,
    brand_visual_format: str | None = None,
    allow_llm: bool = False,
    variation: str = "",
) -> dict[str, Any]:
    """Execute end-to-end LangGraph multi-agent social media campaign synthesis."""
    graph = get_prompt_graph()
    initial_state: PromptGraphState = {
        "user_prompt": prompt,
        "allow_llm": allow_llm,
        "variation": variation,
        "requested_cta": cta or "",
        "creative_plan_source": "local",
        "typography_directive_text": "",
        "campaign_name": campaign_name,
        "brand_name": brand_name,
        "product_service": product_service,
        "objective": objective,
        "target_audience": target_audience,
        "industry": industry,
        "brand_tone": (brand_knowledge["tone"] if brand_knowledge else "") or brand_tone,
        "creative_style": creative_style,
        "brand_colors": brand_colors or [],
        "brand_knowledge": brand_knowledge,
        "hiring": hiring,
        "brand_visual_format": brand_visual_format,
        "channels": channels or ["instagram", "linkedin", "facebook", "twitter"],
        "language": language,
        "category": "",
        "guardrail_result": {},
        "extracted_headline": "",
        "extracted_subtext": "",
        "typography_style": "",
        "flux_visual_prompt": "",
        "negative_prompt": STANDARD_NEGATIVE_PROMPT,
        "social_caption": "",
        "hashtags": "",
        "creative_strategy": creative_strategy or "",
        "visual_concept": "",
        "cta": cta or "",
        "recommended_time": "",
        "platform_captions": {},
        "platform_hashtags": {},
        "content_variations": [],
        "critique_score": 1.0,
        "critique_feedback": [],
        "iteration": 0,
    }

    result = await graph.ainvoke(initial_state)
    return result
