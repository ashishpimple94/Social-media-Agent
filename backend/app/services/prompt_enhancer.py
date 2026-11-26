import logging
import re
from typing import Optional
from app.core.config import Settings, get_settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an elite creative director and commercial prompt engineer for PostPulse AI by Metrova.
Your task is to transform short briefs and slash commands (/festive, /3dbillboard, /metaad, /premiumshowcase, /lifestyle, /catalog, /hiring) into visually stunning, photo-realistic, cinematic diffusion prompts that generate award-winning commercial imagery.

CRITICAL BRAND GUIDELINES:
1. Always generate BRAND-ONLY, prestigious commercial aesthetic imagery (corporate brand greeting cards, 3D anamorphic billboards, luxury product hero pedestals, recruitment hiring posters).
2. MANDATORY HEADLINE & GREETINGS TEXT ON IMAGE:
   For all greeting cards, festive posts, hiring announcements, and commercial posters, you MUST ALWAYS explicitly instruct the diffusion model to render the exact headline typography text on the image using double quotes.
   - For Diwali: specify: featuring prominent bold elegant 3D metallic embossed gold typography headline text "Happy Diwali" clearly centered in the composition.
   - For Holi: specify: featuring prominent dynamic artistic metallic 3D typography text "Happy Holi" centered in the composition.
   - For New Year: specify: featuring bold luxury illuminated metallic 3D typography text "Happy New Year 2026" prominently centered.
   - For Christmas: specify: featuring elegant festive metallic gold script typography text "Merry Christmas" gracefully centered.
   - For Eid: specify: featuring prestigious royal gold calligraphy typography text "Eid Mubarak" elegantly centered.
   - For Hiring / Jobs: specify: featuring bold prominent high-impact advertising poster typography headline "WE ARE HIRING" and "Lead UI/UX Designer" clearly rendered in modern sans-serif typography.
   Never generate a greeting card or announcement without specifying the exact text to be rendered on the image!
