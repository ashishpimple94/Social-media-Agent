import { BrandKitData } from "./brandKitStorage";
import { TopicCategory, TopicSubcategory } from "./promptCategories";

export type PromptTransformAction =
  | "generate"
  | "improve"
  | "rewrite"
  | "creative"
  | "realistic"
  | "premium"
  | "simplify"
  | "brand";

export function generateInitialPrompt(
  category: TopicCategory,
  sub: TopicSubcategory,
  style: string,
  objective: string,
  brandKit: BrandKitData
): string {
  // Start with the curated subcategory prompt
  let prompt = sub.defaultPrompt;

  // If a custom style is chosen that differs from default, incorporate style
  if (style && !prompt.toLowerCase().includes(style.toLowerCase())) {
    prompt += `, ${style.toLowerCase()} art direction`;
  }

  return prompt;
}

export function transformPromptClientSide(
  currentPrompt: string,
  action: PromptTransformAction,
  brandKit: BrandKitData,
  style: string = "Photorealistic"
): string {
  let prompt = currentPrompt.trim();

  // Strip leading slash commands if present
  prompt = prompt.replace(/^\/[a-zA-Z0-9_\-]+\s*:?\s*/, "").trim();

  switch (action) {
    case "improve":
      if (!prompt.toLowerCase().includes("8k") && !prompt.toLowerCase().includes("phase one")) {
        prompt += ", Phase One IQ4 150MP commercial studio photography, balanced three-point softbox lighting, pristine visual hierarchy, 8k resolution, razor-sharp textures, no people, zero watermark";
      } else {
        prompt += ", immaculate commercial advertising quality, calibrated color harmony, crystal-clear focus";
      }
      break;

    case "creative":
      prompt += ", dynamic optical depth, dramatic theatrical volumetric rim lighting, vibrant chromatic harmony, unexpected spatial perspective, award-winning creative agency art direction";
      break;

    case "realistic":
      prompt += ", hyper-realistic raw commercial photography, Hasselblad H6D-100c medium format 100MP, natural atmospheric lighting, realistic surface micro-textures, authentic reflections, shallow depth of field, f/2.8 aperture, no cartoon, no anime, no 3D render";
      break;

    case "premium":
      prompt += ", ultra-luxury minimalist commercial brand aesthetic, polished dark obsidian stone base, subtle brushed champagne gold accents, dramatic high-contrast studio spotlight, generous negative space, timeless design excellence";
      break;

    case "simplify":
      // Take the core clauses and strip repetitive technical strings
      const clauses = prompt.split(",").map((c) => c.trim()).filter(Boolean);
      const essential = clauses.filter(
        (c) =>
          !c.toLowerCase().includes("8k") &&
          !c.toLowerCase().includes("hasselblad") &&
          !c.toLowerCase().includes("resolution") &&
          !c.toLowerCase().includes("phase one") &&
          !c.toLowerCase().includes("watermark")
      );
      prompt = essential.slice(0, 4).join(", ") + ", clean commercial advertising studio photography, 8k resolution, no people";
      break;

    case "brand":
      const brandName = brandKit.brandName || "Metrova AI";
      const colors = [brandKit.primaryColor, brandKit.secondaryColor].filter(Boolean).join(" and ");
      prompt += `, bespoke commercial visual designed for ${brandName}, incorporating subtle calibrated ${colors} brand palette accents, refined corporate prestige`;
      break;

    case "rewrite":
      // Re-order or re-frame
      const parts = prompt.split(",").map((p) => p.trim()).filter(Boolean);
      if (parts.length > 2) {
        const headlinePart = parts.find((p) => p.toLowerCase().includes("typography") || p.toLowerCase().includes("headline"));
        const subjectParts = parts.filter((p) => p !== headlinePart);
        prompt = [
          "Prestigious commercial advertising hero shot",
          headlinePart,
          ...subjectParts.slice(0, 3),
          "dramatic cinematic lighting, 8k resolution, no people"
        ].filter(Boolean).join(", ");
      } else {
        prompt = `Commercial advertising campaign visual: ${prompt}, award-winning art direction, 8k studio photography`;
      }
      break;

    default:
      break;
  }

  // Deduplicate clauses
  const uniqueClauses = Array.from(new Set(prompt.split(",").map((s) => s.trim()))).filter(Boolean);
  return uniqueClauses.join(", ");
}
