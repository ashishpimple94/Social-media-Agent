"use client";

import React, { useState, useEffect, useMemo } from "react";
import { JobResponse } from "../lib/api";
import { usePillGlide, velocityTilt, resetTilt } from "../hooks/useWorkspaceMotion";
import { LiquidHeart } from "./LiquidHeart";
import { ConfirmActionDialog } from "./ConfirmActionDialog";
import {
  loadSavedImages,
  isImageSaved,
  saveImageToFavorites,
  removeImageFromFavorites,
  SavedImageItem,
} from "../lib/favoritesStorage";
import {
  Download,
  Star,
  Heart,
  Wand2,
  Copy,
  Check,
  Search,
  X,
  Clock,
  Eye,
  Maximize2,
  Trash2,
  Filter,
  Layers,
  Sparkles,
  BarChart3,
  Zap,
  Tag,
  Activity,
  LayoutTemplate,
  Globe,
  TrendingUp,
  Image as ImageIcon,
  InstagramGlyph,
  LinkedInGlyph,
  FacebookGlyph,
  TwitterXGlyph,
  renderCategoryIcon,
} from "./Icons";

interface GalleryViewProps {
  historyJobs: JobResponse[];
  onReusePrompt: (prompt: string) => void;
  favoritesOnly?: boolean;
}

interface DisplayAsset {
  id: string;
  url: string;
  prompt: string;
  category: string;
  categoryId: string;
  platform: string;
  date: string;
  rawDate: number;
  dimensions: string;
  job?: JobResponse;
}

const CATEGORY_FILTERS = [
  { id: "all", label: "All Categories", icon: Layers },
  { id: "festivals", label: "Festivals & Celebrations", icon: Sparkles },
  { id: "business", label: "Business & Corporate", icon: BarChart3 },
  { id: "tech", label: "Technology & AI", icon: Zap },
  { id: "food", label: "Food & Restaurant", icon: Tag },
  { id: "fashion", label: "Fashion & Lifestyle", icon: Star },
  { id: "health", label: "Health & Fitness", icon: Activity },
  { id: "realestate", label: "Real Estate", icon: LayoutTemplate },
  { id: "education", label: "Education", icon: Globe },
  { id: "travel", label: "Travel & Tourism", icon: Maximize2 },
  { id: "motivation", label: "Motivation & Quotes", icon: TrendingUp },
];

