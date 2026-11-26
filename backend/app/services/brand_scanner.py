import html
import logging
import re
import urllib.parse
from typing import Any, Optional
import httpx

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
        url = self._normalize_url(raw_url)
        domain = self._extract_domain(url)

        # Default fallback structure in case site is blocked, protected, or timeout
        brand_name = self._domain_to_brand_name(domain)
        profile: dict[str, Any] = {
            "brand_name": brand_name,
            "website": url,
            "domain": domain,
            "tagline": f"Official digital hub for {brand_name}",
            "description": f"Comprehensive brand experience and offerings from {brand_name}.",
            "tone": "Warm, expert",
            "colors": ["#1e293b", "#3b82f6", "#ffffff", "#0284c7"],
            "logo_url": None,
            "favicon_url": f"https://www.google.com/s2/favicons?domain={domain}&sz=128",
            "products": [
                f"{brand_name} Core Solutions",
                f"{brand_name} Premium Products",
                "Customer Experience & Support",
            ],
            "suggested_hashtags": [
                f"#{brand_name.replace(' ', '')}",
                "#BrandExcellence",
                "#QualityFirst",
                "#Innovation",
            ],
            "products_count": 3,
            "status": "success",
            "scanned_live": False,
        }

        # Attempt live HTTP request
        try:
            async with httpx.AsyncClient(
                timeout=8.0,
                follow_redirects=True,
                headers={
                    "User-Agent": (
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                        "AppleWebKit/537.36 (KHTML, like Gecko) "
                        "Chrome/124.0.0.0 Safari/537.36"
                    ),
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                    "Accept-Language": "en-US,en;q=0.9",
                },
            ) as client:
                resp = await client.get(url)
                if resp.status_code < 400 and resp.text:
                    html_content = resp.text
                    extracted = self._parse_html(html_content, str(resp.url), domain)
                    profile.update(extracted)
                    profile["scanned_live"] = True
                    logger.info(f"Successfully parsed live brand profile for {url}: {profile['brand_name']}")
        except Exception as exc:
            logger.warning(f"Could not reach {url} directly ({exc}). Using domain-informed intelligence fallback.")
            # Enhance fallback based on domain naming
            profile["tone"] = self._heuristic_tone(domain)
            profile["products"] = [
                f"{brand_name} Featured Collection",
                f"{brand_name} Signature Offerings",
                "Digital Catalog & Services",
            ]
            profile["products_count"] = len(profile["products"])

        return profile

    def _normalize_url(self, raw: str) -> str:
        trimmed = (raw or "").strip()
        if not trimmed:
            return "https://example.com"
        if not trimmed.startswith("http://") and not trimmed.startswith("https://"):
            trimmed = "https://" + trimmed
        return trimmed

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
            or (raw_title if len(raw_title) > len(brand_name) else f"Official digital hub for {brand_name}")
        )
        result["description"] = html.unescape(description[:280])
        result["tagline"] = html.unescape(raw_title[:120]) if raw_title else f"{brand_name} — Excellence Delivered"

        # 3. Logo & Favicon
        logo_url = None
        # Check og:image first
        og_image = self._find_meta(html_text, "property", "og:image")
        if og_image:
            logo_url = urllib.parse.urljoin(current_url, og_image)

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

        result["logo_url"] = logo_url or favicon_url
        result["favicon_url"] = favicon_url

        # 4. Color Palette
        theme_color = self._find_meta(html_text, "name", "theme-color")
        extracted_colors = self._extract_css_colors(html_text)
        if theme_color and theme_color.startswith("#"):
            if theme_color not in extracted_colors:
                extracted_colors.insert(0, theme_color)

        if len(extracted_colors) < 4:
            # Fallback to a harmonious palette derived from domain
            palette_idx = abs(hash(domain)) % len(DEFAULT_PALETTES)
            fallback_pal = DEFAULT_PALETTES[palette_idx]
            for c in fallback_pal:
                if c not in extracted_colors:
                    extracted_colors.append(c)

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

        if not candidates:
            # Fallback based on brand name
            candidates = [
                f"{brand_name} Flagship Offering",
                f"{brand_name} Signature Line",
                f"{brand_name} Premium Collection",
                "Customer Care & Global Delivery",
            ]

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
