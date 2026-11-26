export interface SavedImageItem {
  id: string;
  url: string;
  prompt: string;
  category: string;
  subcategory: string;
  style: string;
  platform: string;
  dimensions: string;
  caption?: string;
  hashtags?: string;
  savedAt: string;
}

const FAVORITES_STORAGE_KEY = "postpulse_saved_favorites_v1";

export function loadSavedImages(): SavedImageItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw && raw.trim().startsWith("[")) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn("Failed to load saved images:", e);
  }
  return [];
}

export function saveImageToFavorites(item: SavedImageItem): boolean {
  if (typeof window === "undefined") return false;
  try {
    const existing = loadSavedImages();
    if (existing.some((img) => img.url === item.url || img.id === item.id)) {
      return false; // already saved
    }
    const updated = [item, ...existing];
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.warn("Failed to save image to favorites:", e);
    return false;
  }
}

export function removeImageFromFavorites(idOrUrl: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadSavedImages();
    const filtered = existing.filter((img) => img.id !== idOrUrl && img.url !== idOrUrl);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.warn("Failed to remove image from favorites:", e);
  }
}

export function isImageSaved(idOrUrl: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const existing = loadSavedImages();
    return existing.some((img) => img.id === idOrUrl || img.url === idOrUrl);
  } catch {
    return false;
  }
}