// Curated high-resolution commercial creative samples to ensure the gallery is always rich and populated
const SAMPLE_ASSETS: DisplayAsset[] = [
  {
    id: "sample-thanksgiving-verified",
    url: "/images/thanksgiving_verified.png",
    prompt:
      "Prestigious luxury commercial Thanksgiving brand appreciation visual, elegant warm metallic gold script headline typography 'Grateful For Our Journey Together', warm autumn harvest aesthetic with glowing candlelight, rustic mahogany studio table, delicate organic maple leaves, soft golden hour rim illumination, Hasselblad 100MP commercial studio photography, 8k resolution",
    category: "Festivals & Celebrations",
    categoryId: "festivals",
    platform: "Instagram",
    date: "Today, 10:45 AM",
    rawDate: Date.now() - 3600000,
    dimensions: "1024×1024",
  },
  {
    id: "sample-diwali-verified",
    url: "/images/test_diwali_text.png",
    prompt:
      "Luxury Diwali celebration visual, glowing brass diyas, warm golden illumination, artisanal confectionery hampers, delicate marigold blossoms, 8K ultra realism, commercial studio art direction",
    category: "Festivals & Celebrations",
    categoryId: "festivals",
    platform: "Instagram",
    date: "Yesterday",
    rawDate: Date.now() - 86400000,
    dimensions: "1024×1024",
  },
  {
    id: "sample-ai-lab-bangalore",
    url: "/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png",
    prompt:
      "Ultra-modern Bangalore AI engineering lab, floor-to-ceiling glass architecture, glowing holographic neural network blueprints, sleek titanium workstations, cinematic volumetric lighting, 8k commercial photography",
    category: "Technology & AI",
    categoryId: "tech",
    platform: "LinkedIn",
    date: "2 days ago",
    rawDate: Date.now() - 172800000,
    dimensions: "1024×1024",
  },
  {
    id: "sample-3d-billboard-times-sq",
    url: "/images/2c7212441a2f48119627f20a2869aaba.png",
    prompt:
      "3D anamorphic curved digital billboard screen in Times Square, hyper-realistic depth illusions, vibrant twilight reflections, cinematic crowd perspective, commercial broadcast grade 8K",
    category: "Business & Corporate",
    categoryId: "business",
    platform: "Facebook",
    date: "3 days ago",
    rawDate: Date.now() - 259200000,
    dimensions: "1024×1024",
  },
  {
    id: "sample-holi-realism",
    url: "/images/test_holi_real.png",
    prompt:
      "Dynamic explosion of vibrant Holi gulal powder pigments, radiant magenta and turquoise particles suspended in golden sunbeams, high-speed macro commercial photography",
    category: "Festivals & Celebrations",
    categoryId: "festivals",
    platform: "Instagram",
    date: "4 days ago",
    rawDate: Date.now() - 345600000,
    dimensions: "1024×1024",
  },
  {
    id: "sample-fashion-editorial",
    url: "/images/test_editorial.png",
    prompt:
      "Haute couture luxury minimalist fashion editorial, sculptural draped beige silk fabric, soft architectural shadows, dramatic studio key light, Vogue cover art direction",
    category: "Fashion & Lifestyle",
    categoryId: "fashion",
    platform: "Pinterest",
    date: "5 days ago",
    rawDate: Date.now() - 432000000,
    dimensions: "682×1024",
  },
  {
    id: "sample-lifestyle-cafe",
    url: "/images/lifestyle_cafe_shoot.png",
    prompt:
      "Artisanal specialty coffee shop pour-over bar, gleaming copper kettle, freshly roasted Ethiopian beans, rich crema, warm Scandinavian oak interiors, shallow depth of field",
    category: "Food & Restaurant",
    categoryId: "food",
    platform: "Instagram",
    date: "6 days ago",
    rawDate: Date.now() - 518400000,
    dimensions: "1024×1024",
  },
  {
    id: "sample-meta-ad",
    url: "/images/meta_ad_showcase.png",
    prompt:
      "High-impact social media sponsored advertising creative showcase, futuristic interface analytics, glowing neon charts, clean typography hierarchy",
    category: "Technology & AI",
    categoryId: "tech",
    platform: "Facebook",
    date: "1 week ago",
    rawDate: Date.now() - 604800000,
    dimensions: "1024×1024",
  },
];

