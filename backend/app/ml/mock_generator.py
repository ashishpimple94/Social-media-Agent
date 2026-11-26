import hashlib
import logging
import re
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from app.ml.base import ImageGenerator
from app.schemas import GenerationRequest

logger = logging.getLogger(__name__)


class MockImageGenerator(ImageGenerator):
    """Deterministic, studio-grade aesthetic image generator for testing and offline environments."""

    def __init__(self) -> None:
        self._loaded: bool = False

    def load(self) -> None:
        """Simulate loading model weights into memory."""
        logger.info("Loading MockImageGenerator...")
        self._loaded = True
        logger.info("MockImageGenerator loaded successfully.")

    def generate(self, request: GenerationRequest) -> list[Image.Image]:
        """Generate high-aesthetic warm editorial social campaign images."""
        if not self._loaded:
            raise RuntimeError("MockImageGenerator must be loaded before calling generate()")

        images: list[Image.Image] = []
        base_seed = request.seed if request.seed is not None else 42

        for i in range(request.num_images):
            w = request.width
            h = request.height

            # Derive warm luxury brand color palette
            seed_key = f"{request.prompt}_{base_seed}_{i}".encode("utf-8")
            hash_bytes = hashlib.sha256(seed_key).digest()
            tone_variant = hash_bytes[0] % 3

            # Warm dark studio backgrounds
            bg_palette = [
                ((20, 13, 8), (220, 83, 9)),   # Warm espresso + brand amber
                ((14, 18, 24), (56, 189, 248)), # Deep twilight navy + cyan
                ((22, 16, 14), (245, 158, 11)), # Obsidian + gold
            ]
            bg_color, accent_color = bg_palette[tone_variant]

            canvas = Image.new("RGB", (w, h), bg_color)
            draw = ImageDraw.Draw(canvas)

            # Elegant gradient wash
            for y in range(h):
                ratio = y / max(1, h)
                r = int(bg_color[0] + ratio * 20)
                g = int(bg_color[1] + ratio * 15)
                b = int(bg_color[2] + ratio * 10)
                draw.line([(0, y), (w, y)], fill=(r, g, b))

            # Ambient central spotlight
            spot = Image.new("RGB", (w, h), (0, 0, 0))
            spot_draw = ImageDraw.Draw(spot)
            cx, cy = w // 2, h // 2
            max_r = min(w, h) // 2
            for r_val in range(max_r, 0, -20):
                factor = 1.0 - (r_val / max_r)
                sr = int(accent_color[0] * factor * 0.4)
                sg = int(accent_color[1] * factor * 0.4)
                sb = int(accent_color[2] * factor * 0.3)
                spot_draw.ellipse([cx - r_val, cy - r_val, cx + r_val, cy + r_val], fill=(sr, sg, sb))
            spot = spot.filter(ImageFilter.GaussianBlur(radius=30))
            canvas = Image.blend(canvas, spot, alpha=0.65)

            # Precision framing
            draw = ImageDraw.Draw(canvas)
            margin = max(24, min(w, h) // 30)
            draw.rectangle([margin, margin, w - margin, h - margin], outline=accent_color, width=2)

            font = ImageFont.load_default()
            draw.text((margin + 20, margin + 20), "POSTPULSE AI • STUDIO SUITE", fill=accent_color, font=font)
            draw.text((margin + 20, h - margin - 35), f"AUTONOMOUS DISPATCH // {w}x{h}PX", fill=(190, 175, 160), font=font)

            clean_prompt = re.sub(r"^/[a-zA-Z0-9]+\s*:?", "", request.prompt).strip()[:75]
            if clean_prompt:
                draw.text((margin + 20, cy), f"Concept: {clean_prompt}", fill=(255, 255, 255), font=font)

            images.append(canvas)

        return images
