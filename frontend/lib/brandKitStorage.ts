export interface BrandKitData {
  brandName: string;
  tagline: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  brandFont: string;
  brandTone: string;
  targetAudience: string;
  industry: string;
}

export const DEFAULT_BRAND_KIT: BrandKitData = {
  brandName: "Metrova AI",
  tagline: "Autonomous Creative Intelligence for High-Growth Brands",
  primaryColor: "#0f172a",
  secondaryColor: "#38bdf8",
  accentColor: "#ea580c",
  brandFont: "Plus Jakarta Sans",
  brandTone: "Bold & Visionary",
  targetAudience: "Global Innovators, Tech Executives & Marketing Teams",
  industry: "Artificial Intelligence & Creative SaaS",
};

const BRAND_KIT_KEY = "postpulse_brand_kit_v1";

export function loadBrandKit(): BrandKitData {
  if (typeof window === "undefined") return DEFAULT_BRAND_KIT;
  try {
    const raw = localStorage.getItem(BRAND_KIT_KEY);
    if (raw && raw.trim().startsWith("{")) {
      return { ...DEFAULT_BRAND_KIT, ...JSON.parse(raw) };
    }
  } catch (e) {
    console.warn("Failed to load brand kit from storage:", e);
  }
  return DEFAULT_BRAND_KIT;
}

export function saveBrandKit(data: BrandKitData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(BRAND_KIT_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Failed to save brand kit to storage:", e);
  }
}
