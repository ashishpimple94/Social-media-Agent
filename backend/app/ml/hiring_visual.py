"""Keep hiring artwork and confirmed on-image copy separate."""

import re
from textwrap import wrap

from PIL import Image, ImageDraw

from app.ml.typography_engine import TypographyEngine
from app.schemas import HiringBrief


def hiring_background_prompt(brief: HiringBrief, brand_colors: list[str]) -> str:
    scene = {
        "opening": "a modern professional workspace with architectural detail",
        "candidate-tips": "a tidy desk with abstract geometric objects",
        "team-spotlight": "a welcoming shared workspace with warm natural light",
    }[brief.angle]
    colors = [color for color in brand_colors if isinstance(color, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", color)]
    palette = f" Use the palette {', '.join(colors[:3])}." if colors else ""
    return (
        f"Create a text-free recruitment campaign background showing {scene}. "
        "Place the main visual subject in the upper half and keep the lower half uncluttered. "
        "Do not render letters, words, numbers, logos, signs, or watermarks."
        f"{palette}"
    )


def render_hiring_copy(image: Image.Image, brief: HiringBrief) -> Image.Image:
    result = image.convert("RGB")
    width, height = result.size
    draw = ImageDraw.Draw(result)
    typography = TypographyEngine()
    padding = max(8, min(width, height) // 20)
    max_width = width - 2 * padding
    spacing = max(2, height // 110)
    for size in range(max(12, min(width, height) // 13), 7, -1):
        title_font = typography.get_font(size)
        detail_font = typography.get_font(max(8, size * 2 // 3), bold=False)
        blocks = []
        for value, font in ((brief.role, title_font), (brief.company, detail_font), (brief.location, detail_font)):
            columns = len(value)
            while columns > 1:
                lines = wrap(value, width=columns)
                if all(draw.textlength(line, font=font) <= max_width for line in lines):
                    break
                columns -= 1
            text = "\n".join(wrap(value, width=columns))
            box = draw.multiline_textbbox((0, 0), text, font=font, spacing=spacing)
            blocks.append((text, font, box))
        panel_height = padding * 2 + spacing * 2 + sum(box[3] - box[1] for _, _, box in blocks)
        if panel_height <= height * 0.65:
            break

    top = height - panel_height
    draw.rectangle((0, top, width, height), fill="#0f172a")
    y = top + padding
    for text, font, box in blocks:
        draw.multiline_text((padding, y - box[1]), text, font=font, spacing=spacing, fill="white")
        y += box[3] - box[1] + spacing
    return result
