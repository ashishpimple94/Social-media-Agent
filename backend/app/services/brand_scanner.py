import html
import logging
import re
import urllib.parse
from typing import Any, Optional
import asyncio
from app.services.public_website import fetch_public_html, normalize_website

logger = logging.getLogger(__name__)

# Fallback default colors if site has no readable color CSS
DEFAULT_PALETTES = [
    ["#1e293b", "#3b82f6", "#f8fafc", "#0284c7"],
    ["#18181b", "#ea580c", "#fafafa", "#f97316"],
    ["#0f172a", "#10b981", "#f1f5f9", "#059669"],
    ["#262626", "#8b5cf6", "#fdf4ff", "#7c3aed"],
]


class BrandScannerService:
    """Intelligent website scanner extracting brand name, logo, color palette,

    products/services, and tone of voice from any live website URL.
    """

    async def scan_website(self, raw_url: str) -> dict[str, Any]:
        """Scan a website URL and return a structured brand profile."""
        url = normalize_website(raw_url)
        try:
            source, final_url = await asyncio.wait_for(asyncio.to_thread(fetch_public_html, url), timeout=25)
        except Exception as exc:
            logger.info("Website scan unavailable: %s", type(exc).__name__)
            raise ValueError("Could not read the public website. Check the URL or enter your brand manually.") from exc
        domain = self._extract_domain(final_url)
        profile = self._parse_html(source, final_url, domain)
        profile.update(website=final_url, domain=domain, status="success", scanned_live=True)
        return profile

    def _extract_domain(self, url: str) -> str:
        try:
            parsed = urllib.parse.urlparse(url)
            netloc = parsed.netloc.lower()
            if netloc.startswith("www."):
                netloc = netloc[4:]
            return netloc or "brand.com"
        except Exception:
            return "brand.com"

    def _domain_to_brand_name(self, domain: str) -> str:
        base = domain.split(".")[0]
        # Replace hyphens/underscores and title-case
        cleaned = re.sub(r"[-_]", " ", base)
        return cleaned.title()

    def _parse_html(self, html_text: str, current_url: str, domain: str) -> dict[str, Any]:
        """Extract brand metadata, colors, logo, products, and tone from raw HTML."""
        result: dict[str, Any] = {}

        # 1. Brand Name
        og_site_name = self._find_meta(html_text, "property", "og:site_name")
        og_title = self._find_meta(html_text, "property", "og:title")
        title_match = re.search(r"<title[^>]*>(.*?)</title>", html_text, re.IGNORECASE | re.DOTALL)
        raw_title = html.unescape(title_match.group(1).strip()) if title_match else ""

        brand_name = og_site_name or ""
        if not brand_name and raw_title:
            # Often Title is "Brand Name | Something" or "Brand Name - Something"
            parts = re.split(r"[|\-–—:]", raw_title)
            if parts:
                brand_name = parts[0].strip()

        if not brand_name or len(brand_name) > 40:
            brand_name = self._domain_to_brand_name(domain)

        result["brand_name"] = brand_name

        # 2. Tagline & Description
        description = (
            self._find_meta(html_text, "name", "description")
            or self._find_meta(html_text, "property", "og:description")
            or (raw_title if len(raw_title) > len(brand_name) else "")
        )
        result["description"] = html.unescape(description[:280])
        result["tagline"] = html.unescape(raw_title[:120]) if raw_title else ""

        # 3. Logo & Favicon
        logo_url = None
        # Check explicit logo tags in HTML
        logo_img_match = re.search(
            r"""<img[^>]+(?:class|id|alt)=["'][^"']*(?:logo|brand)[^"']*["'][^>]+src=["']([^"']+)["']""",
            html_text,
            re.IGNORECASE,
        ) or re.search(
            r"""<img[^>]+src=["']([^"']*(?:logo|brand)[^"']*\.(?:png|svg|webp|jpg))["']""",
            html_text,
            re.IGNORECASE,
        )
        if logo_img_match:
            candidate_logo = logo_img_match.group(1).strip()
            if not candidate_logo.startswith("data:"):
                logo_url = urllib.parse.urljoin(current_url, candidate_logo)

        # Favicon
        icon_match = re.search(
            r"""<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']""",
            html_text,
            re.IGNORECASE,
        ) or re.search(
            r"""<link[^>]+href=["']([^"']+\.(?:ico|png|svg))["'][^>]+rel=["'](?:shortcut )?icon["']""",
            html_text,
            re.IGNORECASE,
        )
        if icon_match:
            favicon_url = urllib.parse.urljoin(current_url, icon_match.group(1).strip())
        else:
            favicon_url = f"https://www.google.com/s2/favicons?domain={domain}&sz=128"

        result["logo_url"] = logo_url if logo_url and urllib.parse.urlsplit(logo_url).scheme in ("http", "https") else None
        result["favicon_url"] = favicon_url

        # 4. Color Palette
        theme_color = self._find_meta(html_text, "name", "theme-color")
        extracted_colors = self._extract_css_colors(html_text)
        if theme_color and re.fullmatch(r"#[0-9a-fA-F]{6}", theme_color):
            if theme_color not in extracted_colors:
                extracted_colors.insert(0, theme_color)

        result["colors"] = extracted_colors[:5]

        # 5. Products / Offerings
        products = self._extract_products(html_text, brand_name)
        result["products"] = products[:8]
        result["products_count"] = len(result["products"])

        # 6. Tone of Voice
        tone = self._detect_tone(html_text)
        result["tone"] = tone

        # 7. Hashtags
        safe_brand = re.sub(r"[^a-zA-Z0-9]", "", brand_name)
        hashtags = [f"#{safe_brand}"]
        if tone == "Executive, corporate":
            hashtags.extend(["#Leadership", "#Enterprise", "#Innovation", "#Excellence"])
        elif tone == "Punchy, modern":
            hashtags.extend(["#NextGen", "#GameChanger", "#ModernStyle", "#Innovate"])
        elif tone == "Playful, witty":
            hashtags.extend(["#Vibes", "#JoyfulLiving", "#MustHave", "#DailyInspo"])
        else:
            hashtags.extend(["#Handcrafted", "#Community", "#QualityCraft", "#Authentic"])

        result["suggested_hashtags"] = hashtags[:5]
        return result

    def _find_meta(self, html_text: str, attr: str, val: str) -> Optional[str]:
        pattern = rf"""<meta[^>]+{attr}=["']{re.escape(val)}["'][^>]+content=["']([^"']*)["']"""
        match = re.search(pattern, html_text, re.IGNORECASE)
        if match:
            return match.group(1).strip()
        # Inverted attribute order
        pattern_rev = rf"""<meta[^>]+content=["']([^"']*)["'][^>]+{attr}=["']{re.escape(val)}["']"""
        match_rev = re.search(pattern_rev, html_text, re.IGNORECASE)
        if match_rev:
            return match_rev.group(1).strip()
        return None

    def _extract_css_colors(self, html_text: str) -> list[str]:
        """Extract hex colors from HTML/style blocks."""
        matches = re.findall(r"#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b", html_text)
        # Count frequencies
        freq: dict[str, int] = {}
        for m in matches:
            c = m.lower()
            if len(c) == 4:
                c = f"#{c[1]*2}{c[2]*2}{c[3]*2}"
            # Ignore standard pure whites/blacks if too repetitive
            freq[c] = freq.get(c, 0) + 1

        # Sort by frequency, excluding extreme pure #ffffff / #000000 from top position
        sorted_colors = sorted(freq.items(), key=lambda x: x[1], reverse=True)
        distinct: list[str] = []
        for color, _ in sorted_colors:
            if color not in distinct:
                distinct.append(color)
            if len(distinct) >= 5:
                break
        return distinct

    def _extract_products(self, html_text: str, brand_name: str) -> list[str]:
        """Extract product or service titles from headers, navigation, and item blocks."""
        candidates: list[str] = []

        # Find headings h2 and h3
        headers = re.findall(r"<h[2-3][^>]*>(.*?)</h[2-3]>", html_text, re.IGNORECASE | re.DOTALL)
        # Blacklisted navigation phrases
        blacklist = {
            "menu",
            "navigation",
            "search",
            "about us",
            "contact",
            "contact us",
            "privacy policy",
            "terms of service",
            "sign in",
            "log in",
            "cart",
            "checkout",
            "all rights reserved",
            "copyright",
            "footer",
            "quick links",
            "subscribe",
            "newsletter",
            "follow us",
            "social media",
        }

        for h in headers:
            clean = re.sub(r"<[^>]+>", "", h).strip()
            clean = html.unescape(clean)
            if 3 <= len(clean) <= 60:
                low = clean.lower()
                if not any(b in low for b in blacklist) and not low.startswith("http"):
                    if clean not in candidates:
                        candidates.append(clean)

        return candidates

    def _detect_tone(self, html_text: str) -> str:
        """Calibrate brand tone of voice based on word semantic clusters."""
        text_lower = re.sub(r"<[^>]+>", " ", html_text).lower()

        scores = {
            "Executive, corporate": 0,
            "Punchy, modern": 0,
            "Playful, witty": 0,
            "Warm, expert": 0,
        }

        # Corporate indicators
        for word in ["enterprise", "governance", "security", "infrastructure", "platform", "compliance", "scalable", "solutions"]:
            scores["Executive, corporate"] += text_lower.count(word)

        # Modern / Punchy indicators
        for word in ["supercharge", "unleash", "breakthrough", "fastest", "next-generation", "smart", "instant", "bold"]:
            scores["Punchy, modern"] += text_lower.count(word)

        # Playful / Witty indicators
        for word in ["fun", "delight", "vibrant", "happy", "smile", "magic", "love", "awesome", "vibes"]:
            scores["Playful, witty"] += text_lower.count(word)

        # Warm / Expert indicators
        for word in ["handcrafted", "artisan", "organic", "community", "caring", "expert", "guide", "quality", "heritage"]:
            scores["Warm, expert"] += text_lower.count(word)

        # Pick highest score
        best_tone = max(scores.items(), key=lambda x: x[1])
        if best_tone[1] > 2:
            return best_tone[0]

        return "Warm, expert"

    def _heuristic_tone(self, domain: str) -> str:
        d = domain.lower()
        if any(w in d for w in ["tech", "ai", "cloud", "io", "dev", "app", "soft"]):
            return "Punchy, modern"
        if any(w in d for w in ["corp", "law", "capital", "group", "holdings", "fin"]):
            return "Executive, corporate"
        if any(w in d for w in ["kids", "game", "fun", "art", "play"]):
            return "Playful, witty"
        return "Warm, expert"


brand_scanner_service = BrandScannerService()
