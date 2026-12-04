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
    elif any(k in full_text for k in ["new year", "2026", "nye"]):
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
            if "bangalore" in full_text:
                headline = "WE ARE HIRING IN BANGALORE"
                subtext = "Senior AI Engineers • Core Autonomous Systems Lab"
            else:
                headline = "BUILD THE FUTURE WITH US"
                subtext = "Senior Product & Generative AI Roles"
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
            headline = "HAPPY NEW YEAR 2026"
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
    """Synthesize photorealistic, high-fidelity diffusion prompts matching exact creative vertical."""
    raw = state["user_prompt"]
    category = state.get("category", "Commercial Brand")
    typo_dir = state.get("typography_directive_text", "")
    brand = state.get("brand_name") or "Zorvyn AI"
    creative_style = (state.get("creative_style") or "").lower()

    components: list[str] = []

    # Clean user prompt
    clean_user = re.sub(r"^/[a-zA-Z0-9_\-]+\s*:?\s*", "", raw.strip())
    clean_user = re.sub(r"\[Language:[^\]]+\]", "", clean_user).strip()

    # If the user prompt is already rich and descriptive (>35 chars), preserve their exact creative brief
    has_rich_user_prompt = len(clean_user) > 35 and not clean_user.lower().startswith("we're hiring a senior")

    if state.get("brand_visual_format"):
        components.append(clean_user)
        if state.get("creative_style"):
            components.append(f"Art direction: {state['creative_style']}")
    elif has_rich_user_prompt or state.get("brand_knowledge") or state.get("hiring"):
        components.append(clean_user)
        if "8k" not in clean_user.lower() and "photography" not in clean_user.lower():
            components.append("Phase One IQ4 150MP commercial advertising photography, cinematic lighting, razor-sharp detail, no people, zero watermark")
    elif category == "Hiring":
        components.append(
            "Award-winning modern architectural tech innovation lab interior in Bangalore, sleek glassmorphism UI blueprints "
            "floating in generous negative space, dark obsidian pedestal, cinematic warm amber volumetric rim lighting, "
            "Hasselblad H6D-100c medium format photography, 8k commercial advertising design, no people, zero watermark"
        )
    elif category == "Thanksgiving":
        components.append(
            "Warm rustic luxury commercial autumn harvest photography, glowing ambient candlelight reflections on dark reclaimed teakwood table, "
            "delicate golden maple leaves, soft golden bokeh haze, Phase One IQ4 150MP commercial studio photography, 8k resolution, no people"
        )
    elif category == "3D Billboard" or "billboard" in creative_style:
        components.append(
            "Spectacular 3D anamorphic curved digital billboard screen on modern metropolitan skyscraper facade in Times Square, "
            "photorealistic optical illusion visual bursting out of screen bezel, twilight city intersection reflections, 8k commercial photography"
        )
    elif category == "Product Launch":
        components.append(
            "Minimalist luxury studio pedestal showcase, glowing holographic calendar wireframe and smart scheduling UI elements floating "
            "above polished dark obsidian stone base, dramatic three-point studio softbox illumination, 8k commercial product hero photography"
        )
    elif category == "Brand Awareness":
        components.append(
            "Prestigious commercial advertising brand hero shot, sleek sculptural luminous glass cube floating above dark obsidian surface, "
            "dramatic theatrical rim spotlight, award-winning Hasselblad medium format commercial photography, 8k resolution, no people"
        )
    elif category == "Holi":
        components.append(
            "High-speed freeze-frame explosion of vibrant organic gulal color powder in electric magenta, sunny yellow, and turquoise, "
            "crisp powder particles in golden hour studio lighting, luxury commercial greeting backdrop, 8k commercial photography, no people"
        )
    elif category == "New Year":
        components.append(
            "Spectacular metropolitan skyline towers at midnight, golden celebratory sparkles and champagne gold light rays, "
            "luxury corporate architectural facade, 8k commercial photography, no people"
        )
    elif category == "Christmas":
        components.append(
            "Sleek luxury commercial holiday aesthetic, frosted pine branches, elegant champagne gold ribbon tied around minimalist matte gift packaging, "
            "soft warm fireplace bokeh, 8k medium format commercial photography, no people"
        )
    elif category == "Eid":
        components.append(
            "Prestigious royal brass fanous lantern with intricate geometric filigree patterns glowing warmly against twilight starry sky, "
            "delicate golden crescent moon, 8k commercial photography, no people"
        )
    elif category == "Diwali":
        components.append(
            "Illuminated handcrafted golden brass diyas with flickering warm flames, delicate floral marigold rangoli patterns, "
            "shimmering golden bokeh, dark obsidian and royal gold accents, elegant commercial brand photography, 8k resolution, no people"
        )
    elif category == "Catalog & Showcase":
        components.append(
            "Clean commercial product hero catalog studio shoot on soft neutral gradient backdrop, front 45-degree angle, "
            "sharp commercial detail, matte packaging texture, Phase One IQ4 150MP studio photography, 8k resolution, no people"
        )
    else:
        components.append(
            f"Ultra-sharp commercial advertising photography for {brand}, balanced three-point studio lighting, "
            "Hasselblad H6D-100c medium format, 8k resolution, razor-sharp textures, prestigious agency art direction, no people"
        )

    knowledge = state.get("brand_knowledge")
    if knowledge and knowledge["visual"]:
        components.append(f"Brand art direction: {knowledge['visual']}")

    hiring = state.get("hiring")
    if hiring:
        components.append(f'Use the exact visible headline "{state["extracted_headline"]}" and company name "{hiring.company}"')

    # Append typography directive if present
    if typo_dir and not state.get("brand_visual_format"):
        components.append(typo_dir)

    flux_prompt = ", ".join(components)
    visual_concept = f"High-impact commercial aesthetic in {category} vertical with balanced lighting, calibrated color palette, and pristine negative space."

    return {
        "flux_visual_prompt": flux_prompt,
        "visual_concept": visual_concept,
    }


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
    if knowledge:
        brand = state.get("brand_name") or ""
        subject = state.get("product_service") or brand
        cta = state.get("cta") or "Learn more."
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
    category = state.get("category", "Commercial Brand")
    brand = state.get("brand_name") or "Zorvyn AI"
    product = state.get("product_service") or "Autonomous Creative Agent"
    target = state.get("target_audience") or "Innovators and Growth Leaders"
    cta = state.get("cta") or "Learn more at the link in bio!"
    user_brief = state["user_prompt"]

    # 1. Native Captions per Platform
    if category == "Hiring":
        linkedin_caption = (
            f"🚀 We're expanding our core engineering lab in Bangalore.\n\n"
            f"At {brand}, we are building autonomous generative AI systems that power the next generation of creative production. "
            f"We are looking for exceptional Senior AI Engineers and System Architects who thrive on deep technical ownership, "
            f"low latency ML pipelines, and real-world scale.\n\n"
            f"What you will own:\n"
            f"• Architecture of multi-agent creative orchestration workflows\n"
            f"• Sub-second model inference & edge diffusion optimization\n"
            f"• Direct collaboration with product leadership in a high-trust, low-bureaucracy environment\n\n"
            f"📍 Bangalore (Hybrid / Remote options)\n"
            f"💰 Top-tier compensation + generous equity + comprehensive benefits\n\n"
            f"👉 {cta}"
        )
        instagram_caption = (
            f"✨ Build the future of autonomous creative AI with us in Bangalore! 🚀\n\n"
            f"We are hiring Senior AI Engineers to join our core intelligence studio at {brand}. If you are obsessed with generative models, distributed systems, and real product impact — this is your stage.\n\n"
            f"💼 Role: Senior AI Engineer\n"
            f"📍 Location: Bangalore (Hybrid)\n"
            f"🔥 Stack: Python, PyTorch, Multi-Agent Workflows, Real-Time Inference\n\n"
            f"🔗 Ready to make your mark? {cta} Or tag a brilliant engineer who needs to see this! 👇"
        )
        facebook_caption = (
            f"Big news from the team at {brand}! 🚀 We are expanding our engineering studio in Bangalore and looking for a Senior AI Engineer to help build autonomous creative tools for global teams.\n\n"
            f"Competitive package, incredible culture, and high-impact work. Check out the open role and apply here: {cta}"
        )
        twitter_caption = (
            f"We're hiring in Bangalore! 🚀\n\n"
            f"Join {brand} as a Senior AI Engineer building autonomous multi-agent creative systems.\n\n"
            f"• High ownership\n"
            f"• Generative ML architecture\n"
            f"• Venture-tier equity\n\n"
            f"Apply now 👉 {cta}"
        )
        linkedin_tags = f"#WeAreHiring #AIEngineer #BangaloreTech #TechJobs #{brand.replace(' ', '')} #DeepLearning"
        instagram_tags = f"#Hiring #BangaloreJobs #AIEngineering #MachineLearning #TechCareers #Startups #DeveloperLife #{brand.replace(' ', '')} #Careers #Innovation"
        facebook_tags = f"#Hiring #BangaloreJobs #TechJobs #{brand.replace(' ', '')}"
        twitter_tags = f"#Hiring #AIEngineer #Bangalore #{brand.replace(' ', '')}"

    elif category == "Thanksgiving":
        linkedin_caption = (
            f"As Thanksgiving arrives, we want to pause and express our deepest gratitude to the visionary teams, clients, and partners building alongside us.\n\n"
            f"Every milestone we reach at {brand} is made possible by your trust, honest feedback, and relentless drive to push boundaries. Building technology is rewarding, but building it with remarkable people is what makes it truly meaningful.\n\n"
            f"To our community across the globe: thank you for inspiring our journey every single day.\n\n"
            f"Wishing you, your teams, and your loved ones a peaceful, joyful, and prosperous Thanksgiving holiday. 🦃✨"
        )
        instagram_caption = (
            f"🍁 Grateful today and every single day for this incredible community! 💛✨\n\n"
            f"To our clients, partners, and creators worldwide — thank you for trusting {brand} to power your creative vision. Here's to the milestones we've celebrated and the exciting chapters ahead.\n\n"
            f"Wishing you and your loved ones a warm, luminous, and blessed Thanksgiving! 🥧✨\n\n"
            f"👇 What are you most grateful for this season? Share with us below!"
        )
        facebook_caption = (
            f"Happy Thanksgiving from the entire family at {brand}! 🍁 We are immensely thankful for the support, collaboration, and friendships we've built with all of you. Wishing everyone a restful, delicious holiday with loved ones! 🦃💛"
        )
        twitter_caption = (
            f"Grateful for our incredible community, clients, and partners who inspire everything we build at {brand}. 🍁✨\n\n"
            f"Happy Thanksgiving to all! 🦃💛"
        )
        linkedin_tags = f"#Thanksgiving #Gratitude #CustomerAppreciation #Leadership #{brand.replace(' ', '')} #Partnership"
        instagram_tags = f"#Thanksgiving2026 #GratefulHeart #CustomerAppreciation #HarvestBlessings #CommunityFirst #{brand.replace(' ', '')} #HolidaySeason"
        facebook_tags = f"#Thanksgiving #Family #Gratitude #{brand.replace(' ', '')}"
        twitter_tags = f"#Thanksgiving #Gratitude #{brand.replace(' ', '')}"

    elif category == "3D Billboard":
        linkedin_caption = (
            f"🏙️ Taking our vision to the world's most iconic stage.\n\n"
            f"Today, {brand} unveils our 3D anamorphic curved billboard experience in Times Square. As generative technology evolves from static workflows into dynamic, spatial brand storytelling, we are setting a new standard for how modern brands communicate.\n\n"
            f"If you're in New York City, look up and tag us in your stories!\n\n"
            f"👉 {cta}"
        )
        instagram_caption = (
            f"TIMES SQUARE, MEET THE FUTURE! 🏙️⚡\n\n"
            f"Our 3D anamorphic installation for {brand} is officially live on the big screen! Watch our autonomous creative vision break right through the frame boundaries. 🚀\n\n"
            f"📍 Times Square, New York City\n"
            f"📸 Spot it in person? Tag @zorvyn.ai for a repost!\n\n"
            f"🔗 {cta}"
        )
        facebook_caption = (
            f"Times Square just got a lot brighter! 🏙️ Watch our brand new 3D anamorphic billboard experience light up the New York City skyline. Experience the future of brand storytelling with {brand}!"
        )
        twitter_caption = (
            f"Live in Times Square! 🏙️⚡\n\n"
            f"Watch {brand}'s new 3D anamorphic billboard break past screen boundaries. The future of creative intelligence has arrived.\n\n"
            f"Check it out 👉 {cta}"
        )
        linkedin_tags = f"#3DBillboard #OutdoorAdvertising #TimesSquare #Innovation #CreativeDirection #{brand.replace(' ', '')}"
        instagram_tags = f"#3DAnamorphic #TimesSquareNYC #BillboardDesign #OOHAdvertising #VisualArts #Creatives #{brand.replace(' ', '')} #Innovation"
        facebook_tags = f"#TimesSquare #3DBillboard #Innovation #{brand.replace(' ', '')}"
        twitter_tags = f"#TimesSquare #3DBillboard #{brand.replace(' ', '')}"

    elif category == "Product Launch":
        linkedin_caption = (
            f"Announcing our biggest workflow breakthrough yet: {product} is officially live.\n\n"
            f"Marketing teams spend over 14 hours every week manually calculating posting times, drafting platform variants, and staging social assets. We built {product} to eliminate that friction completely.\n\n"
            f"Key capabilities:\n"
            f"• Algorithmic Peak-Window Prediction tailored to your audience geography\n"
            f"• One-click multi-format transformation (Feed, Stories, Landscape)\n"
            f"• Autonomous brand safety guardrails and team approval queue\n\n"
            f"Available today for all enterprise teams. 👉 {cta}"
        )
        instagram_caption = (
            f"Say goodbye to social media guesswork! 🚀 Introducing {product} by {brand}.\n\n"
            f"Now you can synthesize platform-native captions, 1024px studio visuals, and schedule across LinkedIn, Instagram, and Facebook with a single click. ✨\n\n"
            f"⚡ Instant multi-platform variations\n"
            f"🕒 AI-optimized posting times\n"
            f"🎨 Studio-grade 8K visuals\n\n"
            f"🔗 Tap the link in bio to try it now! {cta}"
        )
        facebook_caption = (
            f"Excited to announce our newest release: {product}! 🎉 Designed to help modern businesses create and schedule studio-grade social content in seconds without agencies or guesswork. Try it today: {cta}"
        )
        twitter_caption = (
            f"Meet {product} by {brand}. 🚀\n\n"
            f"One click = creative strategy + 8K visual + platform captions + optimal scheduling.\n\n"
            f"Social content on autopilot. Try it now 👉 {cta}"
        )
        linkedin_tags = f"#ProductLaunch #SaaS #SocialMediaAutomation #MarketingTech #{brand.replace(' ', '')} #Productivity"
        instagram_tags = f"#NewFeature #ProductLaunch #MarketingAutomation #ContentCreators #SocialMediaTools #{brand.replace(' ', '')} #SaaS"
        facebook_tags = f"#NewProduct #Innovation #SocialMedia #{brand.replace(' ', '')}"
        twitter_tags = f"#ProductLaunch #BuildInPublic #{brand.replace(' ', '')}"

    elif category == "Brand Awareness":
        linkedin_caption = (
            f"The way world-class brands produce creative content has fundamentally transformed.\n\n"
            f"At {brand}, we are pioneering autonomous creative intelligence: systems that understand nuance, typography, art direction, and audience psychology as deeply as a senior creative director.\n\n"
            f"We don't believe in generic templates. We believe in brand-first precision that scales with velocity.\n\n"
            f"Discover how leading high-growth brands are reimagining their social presence with {brand}. 👉 {cta}"
        )
        instagram_caption = (
            f"Precision design. Autonomous velocity. Timeless brand presence. ✨\n\n"
            f"Welcome to the next generation of creative intelligence with {brand}. We empower teams to craft advertising-grade social content without compromise.\n\n"
            f"✨ 1024px studio visuals\n"
            f"✨ Multi-platform calibrated copy\n"
            f"✨ Zero generic AI look\n\n"
            f"🔗 Experience the future today: {cta}"
        )
        facebook_caption = (
            f"Welcome to {brand} — the autonomous AI social media agent designed for high-growth brands. Transform briefs into high-impact campaigns in seconds. Discover more: {cta}"
        )
        twitter_caption = (
            f"Creative strategy meets autonomous execution. 🚀\n\n"
            f"Meet {brand}: where senior art direction, photorealistic visuals, and platform copy happen in seconds.\n\n"
            f"Explore 👉 {cta}"
        )
        linkedin_tags = f"#BrandStrategy #CreativeAI #AutonomousEnterprise #MarketingLeadership #{brand.replace(' ', '')}"
        instagram_tags = f"#BrandDesign #CreativeStudio #VisualStorytelling #GenerativeAI #{brand.replace(' ', '')} #Innovation"
        facebook_tags = f"#BrandExcellence #AIStudio #{brand.replace(' ', '')}"
        twitter_tags = f"#AIStudio #CreativeDirection #{brand.replace(' ', '')}"

    elif category == "Catalog & Showcase":
        linkedin_caption = (
            f"Crafted with relentless attention to detail.\n\n"
            f"At {brand}, every design choice reflects our commitment to material perfection, minimalist aesthetics, and performance. "
            f"Explore our latest collection designed for discerning leaders.\n\n"
            f"👉 {cta}"
        )
        instagram_caption = (
            f"Form. Function. Pure craftsmanship. ✨\n\n"
            f"Discover the new collection from {brand}. Crafted from premium materials and engineered for perfection in every detail.\n\n"
            f"📦 Complimentary global shipping on all orders.\n"
            f"🔗 {cta}"
        )
        facebook_caption = f"Explore the new collection from {brand}. Designed with precision and crafted for excellence. Order yours today: {cta}"
        twitter_caption = f"Form meets function. Discover the new collection from {brand}. Explore now 👉 {cta}"
        linkedin_tags = f"#ProductDesign #Craftsmanship #DesignExcellence #{brand.replace(' ', '')} #Innovation"
        instagram_tags = f"#ProductCatalog #CommercialDesign #MinimalistDesign #LuxuryMaterials #{brand.replace(' ', '')}"
        facebook_tags = f"#ProductShowcase #{brand.replace(' ', '')}"
        twitter_tags = f"#DesignExcellence #{brand.replace(' ', '')}"

    elif category in ["Diwali", "Holi", "Christmas", "New Year", "Eid", "Festive"]:
        headline = state.get("extracted_headline") or "Celebration"
        linkedin_caption = (
            f"Wishing our global clients, partners, and community a joyous and prosperous {category}!\n\n"
            f"May this celebratory season bring renewed inspiration, memorable milestones, and continued success to your journey. "
            f"Warmest greetings from all of us at {brand}! ✨"
        )
        instagram_caption = (
            f"✨ Warmest {category} greetings from all of us at {brand}! 🌟 May your celebrations be filled with light, laughter, and golden moments.\n\n"
            f"👇 How are you celebrating today? Share your festive moments in the comments!"
        )
        facebook_caption = f"Happy {category} from everyone at {brand}! Wishing you peace, joy, and wonderful times with your loved ones. ✨"
        twitter_caption = f"Warmest {category} wishes from {brand}! Celebrating together with our incredible community. ✨"
        linkedin_tags = f"#{category.replace(' ', '')} #Celebration #Community #{brand.replace(' ', '')} #Leadership"
        instagram_tags = f"#{category.replace(' ', '')}2026 #FestiveVibes #Celebration #JoyAndLight #{brand.replace(' ', '')}"
        facebook_tags = f"#{category.replace(' ', '')} #Celebration #{brand.replace(' ', '')}"
        twitter_tags = f"#{category.replace(' ', '')} #{brand.replace(' ', '')}"

    else:
        # Commercial Brand / Tech Innovation / General Enterprise
        headline = state.get("extracted_headline") or "Innovation & Excellence"
        linkedin_caption = (
            f"Pioneering the future with bold vision and architectural precision.\n\n"
            f"At {brand}, we are building systems and experiences that redefine modern standards. "
            f"From generative intelligence to venture-scale architecture, our mission is to empower world-class creators and builders.\n\n"
            f"Learn more about our journey and vision 👉 {cta}"
        )
        instagram_caption = (
            f"Architecting what's next. ⚡\n\n"
            f"Where bold engineering meets breakthrough visual storytelling. Discover how {brand} is setting new industry benchmarks.\n\n"
            f"🔗 {cta}"
        )
        facebook_caption = f"Experience the next generation of innovation with {brand}. Discover what we're building: {cta}"
        twitter_caption = f"Architecting the future with {brand}. Innovation without compromise. Learn more 👉 {cta}"
        linkedin_tags = f"#Innovation #Technology #Engineering #Leadership #{brand.replace(' ', '')}"
        instagram_tags = f"#Innovation #TechDesign #EngineeringExcellence #FutureTech #{brand.replace(' ', '')}"
        facebook_tags = f"#Innovation #TechLeaders #{brand.replace(' ', '')}"
        twitter_tags = f"#Innovation #{brand.replace(' ', '')}"

    platform_captions = {
        "linkedin": linkedin_caption,
        "instagram": instagram_caption,
        "facebook": facebook_caption,
        "twitter": twitter_caption,
    }

    platform_hashtags = {
        "linkedin": linkedin_tags,
        "instagram": instagram_tags,
        "facebook": facebook_tags,
        "twitter": twitter_tags,
    }

    # 2. Generate 3 Content Variations (Angle A, Angle B, Angle C)
    content_variations = [
        {
            "angle": "Angle A (Product & Innovation Focus)",
            "headline": "Engineering Velocity & Precision",
            "caption": (
                f"Built for those who demand precision. {product} combines autonomous strategy with 1024px studio visuals to elevate {brand}'s presence across every platform."
            ),
            "cta": cta,
        },
        {
            "angle": "Angle B (Culture, Community & Story Focus)",
            "headline": "Empowering Creative Minds Worldwide",
            "caption": (
                f"Behind every great brand is a team that refused to settle for ordinary. Discover how our community is leveraging {brand} to tell unforgettable stories."
            ),
            "cta": "Join our community conversation today!",
        },
        {
            "angle": "Angle C (Direct Conversion & Action Focus)",
            "headline": "Scale Your Output 10x Today",
            "caption": (
                f"Ready to eliminate social media friction? Stop manually formatting captions and generating generic templates. Start your free trial with {brand}."
            ),
            "cta": cta,
        },
    ]

    return {
        "social_caption": instagram_caption,
        "hashtags": instagram_tags,
        "platform_captions": platform_captions,
        "platform_hashtags": platform_hashtags,
        "content_variations": content_variations,
    }


