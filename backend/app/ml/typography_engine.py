"""High-definition Text-on-Image Typography Engine for commercial banners, greetings, and advertising posters."""

import logging
import math
import os
import re
from typing import Optional, Tuple
from PIL import Image, ImageDraw, ImageFilter, ImageFont

logger = logging.getLogger(__name__)


class TypographyEngine:
    """Renders studio-grade typographic headlines, metallic bevels, and luminous text onto images."""

    def __init__(self) -> None:
        self.font_cache: dict[str, ImageFont.FreeTypeFont] = {}

    def get_font(self, size: int, bold: bool = True) -> ImageFont.ImageFont:
        """Attempt to locate crisp system TrueType fonts (Arial, Segoe UI, Impact, Trebuchet) or fallback gracefully."""
        cache_key = f"{size}_{bold}"
        if cache_key in self.font_cache:
            return self.font_cache[cache_key]

        font_paths = [
            # Windows font paths
            "C:\\Windows\\Fonts\\segoeuib.ttf" if bold else "C:\\Windows\\Fonts\\segoeui.ttf",
            "C:\\Windows\\Fonts\\arialbd.ttf" if bold else "C:\\Windows\\Fonts\\arial.ttf",
            "C:\\Windows\\Fonts\\impact.ttf",
            "C:\\Windows\\Fonts\\tahomabd.ttf",
            # Linux font paths
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]

        for p in font_paths:
            if os.path.isfile(p):
                try:
                    f = ImageFont.truetype(p, size)
                    self.font_cache[cache_key] = f
                    return f
                except Exception:
                    continue

        # Ultimate fallback
        return ImageFont.load_default()

    def render_headline_on_image(
        self,
        image: Image.Image,
        headline: str,
        subtext: Optional[str] = None,
        style: str = "gold_3d",
        position: str = "top",
    ) -> Image.Image:
        """Overlay studio-quality typography with 3D bevels, golden illumination, or modern typography."""
        if not headline or not headline.strip():
            return image

        headline = headline.strip()
        img = image.copy().convert("RGBA")
        width, height = img.size

        # Create overlay layer for crisp sub-pixel text rendering
        overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)

        # Calculate font size proportionally (4% to 6.5% of canvas min dimension)
        base_size = max(28, int(min(width, height) * 0.055))
        if len(headline) > 25:
            base_size = int(base_size * 0.8)
        font = self.get_font(base_size, bold=True)
        sub_font = self.get_font(int(base_size * 0.45), bold=False)

        # Measure text box
        try:
            bbox = font.getbbox(headline)
            text_w = bbox[2] - bbox[0]
            text_h = bbox[3] - bbox[1]
        except AttributeError:
            text_w, text_h = draw.textlength(headline, font=font), base_size

        # Determine vertical coordinates based on position
        if position == "top":
            y = int(height * 0.12)
        elif position == "center":
            y = int((height - text_h) // 2)
        elif position == "bottom":
            y = int(height * 0.78)
        else:
            y = int(height * 0.12)

        x = (width - text_w) // 2

        # 1. Glassmorphism backdrop pill for maximum readability
        padding_x = int(base_size * 0.8)
        padding_y = int(base_size * 0.4)
        box = [
            x - padding_x,
            y - padding_y,
            x + text_w + padding_x,
            y + text_h + padding_y + (int(base_size * 0.6) if subtext else 0),
        ]

        # Draw semi-transparent glass backing
        glass = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        glass_draw = ImageDraw.Draw(glass)
        radius = int(base_size * 0.35)
        glass_draw.rounded_rectangle(box, radius=radius, fill=(10, 10, 14, 140), outline=(212, 175, 55, 90), width=1)
        overlay = Image.alpha_composite(overlay, glass)
        draw = ImageDraw.Draw(overlay)

        # 2. Render Text according to style
        if "gold" in style.lower():
            # 3D Metallic Gold Emboss
            # Shadow pass
            draw.text((x + 2, y + 3), headline, fill=(0, 0, 0, 200), font=font)
            # Specular ambient bevel
            draw.text((x - 1, y - 1), headline, fill=(255, 235, 160, 240), font=font)
            # Core rich metallic gold fill
            draw.text((x, y), headline, fill=(245, 195, 65, 255), font=font)
        elif "luminous" in style.lower() or "neon" in style.lower():
            # Glowing luminous cyan / electric gold
            glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
            glow_draw = ImageDraw.Draw(glow)
            glow_draw.text((x, y), headline, fill=(255, 200, 50, 180), font=font)
            glow = glow.filter(ImageFilter.GaussianBlur(radius=6))
            overlay = Image.alpha_composite(overlay, glow)
            draw = ImageDraw.Draw(overlay)
            draw.text((x, y), headline, fill=(255, 255, 255, 255), font=font)
        else:
            # Modern Clean Sans-Serif
            draw.text((x + 1, y + 2), headline, fill=(0, 0, 0, 180), font=font)
            draw.text((x, y), headline, fill=(255, 255, 255, 255), font=font)

        # 3. Render Subtext
        if subtext and subtext.strip():
            sub_clean = subtext.strip()
            try:
                s_bbox = sub_font.getbbox(sub_clean)
                sub_w = s_bbox[2] - s_bbox[0]
            except AttributeError:
                sub_w = draw.textlength(sub_clean, font=sub_font)
            sub_x = (width - sub_w) // 2
            sub_y = y + text_h + int(base_size * 0.25)
            draw.text((sub_x, sub_y), sub_clean, fill=(210, 200, 185, 220), font=sub_font)

        final_composite = Image.alpha_composite(img, overlay).convert("RGB")
        return final_composite


_typography_engine: Optional[TypographyEngine] = None


def get_typography_engine() -> TypographyEngine:
    """Retrieve singleton TypographyEngine."""
    global _typography_engine
    if _typography_engine is None:
        _typography_engine = TypographyEngine()
    return _typography_engine
