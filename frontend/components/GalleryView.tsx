"use client";

import React, { useState, useEffect } from "react";
import { JobResponse } from "../lib/api";
import { loadSavedImages, isImageSaved, saveImageToFavorites, removeImageFromFavorites, SavedImageItem } from "../lib/favoritesStorage";

interface GalleryViewProps {
  historyJobs: JobResponse[];
  onReusePrompt: (prompt: string) => void;
  favoritesOnly?: boolean;
}

export function GalleryView({ historyJobs, onReusePrompt, favoritesOnly = false }: GalleryViewProps) {
  const [filterMode, setFilterMode] = useState<"all" | "favorites">(favoritesOnly ? "favorites" : "all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [savedItems, setSavedItems] = useState<SavedImageItem[]>([]);
  const [selectedInspectUrl, setSelectedInspectUrl] = useState<string | null>(null);

  useEffect(() => {
    setSavedItems(loadSavedImages());
  }, []);

  useEffect(() => {
    if (favoritesOnly) {
      setFilterMode("favorites");
    }
  }, [favoritesOnly]);

  const handleToggleFavorite = (url: string, prompt: string, job?: JobResponse) => {
    if (isImageSaved(url)) {
      removeImageFromFavorites(url);
      setSavedItems(loadSavedImages());
    } else {
      saveImageToFavorites({
        id: job ? String(job.id) : `saved-${Date.now()}`,
        url,
        prompt,
        category: job?.campaign_name || "Commercial Creative",
        subcategory: job?.request.creative_style || "Studio",
        style: job?.request.creative_style || "Photorealistic",
        platform: "Instagram",
        dimensions: job ? `${job.request.width}x${job.request.height}` : "1024x1024",
        savedAt: new Date().toISOString(),
      });
      setSavedItems(loadSavedImages());
    }
  };

  const handleDownload = (url: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `postpulse_gallery_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Combine items
  interface DisplayAsset {
    id: string;
    url: string;
    prompt: string;
    category?: string;
    date: string;
    dimensions: string;
    job?: JobResponse;
  }

  const allAssets: DisplayAsset[] = [];

  // Add history jobs
  historyJobs.forEach((j) => {
    const urls = j.image_urls || [];
    urls.forEach((u, idx) => {
      allAssets.push({
        id: `${j.id}-${idx}`,
        url: u,
        prompt: j.request.prompt,
        category: j.campaign_name || "Creative Asset",
        date: new Date(j.created_at).toLocaleDateString(),
        dimensions: `${j.request.width}×${j.request.height}`,
        job: j,
      });
    });
  });

  // Filter based on favorites or all
  let visibleAssets = allAssets;
  if (filterMode === "favorites") {
    visibleAssets = savedItems.map((s) => ({
      id: s.id,
      url: s.url,
      prompt: s.prompt,
      category: s.category,
      date: new Date(s.savedAt).toLocaleDateString(),
      dimensions: s.dimensions,
    }));
  }

  // Filter by search query
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    visibleAssets = visibleAssets.filter(
      (a) => a.prompt.toLowerCase().includes(q) || (a.category && a.category.toLowerCase().includes(q))
    );
  }

  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header-banner">
        <div className="banner-left">
          <div className="banner-badge-row">
            <span className="badge-pill">🖼️ CREATIVE ARCHIVE</span>
            <span className="badge-pill-outline">{visibleAssets.length} Assets Available</span>
          </div>
          <h1 className="view-page-title">
            {filterMode === "favorites" ? "Saved Favorites Gallery" : "Generation History & Gallery"}
          </h1>
          <p className="view-page-desc">
            Search, download, favorite, and reuse prompts from your personal commercial creative library.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="gallery-toolbar-row">
          <div className="filter-tab-switch">
            <button
              type="button"
              className={`filter-switch-btn ${filterMode === "all" ? "active" : ""}`}
              onClick={() => setFilterMode("all")}
            >
              All Generations ({allAssets.length})
            </button>
            <button
              type="button"
              className={`filter-switch-btn ${filterMode === "favorites" ? "active" : ""}`}
              onClick={() => setFilterMode("favorites")}
            >
              ⭐ Favorites ({savedItems.length})
            </button>
          </div>

          <div className="library-search-box">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by prompt or campaign..."
            />
          </div>
        </div>
      </div>

      {/* Grid of Assets */}
      {visibleAssets.length > 0 ? (
        <div className="gallery-asset-grid">
          {visibleAssets.map((asset) => {
            const isFav = isImageSaved(asset.url);
            return (
              <div key={asset.id} className="gallery-asset-card">
                <div className="asset-media-frame" onClick={() => setSelectedInspectUrl(asset.url)}>
                  <img src={asset.url} alt={asset.prompt} className="asset-img" />
                  <div className="asset-hover-overlay">
                    <button
                      type="button"
                      className="btn-overlay-fav"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(asset.url, asset.prompt, asset.job);
                      }}
                      title={isFav ? "Remove Favorite" : "Save to Favorites"}
                    >
                      {isFav ? "⭐" : "☆"}
                    </button>
                    <span className="hover-inspect-label">🔍 Click to inspect</span>
                  </div>
                </div>

                <div className="asset-card-details">
                  <div className="asset-meta-row">
                    <span className="asset-cat-tag">{asset.category || "Creative Asset"}</span>
                    <span className="asset-dim-tag">{asset.dimensions}</span>
                  </div>
                  <p className="asset-prompt-preview" title={asset.prompt}>
                    {asset.prompt}
                  </p>
                  <div className="asset-actions-footer">
                    <button
                      type="button"
                      className="btn-card-action secondary"
                      onClick={() => handleDownload(asset.url)}
                    >
                      ⬇️ Download
                    </button>
                    <button
                      type="button"
                      className="btn-card-action primary"
                      onClick={() => onReusePrompt(asset.prompt)}
                    >
                      ✨ Reuse Prompt
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-results-box">
          <span>🖼️</span>
          <h4>No images in this collection yet</h4>
          <p>
            {filterMode === "favorites"
              ? "You haven't saved any favorites yet. Click the '☆ Save' button on any generated image to add it here!"
              : "Generate your first social media campaign visual to see it appear in your gallery."}
          </p>
        </div>
      )}

      {/* Inspect Modal */}
      {selectedInspectUrl && (
        <div className="inspect-fullscreen-overlay" onClick={() => setSelectedInspectUrl(null)}>
          <div className="inspect-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Gallery High-Resolution Inspection</span>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setSelectedInspectUrl(null)}
              >
                ✕
              </button>
            </div>
            <div className="modal-image-body">
              <img src={selectedInspectUrl} alt="Inspection view" className="modal-img-full" />
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="action-btn primary"
                onClick={() => handleDownload(selectedInspectUrl)}
              >
                ⬇️ Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
