export interface BrandKitData {
  brandName: string;
  website?: string;
  products?: string[];
  tagline: string;
  logoUrl?: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  brandFont: string;
  brandTone: string;
  targetAudience: string;
  industry: string;
}

export const DEFAULT_BRAND_KIT: BrandKitData = {
  brandName: "",
  tagline: "",
  primaryColor: "#0f172a",
  secondaryColor: "#38bdf8",
  accentColor: "#ea580c",
  brandFont: "Plus Jakarta Sans",
  brandTone: "Warm & Empathetic",
  targetAudience: "",
  industry: "",
};

export function brandKitFromProfile(profile?: BrandKitData | null): BrandKitData {
  return { ...DEFAULT_BRAND_KIT, ...profile };
}
