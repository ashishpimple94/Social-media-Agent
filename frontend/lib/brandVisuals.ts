import type { BrandKitData } from "./brandKitStorage";

export const BRAND_VISUAL_FORMATS = {
  catalog: {
    title: "Catalog",
    description: "Studio product images and collections",
    style: "Photorealistic",
    presetId: "instagram_post",
    layouts: [
      { name: "Single product", instruction: "Isolate one product with a soft contact shadow and clear edges." },
      { name: "Product lineup", instruction: "Arrange the described products in an orderly lineup with consistent spacing." },
      { name: "Detail close-up", instruction: "Frame a close-up of the described materials, texture, and finish." },
    ],
    settings: ["Neutral studio", "Warm paper backdrop", "Dark studio"],
    framing: "Create product photography with realistic proportions, a clean background, and room around the subject.",
  },
  billboard: {
    title: "Billboard",
    description: "Flat artwork or an outdoor preview",
    style: "Photorealistic",
    presetId: "linkedin_banner",
    layouts: [
      { name: "Flat artwork", instruction: "Show the artwork edge-to-edge, viewed straight on, without an environmental mockup." },
      { name: "Street mockup", instruction: "Show the finished artwork on a flat outdoor billboard, with the whole panel readable from street level." },
    ],
    settings: ["Daylight", "Golden hour", "Night lighting"],
    framing: "Build a wide outdoor advertising composition with a clear focal point and legible typography at a distance.",
  },
  billboard3d: {
    title: "3D Billboard",
    description: "Anamorphic concepts with apparent depth",
    style: "3D Anamorphic Billboard",
    presetId: "linkedin_banner",
    layouts: [
      { name: "Curved corner", instruction: "Use a curved corner LED screen and one believable viewing position from street level." },
      { name: "Box-depth illusion", instruction: "Use a recessed virtual box and depth cues that align with the display edges." },
      { name: "Product breakout", instruction: "Make the product appear to cross the screen boundary through consistent perspective, contact shadows, and foreground occlusion." },
    ],
    settings: ["City at dusk", "Daytime street", "Night intersection"],
    framing: "Create a static concept image for an anamorphic digital billboard. Keep the screen boundaries and perspective visible.",
  },
  lifestyle: {
    title: "Lifestyle",
    description: "Natural scenes that show a product in use",
    style: "Editorial Fashion",
    presetId: "instagram_portrait",
    layouts: [
      { name: "Product in use", instruction: "Show a believable use of the product as the main action." },
      { name: "Environmental hero", instruction: "Frame the product as a clear hero within a wider place or everyday scene." },
      { name: "Editorial detail", instruction: "Use an intimate crop and natural textures to emphasize a moment or detail." },
    ],
    settings: ["Home", "Workplace", "Café", "Outdoors", "Custom setting"],
    framing: "Create natural editorial photography with believable lighting, realistic surroundings, and a clear product focal point.",
  },
} as const;

export type BrandVisualFormat = keyof typeof BRAND_VISUAL_FORMATS;

export function buildBrandVisualPrompt(input: {
  format: BrandVisualFormat;
  subject: string;
  headline: string;
  layout: string;
  setting: string;
  brand: BrandKitData;
  usePalette: boolean;
}) {
  const format = BRAND_VISUAL_FORMATS[input.format];
  const setting = input.format === "billboard" && input.layout === "Flat artwork" ? "" : input.setting.trim();
  const brand = input.brand.brandName.trim();
  return [
    format.framing,
    `Subject: ${input.subject.trim()}.`,
    format.layouts.find(({ name }) => name === input.layout)?.instruction,
    setting ? `Setting or lighting: ${setting}.` : "",
    input.headline.trim() ? `Use this exact visible headline: "${input.headline.trim()}".` : "Build a text-free visual with no added lettering or logos.",
    input.usePalette ? `Use ${brand || "the brand"}’s palette: ${input.brand.primaryColor}, ${input.brand.secondaryColor}, ${input.brand.accentColor}.` : "",
  ].filter(Boolean).join(" ");
}