export function GalleryView({
  historyJobs,
  onReusePrompt,
  favoritesOnly = false,
}: GalleryViewProps) {
  const [filterMode, setFilterMode] = useState<"all" | "favorites">(
    favoritesOnly ? "favorites" : "all"
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week" | "month">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [savedItems, setSavedItems] = useState<SavedImageItem[]>([]);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [assetToRemove, setAssetToRemove] = useState<DisplayAsset | null>(null);

  // Interactive Action States
  const pillRef = usePillGlide(filterMode);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadSuccessId, setDownloadSuccessId] = useState<string | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [selectedInspectAsset, setSelectedInspectAsset] = useState<DisplayAsset | null>(null);

  useEffect(() => {
    setSavedItems(loadSavedImages());
  }, []);

  useEffect(() => {
    if (favoritesOnly) {
      setFilterMode("favorites");
    }
  }, [favoritesOnly]);

  const handleToggleFavorite = (asset: DisplayAsset) => {
    const isFav = isImageSaved(asset.url);
    if (isFav) {
      removeImageFromFavorites(asset.url);
      setSavedItems(loadSavedImages());
    } else {
      saveImageToFavorites({
        id: asset.id,
        url: asset.url,
        prompt: asset.prompt,
        category: asset.category,
        subcategory: asset.job?.request.creative_style || "Studio",
        style: asset.job?.request.creative_style || "Photorealistic",
        platform: asset.platform,
        dimensions: asset.dimensions,
        savedAt: new Date().toISOString(),
      });
      setSavedItems(loadSavedImages());
    }
  };

  // Enhanced Lossless & Web Download Handler
  const handleDownloadAsset = async (
    asset: DisplayAsset,
    format: "png" | "jpg" = "png"
  ) => {
    setDownloadingId(asset.id);
    try {
      const sanitizedName = asset.category
        ? asset.category.toLowerCase().replace(/[^a-z0-9]/g, "_")
        : "commercial_creative";
      const filename = `postpulse_${sanitizedName}_${Date.now()}`;

      const response = await fetch(asset.url);
      const blob = await response.blob();

      let finalBlob = blob;
      if (format === "jpg") {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = asset.url;
        await new Promise((res) => {
          img.onload = res;
        });
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 1024;
        canvas.height = img.naturalHeight || 1024;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          finalBlob = await new Promise<Blob>((res) => {
            canvas.toBlob((b) => res(b || blob), "image/jpeg", 0.92);
          });
        }
      }

      const objectUrl = URL.createObjectURL(finalBlob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `${filename}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      setDownloadSuccessId(asset.id);
      setTimeout(() => setDownloadSuccessId(null), 2200);
    } catch (err) {
      console.warn("Direct blob download failed, falling back to direct anchor:", err);
      const a = document.createElement("a");
      a.href = asset.url;
      a.download = `postpulse_export_${Date.now()}.${format}`;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloadingId(null);
    }
  };

  // Copy Prompt Directive
  const handleCopyPrompt = async (asset: DisplayAsset) => {
    try {
      await navigator.clipboard.writeText(asset.prompt);
      setCopiedPromptId(asset.id);
      setTimeout(() => setCopiedPromptId(null), 2000);
    } catch {
      // fallback
    }
  };

  // Delete from Gallery
  const handleDeleteAsset = (asset: DisplayAsset) => {
    setAssetToRemove(null);
    setDeletedIds((prev) => new Set(prev).add(asset.id));
    if (isImageSaved(asset.url)) {
      removeImageFromFavorites(asset.url);
      setSavedItems(loadSavedImages());
    }
  };

  // Helper to resolve platform icon
  const renderPlatformBadge = (platform: string) => {
    const p = platform.toLowerCase();
    if (p.includes("insta")) return <InstagramGlyph size={13} />;
    if (p.includes("linkedin")) return <LinkedInGlyph size={13} />;
    if (p.includes("face")) return <FacebookGlyph size={13} />;
    return <TwitterXGlyph size={12} color="#475569" />;
  };

  // Combine live history + curated samples
  const allAssets = useMemo(() => {
    const list: DisplayAsset[] = [];

    // 1. Live generated history jobs
    historyJobs.forEach((j) => {
      const urls = j.image_urls || [];
      const platformName = j.request?.platform || j.request?.social_format || "Instagram Post";
      const catName = j.campaign_name || "Creative Asset";
      const catLower = catName.toLowerCase();
      let catId = "festivals";
      if (catLower.includes("tech") || catLower.includes("ai")) catId = "tech";
      else if (catLower.includes("business") || catLower.includes("corp")) catId = "business";
      else if (catLower.includes("food") || catLower.includes("cafe")) catId = "food";
      else if (catLower.includes("fashion") || catLower.includes("beauty")) catId = "fashion";
      else if (catLower.includes("estate") || catLower.includes("prop")) catId = "realestate";
      else if (catLower.includes("fit") || catLower.includes("gym")) catId = "health";
      else if (catLower.includes("edu") || catLower.includes("course")) catId = "education";
      else if (catLower.includes("travel")) catId = "travel";
      else if (catLower.includes("moti") || catLower.includes("quote")) catId = "motivation";

      const rawTime = new Date(j.created_at).getTime();

      urls.forEach((u, idx) => {
        list.push({
          id: `job-${j.id}-${idx}`,
          url: u,
          prompt: j.request.prompt,
          category: catName,
          categoryId: catId,
          platform: platformName,
          date: new Date(j.created_at).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          rawDate: isNaN(rawTime) ? Date.now() : rawTime,
          dimensions: `${j.request.width}×${j.request.height}`,
          job: j,
        });
      });
    });

    // 2. Curated samples to ensure gallery is always rich and accessible
    SAMPLE_ASSETS.forEach((sample) => {
      // Don't duplicate if already present in history
      if (!list.some((item) => item.url === sample.url)) {
        list.push(sample);
      }
    });

    return list;
  }, [historyJobs]);

  // Filtered Assets Pipeline
  const visibleAssets = useMemo(() => {
    let result = allAssets;

    // Filter by favorites
    if (filterMode === "favorites") {
      const favMap = new Map(savedItems.map((s) => [s.url, s]));
      result = result.filter((a) => favMap.has(a.url));
    }

    // Filter by deleted
    result = result.filter((a) => !deletedIds.has(a.id));

    // Filter by Category
    if (selectedCategory !== "all") {
      result = result.filter((a) => a.categoryId === selectedCategory);
    }

    // Filter by Date
    if (dateFilter !== "all") {
      const now = Date.now();
      const oneDay = 86400000;
      result = result.filter((a) => {
        const diff = now - a.rawDate;
        if (dateFilter === "today") return diff <= oneDay;
        if (dateFilter === "week") return diff <= oneDay * 7;
        if (dateFilter === "month") return diff <= oneDay * 30;
        return true;
      });
    }

    // Filter by Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (a) =>
          a.prompt.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.platform.toLowerCase().includes(q)
      );
    }

    // Sort by Date
    result = [...result].sort((a, b) => {
      if (sortBy === "newest") return b.rawDate - a.rawDate;
      return a.rawDate - b.rawDate;
    });

    return result;
  }, [allAssets, filterMode, savedItems, deletedIds, selectedCategory, dateFilter, searchQuery, sortBy]);

  return (
    <div className="view-container">
      {assetToRemove && <ConfirmActionDialog
        title="Remove this image?"
        description={<>“{assetToRemove.category}” will be hidden from this gallery view and removed from Favorites if saved.</>}
        confirmLabel="Remove image"
        holdToConfirm
        dismissLabel="Keep image"
        onDismiss={() => setAssetToRemove(null)}
        onConfirm={() => handleDeleteAsset(assetToRemove)}
      />}
      {/* 1. Header Banner with Official Icons */}
      <div className="gallery-header-banner">
        <div className="gallery-header-left">
          <div className="gallery-badge-row">
            <span className="gallery-badge-pill">
              <ImageIcon size={13} color="#ea580c" />
              <span>ENTERPRISE CREATIVE ARCHIVE</span>
            </span>
            <span className="gallery-badge-outline">
              <Sparkles size={12} color="#10b981" />
              <span>FLUX.1 Diffusion · 8K Gateway</span>
            </span>
            <span className="gallery-badge-outline">
              <span>{visibleAssets.length} Assets Available</span>
            </span>
          </div>
          <h1 className="view-page-title">
            {filterMode === "favorites" ? "Saved Favorites Gallery" : "Generation History & Gallery"}
          </h1>
          <p className="view-page-desc">
            Explore, filter, download lossless high-resolution assets, and reuse intelligent prompts across Instagram, LinkedIn, Facebook, and 𝕏.
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="gallery-mode-switch workspace-pill-glide" ref={pillRef}>
          <button
            type="button"
            className={`gallery-mode-btn ${filterMode === "all" ? "active" : ""}`}
            aria-pressed={filterMode === "all"} onClick={() => setFilterMode("all")}
          >
            <Layers size={14} />
            <span>All Generations ({allAssets.length})</span>
          </button>
          <button
            type="button"
            className={`gallery-mode-btn ${filterMode === "favorites" ? "active" : ""}`}
            aria-pressed={filterMode === "favorites"} onClick={() => setFilterMode("favorites")}
          >
            <Star size={14} color={filterMode === "favorites" ? "#f59e0b" : "currentColor"} />
            <span>Favorites ({savedItems.length})</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive Filter & Search Toolbar */}
      <div className="gallery-toolbar-card">
        <div className="gallery-search-row">
          {/* Search Box with SVG Icons */}
          <div className="gallery-search-box workspace-expand-search">
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              className="gallery-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prompts, categories, hashtags, or keywords..."
            />
            {searchQuery && (
              <button
                type="button"
                className="btn-search-clear"
                onClick={() => setSearchQuery("")}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Date Filter Dropdown */}
          <div className="gallery-select-wrapper">
            <Clock size={14} color="#64748b" />
            <select
              className="gallery-select-control"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="week">Past 7 Days</option>
              <option value="month">Past 30 Days</option>
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="gallery-select-wrapper">
            <Filter size={14} color="#64748b" />
            <select
              className="gallery-select-control"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Category Pills Row with Vector Icons */}
        <div className="gallery-category-chips-row">
          {CATEGORY_FILTERS.map((cat) => {
            const IconComponent = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`gallery-category-chip ${isSelected ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <IconComponent size={13} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Grid of Creative Assets */}
      {visibleAssets.length > 0 ? (
        <div className="gallery-asset-grid">
          {visibleAssets.map((asset) => {
            const isFav = isImageSaved(asset.url);
            const isDownloading = downloadingId === asset.id;
            const isSuccess = downloadSuccessId === asset.id;
            const isCopied = copiedPromptId === asset.id;

            return (
              <div key={asset.id} className="gallery-asset-card">
                {/* Media Viewport with Floating Badges and Hover Overlay */}
                <div
                  className="gallery-media-frame workspace-velocity-tilt"
                  onPointerMove={velocityTilt} onPointerLeave={resetTilt}
                  onClick={() => setSelectedInspectAsset(asset)}
                >
                  <img
                    src={asset.url}
                    alt={asset.prompt}
                    className="gallery-asset-img"
                    loading="lazy"
                    decoding="async"
                    width={512}
                    height={512}
                    onLoad={(e) => {
                      (e.target as HTMLImageElement).classList.add("loaded");
                    }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).classList.add("image-unavailable");
                      (e.target as HTMLImageElement).parentElement?.classList.add("image-unavailable-frame");
                    }}
                  />

                  {/* Top Badges */}
                  <div className="gallery-top-badges-row">
                    <span className="gallery-tag-cat">
                      {renderCategoryIcon(asset.categoryId, 12)}
                      <span>{asset.category}</span>
                    </span>
                    <span className="gallery-tag-dim">
                      {renderPlatformBadge(asset.platform)}
                      <span>{asset.dimensions}</span>
                    </span>
                  </div>

                  {/* Hover Actions Overlay */}
                  <div className="gallery-hover-overlay">
                    <div className="hover-top-row">
                      <button
                        type="button"
                        className={`btn-hover-icon-circle workspace-liquid-heart ${isFav ? "active-fav" : ""}`}
                        aria-pressed={isFav}
                        aria-label={isFav ? "Remove favorite" : "Save to favorites"}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(asset);
                        }}
                        title={isFav ? "Remove Favorite" : "Save to Favorites"}
                      >
                        <LiquidHeart saved={isFav} size={16} />
                      </button>

                      <button
                        type="button"
                        className="btn-hover-icon-circle"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyPrompt(asset);
                        }}
                        title="Copy Prompt Directive"
                      >
                        {isCopied ? <Check size={14} color="#10b981" /> : <Copy size={14} color="#ffffff" />}
                      </button>
                    </div>

                    <div className="hover-bottom-row">
                      <span className="hover-inspect-pill">
                        <Maximize2 size={13} />
                        <span>Inspect 8K Preview</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Details Body */}
                <div className="gallery-card-details">
                  <div className="gallery-card-meta-line">
                    <span className="gallery-meta-time">
                      <Clock size={11} color="#94a3b8" />
                      <span>{asset.date}</span>
                    </span>
                    <span className="gallery-engine-tag">FLUX.1 · 8K</span>
                  </div>

                  <p className="gallery-card-prompt" title={asset.prompt}>
                    {asset.prompt}
                  </p>

                  {/* Enhanced Action Buttons Row with Real SVG Icons */}
                  <div className="gallery-card-actions-row">
                    {/* Primary Enhanced Download Button */}
                    <div className="download-btn-group">
                      <button
                        type="button"
                        className={`btn-enhanced-download ${isSuccess ? "success" : ""}`}
                        onClick={() => handleDownloadAsset(asset, "png")}
                        disabled={isDownloading}
                        title="Download Lossless 8K PNG"
                      >
                        {isDownloading ? (
                          <span className="spinner-icon-sm" />
                        ) : isSuccess ? (
                          <Check size={14} color="#ffffff" />
                        ) : (
                          <Download size={14} color="#ffffff" />
                        )}
                        <span>{isSuccess ? "Saved ✓" : isDownloading ? "Saving..." : "PNG"}</span>
                      </button>

                      <button
                        type="button"
                        className="btn-format-quick"
                        onClick={() => handleDownloadAsset(asset, "jpg")}
                        disabled={isDownloading}
                        title="Download Web-Optimized JPG"
                      >
                        JPG
                      </button>
                    </div>

                    {/* Reuse Prompt in Studio Button */}
                    <button
                      type="button"
                      className="btn-gallery-reuse"
                      onClick={() => onReusePrompt(asset.prompt)}
                      title="Edit and generate variations in AI Studio"
                    >
                      <Wand2 size={14} />
                      <span>Reuse</span>
                    </button>

                    {/* Delete from View */}
                    <button
                      type="button"
                      className="btn-gallery-delete"
                      onClick={() => setAssetToRemove(asset)}
                      title="Remove from gallery view"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="gallery-empty-state">
          <div className="empty-icon-wrap">
            <ImageIcon size={32} color="#ea580c" />
          </div>
          <h3 className="empty-title">No matching creative assets found</h3>
          <p className="empty-desc">
            {searchQuery
              ? `No visual assets matched "${searchQuery}". Try adjusting your keywords or clearing the category filter.`
              : filterMode === "favorites"
              ? "You haven't saved any favorites yet. Click the heart icon on any generated asset to keep it here!"
              : "Synthesize your first social media campaign visual in the AI Studio to begin building your archive."}
          </p>
          {(searchQuery || selectedCategory !== "all" || dateFilter !== "all") && (
            <button
              type="button"
              className="btn-reset-filters"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setDateFilter("all");
              }}
            >
              Reset All Filters
            </button>
          )}
        </div>
      )}

      {/* 4. Full-Screen High-Resolution Inspection Modal */}
      {selectedInspectAsset && (
        <div
          className="inspect-fullscreen-overlay"
          onClick={() => setSelectedInspectAsset(null)}
        >
          <div className="inspect-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="inspect-modal-header">
              <div className="inspect-header-left">
                <span className="modal-title">Creative Asset Inspection</span>
                <span className="modal-dim-badge">
                  {selectedInspectAsset.dimensions} · {selectedInspectAsset.platform}
                </span>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setSelectedInspectAsset(null)}
                title="Close inspection"
              >
                <X size={16} />
              </button>
            </div>

            <div className="inspect-modal-body">
              <div className="inspect-modal-image-wrap">
                <img
                  src={selectedInspectAsset.url}
                  alt={selectedInspectAsset.prompt}
                  className="inspect-modal-img"
                  decoding="async"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/images/thanksgiving_verified.png";
                  }}
                />
              </div>

              {/* Directive Details */}
              <div className="inspect-prompt-box">
                <div className="prompt-box-header">
                  <span className="prompt-box-label">SYNTHESIZED PROMPT DIRECTIVE:</span>
                  <button
                    type="button"
                    className="btn-copy-prompt-mini"
                    onClick={() => handleCopyPrompt(selectedInspectAsset)}
                  >
                    {copiedPromptId === selectedInspectAsset.id ? (
                      <>
                        <Check size={12} color="#10b981" />
                        <span style={{ color: "#10b981" }}>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy Directive</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="inspect-prompt-text">{selectedInspectAsset.prompt}</p>
              </div>
            </div>

            <div className="inspect-modal-footer">
              <div className="modal-footer-left">
                <button
                  type="button"
                  className={`btn-modal-fav ${isImageSaved(selectedInspectAsset.url) ? "active" : ""}`}
                  onClick={() => handleToggleFavorite(selectedInspectAsset)}
                >
                  <Heart
                    size={15}
                    color={isImageSaved(selectedInspectAsset.url) ? "#e11d48" : "#64748b"}
                    fill={isImageSaved(selectedInspectAsset.url) ? "#e11d48" : "none"}
                  />
                  <span>
                    {isImageSaved(selectedInspectAsset.url) ? "Saved to Favorites" : "Add to Favorites"}
                  </span>
                </button>
              </div>

              <div className="modal-footer-right">
                <button
                  type="button"
                  className="btn-modal-action secondary"
                  onClick={() => handleDownloadAsset(selectedInspectAsset, "jpg")}
                  disabled={downloadingId === selectedInspectAsset.id}
                >
                  <Download size={14} />
                  <span>Download JPG</span>
                </button>

                <button
                  type="button"
                  className="btn-modal-action primary"
                  onClick={() => handleDownloadAsset(selectedInspectAsset, "png")}
                  disabled={downloadingId === selectedInspectAsset.id}
                >
                  {downloadSuccessId === selectedInspectAsset.id ? (
                    <>
                      <Check size={15} color="#ffffff" />
                      <span>Downloaded Successfully ✓</span>
                    </>
                  ) : downloadingId === selectedInspectAsset.id ? (
                    <>
                      <span className="spinner-icon-sm" />
                      <span>Generating Blob...</span>
                    </>
                  ) : (
                    <>
                      <Download size={15} color="#ffffff" />
                      <span>Download Lossless 8K PNG</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="btn-modal-action accent"
                  onClick={() => {
                    onReusePrompt(selectedInspectAsset.prompt);
                    setSelectedInspectAsset(null);
                  }}
                >
                  <Wand2 size={15} />
                  <span>Open in AI Studio</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