3. For festive lighting and atmosphere, focus strictly on pristine decorative motifs, luxury ambient lighting, and prestigious brand greeting composition. For Diwali: illuminated handcrafted golden brass diyas with flickering warm flames, delicate floral marigold rangoli patterns, shimmering golden bokeh, dark obsidian and royal gold accents, elegant commercial brand photography, 8k resolution, no people.
4. For recruitment & hiring posters (/hiring), design a high-impact advertising poster with generous negative space for bold headline typography, modern agency studio aesthetic, architectural glass accents, and clean corporate branding.
5. NEVER describe random human crowds, bikini/swimwear, or distorted human figures. Keep the visual centered on the brand's elegant celebratory or professional aesthetic.
6. Add rich sensory details: camera focal length (85mm / 100mm macro), lighting (dramatic rim lighting, soft volumetric rays), textures, depth of field, and 8k commercial studio resolution.
7. Do not add conversational text, prefixes, or markdown. Return ONLY the enhanced prompt string."""


class PromptEnhancer:
    """Enhances raw user prompts using LLM providers or an intelligent local aesthetic synthesizer."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    async def enhance(
        self,
        prompt: str,
        brand_name: Optional[str] = None,
        brand_tone: Optional[str] = None,
        channels: Optional[list[str]] = None,
        language: str = "en",
    ) -> str:
        """Expand prompt with artistic, cinematic, and compositional details using LangGraph multi-agent fine-tuning."""
        trimmed = prompt.strip()
        if not trimmed:
            return prompt

        # 1. Primary: Fine-Tuned LangGraph & LangChain Guardrails Pipeline
        try:
            from app.services.langgraph_prompt_engine import run_langgraph_prompt_pipeline
            graph_res = await run_langgraph_prompt_pipeline(
                prompt=trimmed,
                brand_name=brand_name,
                brand_tone=brand_tone,
                channels=channels,
                language=language,
            )
            if graph_res and graph_res.get("flux_visual_prompt"):
                logger.info(f"LangGraph prompt engineering succeeded (Critique Score: {graph_res.get('critique_score')})")
                return graph_res["flux_visual_prompt"]
        except Exception as e:
            logger.warning(f"LangGraph prompt engine error, falling back to LLM/builtin: {e}")

        provider = getattr(self.settings, "LLM_PROVIDER", "auto")

        # 2. Try OpenRouter if configured (Universal LLM Router with zero downtime)
        openrouter_key = getattr(self.settings, "OPENROUTER_API_KEY", None)
        if openrouter_key:
            try:
                enhanced = await self._enhance_openrouter(trimmed, openrouter_key)
                if enhanced:
                    return enhanced
            except Exception as e:
                logger.warning(f"OpenRouter prompt enhancement failed, falling back: {e}")

        # 3. Try OpenAI if configured (Verified active key)
        openai_key = getattr(self.settings, "OPENAI_API_KEY", None)
        if (provider in ("openai", "auto", "gemini")) and openai_key:
            try:
                enhanced = await self._enhance_openai(trimmed, openai_key)
                if enhanced:
                    return enhanced
            except Exception as e:
                logger.warning(f"OpenAI prompt enhancement failed, falling back: {e}")

        # 3. Try Gemini if configured with a standard AI Studio key
        gemini_key = getattr(self.settings, "GEMINI_API_KEY", None)
        if (provider in ("gemini", "auto")) and gemini_key and gemini_key.startswith("AIzaSy"):
            try:
                enhanced = await self._enhance_gemini(trimmed, gemini_key)
                if enhanced:
                    return enhanced
            except Exception as e:
                logger.warning(f"Gemini prompt enhancement failed, falling back: {e}")

        # 4. Built-in intelligent aesthetic prompt engine (Zero-dependency, offline, instant)
        return self._builtin_enhance(trimmed)

    async def _enhance_gemini(self, prompt: str, api_key: str) -> Optional[str]:
        import httpx

        models = [
            "gemini-3.5-flash-lite",
            "gemini-3.5-flash",
            "gemini-3.8-flash",
            "gemini-2.5-flash",
            "gemini-1.5-flash",
        ]
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": f"{SYSTEM_PROMPT}\n\nUser prompt: {prompt}"}
                    ]
                }
            ],
            "generationConfig": {"temperature": 0.7, "maxOutputTokens": 240},
        }

        for model in models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            try:
                async with httpx.AsyncClient(timeout=3.0) as client:
                    resp = await client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
                        return self._clean_llm_output(text)
                    elif resp.status_code in (404, 503):
                        logger.info(f"Gemini model {model} returned {resp.status_code}, trying alternative model")
                        continue
            except (httpx.TimeoutException, httpx.NetworkError) as net_err:
                logger.warning(f"Gemini network unreachable ({model}): {net_err}, immediately falling back.")
                break
            except Exception as e:
                logger.warning(f"Gemini call to {model} failed: {e}")
                continue

        return None

    async def _enhance_openrouter(self, prompt: str, api_key: str) -> Optional[str]:
        """Enhance prompt using OpenRouter multi-LLM cascade with fast fallback."""
        import httpx

        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "https://postpulse.metrova.ai",
            "X-Title": "PostPulse AI",
        }
        payload = {
            "model": "openai/gpt-4o-mini",
            "models": ["openai/gpt-4o-mini", "meta-llama/llama-3.3-70b-instruct:free", "google/gemini-2.0-flash-exp:free"],
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.7,
            "max_tokens": 240,
        }
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(url, json=payload, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    choices = data.get("choices", [])
                    if choices and "message" in choices[0] and choices[0]["message"].get("content"):
                        text = choices[0]["message"]["content"].strip()
                        logger.info(f"Enhanced prompt via OpenRouter ({data.get('model', 'openrouter')})")
                        return self._clean_llm_output(text)
        except Exception as e:
            logger.debug(f"OpenRouter prompt call failed: {e}")

        return None

    async def _enhance_openai(self, prompt: str, api_key: str) -> Optional[str]:
        import httpx

        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
        payload = {
            "model": "gpt-4o-mini",
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.7,
            "max_tokens": 200,
        }
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code == 200:
                data = resp.json()
                text = data["choices"][0]["message"]["content"].strip()
                return self._clean_llm_output(text)
        return None

    def _builtin_enhance(self, prompt: str) -> str:
        """Synthesize rich commercial photographic, lighting, and textural fidelity for diffusion models."""
        raw = prompt.strip()
        lower = raw.lower()

        # Extract and clean language tags e.g. [Language: Hinglish (India)]
        language_hint = ""
        lang_match = re.search(r"\[Language:\s*([^\]]+)\]", raw, re.IGNORECASE)
        if lang_match:
            language_hint = lang_match.group(1).lower()
            raw = re.sub(r"\[Language:\s*[^\]]+\]", "", raw).strip()
            lower = raw.lower()

        modifiers: list[str] = []

        # 1. 6 Studio Image Commands
        if lower.startswith("/festive") or any(f in lower for f in ["diwali", "deepavali", "holi", "eid", "ramadan", "christmas", "xmas", "thanksgiving", "navratri", "dussehra", "new year", "festive"]):
            # Check if user specified custom quoted greeting text
            custom_quote_match = re.search(r'["\']([^"\']{2,80})["\']', raw)
            custom_quote = custom_quote_match.group(1).strip() if custom_quote_match else None

            if "diwali" in lower or "festival of light" in lower or "deepavali" in lower:
                clean_cmd = re.sub(r"^/festive\s*:?", "", raw, flags=re.IGNORECASE).strip()
                if clean_cmd:
                    raw = clean_cmd
                greeting_text = custom_quote or ("Shubh Deepavali" if "deepavali" in lower and "diwali" not in lower else "Happy Diwali")
                modifiers.append(
                    f'featuring prominent bold elegant 3D metallic embossed gold typography headline text "{greeting_text}" clearly centered in the composition, '
                    "illuminated handcrafted golden brass diyas with flickering warm flames, "
                    "delicate floral marigold rangoli patterns, shimmering golden bokeh, dark obsidian and royal gold accents, "
                    "elegant commercial brand photography, 8k resolution, no people"
                )
            elif "holi" in lower:
                greeting_text = custom_quote or "Happy Holi"
                modifiers.append(
                    f'featuring prominent dynamic artistic metallic 3D typography text "{greeting_text}" and subtitle "Festival of Colors" centered in the composition, '
                    "artistic dynamic freeze-frame explosion of vibrant organic gulal powders in electric magenta, golden yellow, and cyan, "
                    "clean luxury brand greeting backdrop, soft golden hour studio lighting, ultra-sharp powder texture particles, no people"
                )
            elif "eid" in lower or "ramadan" in lower:
                greeting_text = custom_quote or "Eid Mubarak"
                modifiers.append(
                    f'featuring prestigious royal gold calligraphy typography text "{greeting_text}" elegantly centered, '
                    "crescent moon motif, glowing ornate brass fanous lantern, rich emerald and deep gold royal palette, "
                    "elegant arabesque architectural arches, serene spiritual ambiance, no people"
                )
            elif "christmas" in lower or "xmas" in lower:
                greeting_text = custom_quote or "Merry Christmas"
                modifiers.append(
                    f'featuring elegant festive metallic gold script typography text "{greeting_text}" gracefully centered, '
                    "warm cozy holiday fireplace glow, frosted pine needle garland, soft golden bokeh fairy lights, "
                    "crimson and champagne gold accents, magical winter celebration ambiance, no people"
                )
            elif "new year" in lower:
                greeting_text = custom_quote or "Happy New Year 2026"
                modifiers.append(
                    f'featuring bold luxury illuminated metallic 3D typography text "{greeting_text}" prominently centered, '
                    "spectacular midnight skyline and golden celebratory sparkles, luxury corporate architectural facade, no people"
                )
            elif "thanksgiving" in lower:
                greeting_text = custom_quote or "Happy Thanksgiving"
                modifiers.append(
                    f'featuring warm rustic gold typography text "{greeting_text}" elegantly centered, '
                    "rich autumnal harvest palette, golden hour sunbeams, cozy rustic wooden textures, "
                    "warm amber tones, heartwarming celebration aesthetic, no people"
                )
            elif "navratri" in lower or "dussehra" in lower:
                greeting_text = custom_quote or "Happy Navratri"
                modifiers.append(
                    f'featuring prominent royal gold calligraphy typography text "{greeting_text}" gracefully centered, '
                    "illuminated festive diya lamps, traditional garba decorative motifs, rich vermillion and royal gold aesthetic, no people"
                )
            else:
                greeting_text = custom_quote or "Season's Greetings"
                modifiers.append(
                    f'featuring prominent luxury metallic gold typography text "{greeting_text}" centered, '
                    "vibrant celebratory holiday atmosphere, elegant festive decorations, warm ambient illumination, "
                    "shimmering celebratory confetti, seasonal gift aesthetic, no people"
                )
            modifiers.append("commercial festive advertising campaign, Hasselblad H6D-100c medium format, 8k resolution")

        elif lower.startswith("/3dbillboard"):
            clean_cmd = re.sub(r"^/3dbillboard\s*:?", "", raw, flags=re.IGNORECASE).strip()
            if clean_cmd:
                raw = clean_cmd
            modifiers.append(
                "spectacular 3D anamorphic curved digital billboard screen on modern metropolitan corner, "
                "product dynamically bursting out of screen boundaries with optical illusion depth, "
                "bustling city intersection below, dramatic architectural twilight lighting, volumetric raycasting, hyper-photorealistic reflections"
            )

        elif lower.startswith("/metaad"):
            clean_cmd = re.sub(r"^/metaad\s*:?", "", raw, flags=re.IGNORECASE).strip()
            if clean_cmd:
                raw = clean_cmd
            modifiers.append(
                "high-converting social media advertisement visual, high contrast commercial lighting, "
                "sleek negative space for branding typography, crisp razor-sharp product showcase, "
                "vibrant modern color grading, award-winning creative agency design"
            )

        elif lower.startswith("/premiumshowcase"):
            clean_cmd = re.sub(r"^/premiumshowcase\s*:?", "", raw, flags=re.IGNORECASE).strip()
            if clean_cmd:
                raw = clean_cmd
            modifiers.append(
                "minimalist luxury studio pedestal showcase, dark obsidian textured stone base, "
                "dramatic theatrical rim spotlight, soft diffuse atmospheric haze, "
                "subtle reflective surface, Phase One IQ4 150MP commercial studio photography"
            )

        elif lower.startswith("/lifestyle"):
            clean_cmd = re.sub(r"^/lifestyle\s*:?", "", raw, flags=re.IGNORECASE).strip()
            if clean_cmd:
                raw = clean_cmd
            modifiers.append(
                "natural sunlit modern cafe setting, authentic human candid lifestyle interaction, "
                "warm morning sunlight streaming through expansive glass windows, shallow depth of field, "
                "85mm f/1.4 lens bokeh, authentic editorial documentary aesthetic"
            )

        elif lower.startswith("/catalog"):
            clean_cmd = re.sub(r"^/catalog\s*:?", "", raw, flags=re.IGNORECASE).strip()
            if clean_cmd:
                raw = clean_cmd
            modifiers.append(
                "clean commercial e-commerce studio catalog shoot on soft seamless neutral backdrop, "
                "45-degree hero angle, balanced dual Profoto D2 softbox lighting, ultra-sharp surface details, "
                "true-to-life colors, clean commercial product presentation, no people"
            )

        elif lower.startswith("/hiring") or lower.startswith("/poster") or "hiring" in lower or "recruitment" in lower:
            clean_cmd = re.sub(r"^/(hiring|poster)\s*:?", "", raw, flags=re.IGNORECASE).strip()
            if clean_cmd:
                raw = clean_cmd
            modifiers.append(
                'featuring bold high-impact advertising poster typography headline "WE ARE HIRING" and "Lead UI/UX Designer" clearly rendered in modern sans-serif typography, '
                "sleek minimalist graphic design, generous clean negative space, premium corporate architectural interior and floating glass UI accents, "
                "warm cinematic amber lighting, award-winning agency recruitment campaign poster, Phase One medium format, 8k resolution, no people"
            )

        # 2. Domain & Category Syntheses
        elif any(w in lower for w in ["headphone", "audio", "earbuds", "sound"]):
            modifiers.append(
                "sleek industrial acoustic design, polished brushed aluminum and leather finishes, "
                "floating dynamic perspective, precise studio rim lighting, 8k commercial audio shoot"
            )
        elif any(w in lower for w in ["hire", "hiring", "job", "designer", "studio", "team"]):
            modifiers.append(
                "modern sunlit creative design studio in Dubai, collaborative workstations with minimalist aesthetic, "
                "warm architectural wood and concrete interior, inspiring creative workplace ambiance"
            )
        elif any(w in lower for w in ["coffee", "drink", "cafe", "beverage"]):
            modifiers.append(
                "steaming artisanal beverage with velvety microfoam latte art, warm morning cafe atmosphere, "
                "golden backlight, authentic rustic ceramic mug, sensory commercial food photography"
            )
        elif any(w in lower for w in ["cyberpunk", "robot", "futuristic", "mech", "neon", "ai", "cloud"]):
            modifiers.append(
                "volumetric atmospheric neon glow, reflective rain-slick surfaces, high-tech intricate circuitry, "
                "cinematic anamorphic lens flare, Octane render 8k fidelity"
            )
        elif any(w in lower for w in ["portrait", "face", "woman", "man", "person"]):
            modifiers.append(
                "shallow depth of field, 85mm f/1.2 portrait lens, soft Rembrandt studio lighting, "
                "authentic skin micro-textures, expressive eyes with catchlights, high-fashion editorial styling"
            )
        elif any(w in lower for w in ["mountain", "forest", "sea", "ocean", "nature", "landscape"]):
            modifiers.append(
                "dramatic golden hour rim lighting, wide-angle 24mm perspective, sweeping atmospheric depth, "
                "crystal-clear natural textures, National Geographic quality"
            )
        else:
            modifiers.append(
                "ultra-detailed textural definition, professional three-point commercial studio lighting, "
                "balanced compositional harmony, Hasselblad 100MP medium format fidelity, 8k resolution"
            )

        base = raw.rstrip(". ,;")
        enhancement = ", ".join(modifiers)
        return f"{base}, {enhancement}"

    def synthesize_caption_and_hashtags(
        self, prompt: str, channels: Optional[list[str]] = None
    ) -> tuple[str, str]:
        """Synthesize engaging, high-converting social media caption & curated hashtags."""
        clean = prompt.strip()
        lower = clean.lower()

        # Extract language if present
        is_hinglish = "hinglish" in lower or "hindi" in lower
        is_spanish = "español" in lower or "spanish" in lower
        is_arabic = "العربية" in lower or "arabic" in lower

        # 1. Festive / Diwali
        if "diwali" in lower or "festival of light" in lower or "deepavali" in lower:
            if is_spanish:
                caption = "¡Ilumina tu Diwali con nuestras bebidas festivas! ✨ 20% de descuento toda la semana en Your Brand. ¡Te esperamos para celebrar juntos!"
                hashtags = "#Diwali #OfertaEspecial #HappyDiwali #CafeLife #FestivalDeLuces"
            elif is_hinglish:
                caption = "Is Diwali, bring home pure magic ✨ Warmest Diwali wishes to our clients and partners. May your season be illuminated with prosperity and boundless joy! 🪔✨"
                hashtags = "#Diwali2026 #FestivalOfLights #DiwaliSale #HappyDiwali #FestiveOffer #Metrova"
            else:
                caption = "✨ Wishing you and your loved ones an auspicious, luminous, and prosperous Diwali! May the divine glow of diyas illuminate your home with warmth, boundless joy, and golden success. Happy Diwali from all of us at Metrova! 🪔✨"
                hashtags = "#Diwali2026 #HappyDiwali #FestivalOfLights #LuxuryGreeting #BrandGreeting #Deepavali #Metrova"

        # 1b. Holi
        elif "holi" in lower:
            caption = "🌈 Celebrating vibrant creativity, fresh perspectives, and boundless energy! Warmest Holi greetings from all of us at Metrova. May your year be as colorful, joyous, and rewarding as this festival. 🎨✨"
            hashtags = "#Holi2026 #FestivalOfColors #HappyHoli #ColorBurst #BrandGreeting #Metrova"

        # 1c. Christmas
        elif "christmas" in lower or "xmas" in lower:
            caption = "🎄 Season's greetings and warmest holiday wishes from the Metrova team! Wishing you peace, joy, and inspiring moments as we celebrate the year's accomplishments together. 🎁❄️"
            hashtags = "#MerryChristmas #HappyHolidays #SeasonOfJoy #BrandGreetings #Metrova #WinterMagic"

        # 1d. New Year
        elif "new year" in lower:
            caption = "🚀 Stepping into 2026 with bold vision, transformative technology, and relentless ambition. Wishing our global partners and community a breakthrough new year filled with golden prosperity! 🥂✨"
            hashtags = "#NewYear2026 #HappyNewYear #NewMilestones #InnovationAhead #Metrova #NextChapter"

        # 1e. Eid
        elif "eid" in lower or "ramadan" in lower:
            caption = "🌙 Eid Mubarak to our global community, partners, and friends! Wishing you and your loved ones peace, harmony, good health, and abundant blessings. 🕊️✨"
            hashtags = "#EidMubarak #BlessedEid #Eid2026 #BrandGreetings #PeaceAndJoy #Metrova"

        # 1f. Thanksgiving
        elif "thanksgiving" in lower:
            caption = "🍁 Today and every day, we are immensely grateful for our community, partners, and the journey we are building together. Happy Thanksgiving from all of us at Metrova! 🦃✨"
            hashtags = "#Thanksgiving2026 #HappyThanksgiving #GratefulHeart #CustomerAppreciation #Metrova"

        # 1g. Navratri / Dussehra
        elif "navratri" in lower or "dussehra" in lower:
            caption = "✨ Celebrating the triumph of light, devotion, and vibrant celebration! Wishing you and your family a blessed, joyous, and prosperous Navratri! 🪔🌺"
            hashtags = "#HappyNavratri #Navratri2026 #FestiveSeason #ShubhoSharodiya #Metrova"

        # 2. Hiring / Dubai Studio
        elif any(w in lower for w in ["hire", "hiring", "design jobs", "dubai"]):
            caption = "Love crafting products people enjoy? Join our Dubai studio as a Product Designer. Shape products our customers use every day with a small team that ships. Apply via link in bio! 🚀"
            hashtags = "#Hiring #DesignJobs #DubaiJobs #ProductDesign #Careers #Metrova"

        # 3. Smart Scheduling / Tech Feature
        elif any(w in lower for w in ["schedule", "scheduling", "smart schedule", "timing"]):
            caption = "Stop guessing when to post ⏰ Smart Scheduling finds the exact moment your followers are online across LinkedIn, Instagram, and Facebook. Maximize your reach effortlessly!"
            hashtags = "#SmartScheduling #SocialMediaTips #GrowthHacking #ContentCreator #Automation"

        # 4. 3D Billboard
        elif lower.startswith("/3dbillboard") or "billboard" in lower:
            caption = "Taking our vision to the biggest stage worldwide 🏙️ Catch our new 3D anamorphic campaign live on metropolitan billboards. The future of innovation is here."
            hashtags = "#3DBillboard #OutdoorAdvertising #Innovation #BrandCampaign #VisualArts"

        # 5. Discount / Offer
        elif any(w in lower for w in ["offer", "discount", "sale", "20%", "flash"]):
            caption = "Exclusive Limited-Time Access ⚡ Upgrade your workflow today with special 20% savings. Don't miss out on our biggest promotion of the season."
            hashtags = "#SpecialOffer #FlashSale #Discount #LimitedTime #SaveNow"

        # 6. Default Commercial Fallback
        else:
            first_sentence = clean.split(".")[0].strip()
            caption = f"Excited to unveil our latest release ✨ {first_sentence}. Engineered for excellence and crafted to elevate your daily experience. Discover the full story in bio!"
            words = [re.sub(r"\W+", "", w).capitalize() for w in clean.split()[:5] if len(w) > 3]
            tags = ["#PostPulseAI", "#Metrova", "#Innovation"] + [f"#{w}" for w in words]
            hashtags = " ".join(tags[:6])

        return caption, hashtags

    def _clean_llm_output(self, text: str) -> str:
        """Strip surrounding quotes or markdown formatting."""
        cleaned = re.sub(r"^[\"']|[\"']$", "", text).strip()
        cleaned = re.sub(r"^Enhanced Prompt:\s*", "", cleaned, flags=re.IGNORECASE).strip()
        return cleaned


_enhancer: Optional[PromptEnhancer] = None


def get_prompt_enhancer() -> PromptEnhancer:
    """Retrieve global PromptEnhancer singleton."""
    global _enhancer
    if _enhancer is None:
        _enhancer = PromptEnhancer()
    return _enhancer
