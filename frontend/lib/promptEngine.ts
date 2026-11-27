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
  | "brand"
  | "typography"
  | "trending"
  | "cinematic"
  | "editorial";

export interface TrendingPromptPreset {
  id: string;
  emoji: string;
  title: string;
  category: string;
  prompt: string;
  aspectRatio: string;
  negativePrompt?: string;
  description?: string;
}

export const TRENDING_PROMPT_PRESETS: TrendingPromptPreset[] = [
  {
    id: "ai-agent",
    emoji: "🤖",
    title: "Autonomous AI Workspace",
    category: "Tech & AI",
    prompt:
      "Photographic hyper-realistic commercial visual of a sleek holographic autonomous AI agent interface floating above a minimalist matte obsidian desk, glowing warm amber and neon cyan neural data nodes, soft volumetric studio lighting, ultra-sharp glass refraction, clean depth of field, 8k resolution, cinematic commercial tech photography, no humans",
    aspectRatio: "1:1",
  },
  {
    id: "billboard-3d",
    emoji: "🏙️",
    title: "3D Curved Billboard",
    category: "Creative Viral",
    prompt:
      'Cinematic street photograph of a massive anamorphic curved 3D LED billboard screen on a futuristic Times Square corner at twilight, featuring bold 3D embossed gold text "INNOVATE 2026" bursting through broken glass edges with hyper-realistic depth and particle embers, wet asphalt reflections, atmospheric mist, ultra-realistic architectural photography, 8k',
    aspectRatio: "4:5",
  },
  {
    id: "travertine-product",
    emoji: "🛍️",
    title: "Travertine Luxury Drop",
    category: "E-Commerce",
    prompt:
      "Editorial luxury commercial product photography of high-end matte black wireless noise-canceling headphones resting on raw travertine marble pedestals, accented by soft warm terracotta shadows, warm sunlight beam from window, delicate dried wheat sprig, premium packaging box in background, 8k resolution, zero artifacts, architectural studio lighting",
    aspectRatio: "1:1",
  },
  {
    id: "tech-rnd-hub",
    emoji: "🚀",
    title: "Tech R&D Hub Expansion",
    category: "Hiring & Work",
    prompt:
      "Modern corporate architectural photograph of a high-tech Bangalore R&D design innovation laboratory, floor-to-ceiling glass walls, warm natural sunlight, ambient warm orange and slate gray accents, sleek collaborative workstation with curved monitors showing clean neural telemetry charts, ultra-sharp architectural interior photography, 8k, no visible faces",
    aspectRatio: "16:9",
  },
  {
    id: "gold-greeting",
    emoji: "✨",
    title: "3D Gold Brand Greeting",
    category: "Celebration",
    prompt:
      'Prestigious luxury brand commercial holiday greeting card, prominent bold elegant 3D metallic embossed gold typography headline text "Celebrate Success" centered, illuminated handcrafted golden diyas, delicate floral marigold patterns, shimmering golden bokeh, dark obsidian and royal gold accents, elegant commercial brand photography, 8k resolution, no people',
    aspectRatio: "1:1",
  },
];

export function calculatePromptStrength(prompt: string): {
  score: number;
  label: string;
  color: string;
  feedback: string;
} {
  const p = prompt.toLowerCase();
  let score = 20;

  if (p.length > 50) score += 20;
  if (p.length > 120) score += 20;

  const hasLighting = p.includes("lighting") || p.includes("softbox") || p.includes("volumetric") || p.includes("sunlight") || p.includes("bokeh");
  const hasCamera = p.includes("phase one") || p.includes("hasselblad") || p.includes("photography") || p.includes("macro") || p.includes("depth of field") || p.includes("8k") || p.includes("cinematic");
  const hasComposition = p.includes("minimalist") || p.includes("pedestal") || p.includes("centered") || p.includes("composition") || p.includes("clean");

  if (hasLighting) score += 15;
  if (hasCamera) score += 15;
  if (hasComposition) score += 10;

  score = Math.min(score, 100);

  if (score >= 85) {
    return { score, label: "Studio 8K Master", color: "#16a34a", feedback: "Optimal commercial directive calibrated for FLUX.1" };
  } else if (score >= 60) {
    return { score, label: "Strong Prompt", color: "#ea580c", feedback: "Good detail; click 'Improve' to add medium-format optics" };
  } else {
    return { score, label: "Basic Idea", color: "#64748b", feedback: "Add lighting, camera angles, or click 'Improve Prompt'" };
  }
}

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

    case "typography":
      prompt += ', prominent bold elegant 3D metallic embossed gold typography headline text clearly centered, crisp bevel shadows, calibrated commercial typography art direction, pristine studio contrast, 8k resolution, no people';
      break;

    case "trending":
      prompt += ', viral social media visual aesthetic, dynamic spatial depth, high dwell-time composition, crisp eye-catching focal point, subtle volumetric glow, editorial color grading, 8k commercial photography';
      break;

    case "cinematic":
      prompt += ', 35mm anamorphic widescreen cinematic photography, dramatic atmospheric volumetric god-rays, Kodak Vision3 500T color grading, deep rich shadows, pristine edge sharpness, 8k resolution';
      break;

    case "editorial":
      prompt += ', Vogue-grade minimalist commercial editorial, raw tactile travertine stone pedestals, soft warm terracotta architectural window shadows, balanced negative space, timeless Scandinavian elegance, 8k resolution';
      break;

    default:
      break;
  }

  // Deduplicate clauses
  const uniqueClauses = Array.from(new Set(prompt.split(",").map((s) => s.trim()))).filter(Boolean);
  return uniqueClauses.join(", ");
}