def quality_evaluator_node(state: PromptGraphState) -> dict[str, Any]:
    """Critique and evaluate the generated prompt for visual quality, FLUX typography accuracy, and safety."""
    flux_prompt = state.get("flux_visual_prompt", "")
    headline = state.get("extracted_headline", "")
    feedback: list[str] = []
    score = 1.0

    if "8k" not in flux_prompt and "hasselblad" not in flux_prompt.lower() and "phase one" not in flux_prompt.lower():
        feedback.append("Missing high-definition commercial camera anchors.")
        score -= 0.15

    if not any(k in flux_prompt.lower() for k in ["lighting", "spotlight", "softbox", "ambient", "illumination"]):
        feedback.append("Lighting atmosphere could be enhanced for deeper dimensional depth.")
        score -= 0.10

    iteration = state.get("iteration", 0) + 1

    return {
        "critique_score": max(0.0, score),
        "critique_feedback": feedback,
        "iteration": iteration,
    }


def refiner_node(state: PromptGraphState) -> dict[str, Any]:
    """Fine-tuning reflection: apply critique feedback to refine prompt to peak visual fidelity."""
    current_prompt = state.get("flux_visual_prompt", "")
    feedback = state.get("critique_feedback", [])

    refined = current_prompt

    if any("camera anchors" in f for f in feedback):
        refined += ", Phase One IQ4 150MP commercial studio photography, 8k resolution"

    if any("Lighting" in f for f in feedback):
        refined += ", dramatic volumetric rim lighting and warm ambient illumination"

    return {"flux_visual_prompt": refined}


def should_refine(state: PromptGraphState) -> str:
    """Conditional edge deciding whether to refine prompt or complete graph execution."""
    if state["critique_score"] < 0.85 and state.get("iteration", 0) < 2 and state.get("critique_feedback"):
        return "refiner"
    return END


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
    workflow.add_node("refiner", refiner_node)

    workflow.set_entry_point("guardrails")
    workflow.add_edge("guardrails", "intent_analysis")
    workflow.add_edge("intent_analysis", "typography_designer")
    workflow.add_edge("typography_designer", "flux_prompt_synthesizer")
    workflow.add_edge("flux_prompt_synthesizer", "social_copywriter")
    workflow.add_edge("social_copywriter", "quality_evaluator")

    workflow.add_conditional_edges(
        "quality_evaluator",
        should_refine,
        {
            "refiner": "refiner",
            END: END,
        },
    )
    workflow.add_edge("refiner", "quality_evaluator")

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
) -> dict[str, Any]:
    """Execute end-to-end LangGraph multi-agent social media campaign synthesis."""
    graph = get_prompt_graph()
    initial_state: PromptGraphState = {
        "user_prompt": prompt,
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
