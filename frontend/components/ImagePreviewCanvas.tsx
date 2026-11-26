"use client";

import React, { useState } from "react";
import { JobResponse } from "../lib/api";
import { saveImageToFavorites, isImageSaved, removeImageFromFavorites } from "../lib/favoritesStorage";
import {
  Download,
  Star,
  Copy,
  Check,
  Wand2,
  RefreshCw,
  Eye,
  InstagramGlyph,
  LinkedInGlyph,
  FacebookGlyph,
  TwitterXGlyph,
} from "./Icons";

interface ImagePreviewCanvasProps {
  job: JobResponse | null;
  busy: boolean;
  onRegenerate?: () => void;
  onEditPrompt?: (prompt: string) => void;
}

export function ImagePreviewCanvas({
  job,
  busy,
  onRegenerate,
  onEditPrompt,
}: ImagePreviewCanvasProps) {
  // Multi-variation index
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [activePlatformTab, setActivePlatformTab] = useState<"instagram" | "linkedin" | "facebook" | "twitter">("instagram");
  const [activeCaptionTone, setActiveCaptionTone] = useState<"engaging" | "short" | "professional" | "emotional">("engaging");
  const [copiedState, setCopiedState] = useState<string | null>(null);
  const [inspectModalOpen, setInspectModalOpen] = useState<boolean>(false);
  const [isSavedFavorite, setIsSavedFavorite] = useState<boolean>(false);

  const images = job?.image_urls || [];
  const currentImageUrl = images[selectedImageIndex] || images[0] || null;

  // Sync favorite state
  React.useEffect(() => {
    if (currentImageUrl) {
      setIsSavedFavorite(isImageSaved(currentImageUrl));
    }
  }, [currentImageUrl]);

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedState(label);
    setTimeout(() => setCopiedState(null), 2500);
  };

  const handleToggleFavorite = () => {
    if (!currentImageUrl || !job) return;
    if (isSavedFavorite) {
      removeImageFromFavorites(currentImageUrl);
      setIsSavedFavorite(false);
    } else {
      saveImageToFavorites({
        id: `${job.id}-${selectedImageIndex}`,
        url: currentImageUrl,
        prompt: job.request.prompt,
        category: job.campaign_name || "Commercial",
        subcategory: job.request.creative_style || "Studio",
        style: job.request.creative_style || "Photorealistic",
        platform: activePlatformTab,
        dimensions: `${job.request.width}x${job.request.height}`,
        caption: job.caption || undefined,
        hashtags: job.hashtags || undefined,
        savedAt: new Date().toISOString(),
      });
      setIsSavedFavorite(true);
    }
  };

  const handleDownload = () => {
    if (!currentImageUrl) return;
    const a = document.createElement("a");
    a.href = currentImageUrl;
    a.download = `postpulse_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Tone caption helper
  const getToneCaption = () => {
    if (!job) return "";
    const base = job.caption || "Crafted with precision for modern creators.";
    const cta = job.cta ? `\n\n👉 ${job.cta}` : "";

    switch (activeCaptionTone) {
      case "short":
        return `${base.split(".")[0]}. ✨${cta}`;
      case "professional":
        return `At ${job.request.brand_name || "Metrova"}, we architect category-defining experiences.\n\n${base}${cta}`;
      case "emotional":
        return `Built for those who pour their heart into their craft. ❤️\n\n${base}${cta}`;
      case "engaging":
      default:
        return `${base}${cta}`;
    }
  };

  return (
    <div className="preview-canvas-container">
      {/* 1. TOP HEADER & METADATA */}
      <div className="preview-header-card">
        <div className="header-meta-left">
          <div className="meta-badge-row">
            <span className="live-status-pill">
              {busy ? "⚡ GENERATING..." : job ? "✓ READY FOR REVIEW" : "CANVAS READY"}
            </span>
            {job && (
              <span className="meta-dim-tag">
                {job.request.width}×{job.request.height}px • {images.length} Asset{images.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <h2 className="preview-title">
            {job?.campaign_name || "AI Social Creative Canvas"}
          </h2>
        </div>

        {/* Action Buttons Toolbar */}
        {job && currentImageUrl && (
          <div className="preview-actions-bar">
            <button
              type="button"
              className="action-btn secondary"
              onClick={handleToggleFavorite}
              title="Save to Personal Gallery"
            >
              <Star size={14} color={isSavedFavorite ? "#ca8a04" : "#64748b"} />
              <span>{isSavedFavorite ? "Saved" : "Save"}</span>
            </button>

            <button
              type="button"
              className="action-btn secondary"
              onClick={() => handleCopyText(job.request.prompt, "prompt")}
            >
              {copiedState === "prompt" ? <Check size={14} color="#16a34a" /> : <Copy size={14} color="#64748b" />}
              <span>{copiedState === "prompt" ? "Copied" : "Prompt"}</span>
            </button>

            {onEditPrompt && (
              <button
                type="button"
                className="action-btn secondary"
                onClick={() => onEditPrompt(job.request.prompt)}
              >
                <Wand2 size={14} color="#ea580c" />
                <span>Edit</span>
              </button>
            )}

            {onRegenerate && (
              <button
                type="button"
                className="action-btn secondary"
                onClick={onRegenerate}
                disabled={busy}
              >
                <RefreshCw size={14} color="#64748b" />
                <span>Reroll</span>
              </button>
            )}

            <button
              type="button"
              className="action-btn primary"
              onClick={handleDownload}
            >
              <Download size={14} color="#ffffff" />
              <span>Download PNG</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. MAIN IMAGE DISPLAY & LOADING SKELETON */}
      <div className="canvas-display-viewport">
        {busy ? (
          <div className="generation-skeleton-box">
            <div className="skeleton-spinner-halo">
              <span className="spinner-large" />
            </div>
            <h4 className="skeleton-title">Synthesizing Studio Visual...</h4>
            <p className="skeleton-desc">
              Running multi-stage neural diffusion via FLUX.1. Watermark-free 8K output.
            </p>
            <div className="skeleton-progress-bar">
              <div className="skeleton-progress-fill" />
            </div>
          </div>
        ) : currentImageUrl ? (
          <div className="image-hero-frame">
            <img
              src={currentImageUrl}
              alt={job?.request.prompt || "Generated Social Creative"}
              className="image-hero-asset"
              onClick={() => setInspectModalOpen(true)}
            />
            <button
              type="button"
              className="btn-inspect-overlay"
              onClick={() => setInspectModalOpen(true)}
            >
              <Eye size={14} />
              <span>Inspect High-Res</span>
            </button>
          </div>
        ) : (
          <div className="empty-canvas-state">
            <div className="empty-icon-wrap">
              <Wand2 size={24} color="#ea580c" />
            </div>
            <h4 className="empty-title">Your Studio Canvas is Ready</h4>
            <p className="empty-desc">
              Select a content topic on the left or customize your prompt, then click <strong>Generate High-Resolution Image</strong> to synthesize your social asset.
            </p>
          </div>
        )}
      </div>

      {/* 3. MULTI-VARIATION THUMBNAILS (when > 1 image) */}
      {images.length > 1 && (
        <div className="variations-thumbnail-strip">
          <span className="var-strip-label">Image Variations:</span>
          <div className="var-thumbs-row">
            {images.map((url, idx) => (
              <button
                key={idx}
                type="button"
                className={`thumb-btn ${selectedImageIndex === idx ? "active" : ""}`}
                onClick={() => setSelectedImageIndex(idx)}
              >
                <img src={url} alt={`Variation ${idx + 1}`} className="thumb-img" />
                <span className="thumb-badge">Var {idx + 1}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. SOCIAL MEDIA PLATFORM MOCKUP PREVIEW */}
      {job && currentImageUrl && (
        <div className="social-mockup-card">
          <div className="mockup-tabs-row">
            <span className="mockup-label">Live Platform Mockup:</span>
            <div className="mockup-tab-pills">
              {(["instagram", "linkedin", "facebook", "twitter"] as const).map((platform) => (
                <button
                  key={platform}
                  type="button"
                  className={`mockup-tab-btn ${activePlatformTab === platform ? "active" : ""}`}
                  onClick={() => setActivePlatformTab(platform)}
                >
                  {platform === "instagram" && "📸 Instagram"}
                  {platform === "linkedin" && "💼 LinkedIn"}
                  {platform === "facebook" && "👥 Facebook"}
                  {platform === "twitter" && "🐦 X / Twitter"}
                </button>
              ))}
            </div>
          </div>

          {/* Social Post Feed Card */}
          <div className="social-feed-chrome">
            {/* Header */}
            <div className="chrome-header">
              <div className="chrome-user-info">
                <div className="chrome-avatar">
                  <span>M</span>
                </div>
                <div>
                  <div className="chrome-username-row">
                    <span className="chrome-username">
                      {job.request.brand_name?.toLowerCase().replace(/\s+/g, ".") || "metrova.ai"}
                    </span>
                    <span className="chrome-verified-badge">✓</span>
                  </div>
                  <span className="chrome-meta-sub">Sponsored • Just now</span>
                </div>
              </div>
              <span className="chrome-dots">•••</span>
            </div>

            {/* Image in Feed */}
            <div className="chrome-image-container">
              <img src={currentImageUrl} alt="Post creative" className="chrome-image" />
            </div>

            {/* Interaction Bar */}
            <div className="chrome-interaction-bar">
              <div className="chrome-action-icons">
                <span>❤️ 2,840</span>
                <span>💬 142</span>
                <span>🔄 385</span>
              </div>
              <span>🔖</span>
            </div>

            {/* Feed Caption */}
            <div className="chrome-caption-box">
              <span className="chrome-bold-brand">
                {job.request.brand_name?.toLowerCase().replace(/\s+/g, ".") || "metrova.ai"}
              </span>{" "}
              <span className="chrome-caption-text">{getToneCaption()}</span>
              {job.hashtags && (
                <div className="chrome-hashtags-text">{job.hashtags}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. CONTEXT-AWARE 4-TONE CAPTIONS & HASHTAGS */}
      {job && (
        <div className="caption-generator-card">
          <div className="caption-header-row">
            <div>
              <h3 className="card-title">Social Media Caption & Hashtag Suite</h3>
              <p className="card-desc">Calibrated tones for high engagement and one-click copy.</p>
            </div>
            <div className="tone-selector-pills">
              {(["engaging", "short", "professional", "emotional"] as const).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  className={`tone-pill-btn ${activeCaptionTone === tone ? "active" : ""}`}
                  onClick={() => setActiveCaptionTone(tone)}
                >
                  {tone === "engaging" && "🌟 Engaging"}
                  {tone === "short" && "⚡ Short"}
                  {tone === "professional" && "💼 Professional"}
                  {tone === "emotional" && "❤️ Emotional"}
                </button>
              ))}
            </div>
          </div>

          {/* Caption Box */}
          <div className="caption-display-area">
            <p className="caption-text-body">{getToneCaption()}</p>
            <div className="caption-actions-row">
              <button
                type="button"
                className="btn-copy-chip"
                onClick={() => handleCopyText(getToneCaption(), "caption")}
              >
                {copiedState === "caption" ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                <span>{copiedState === "caption" ? "Copied" : "Copy Caption"}</span>
              </button>
            </div>
          </div>

          {/* Hashtags Bar */}
          {job.hashtags && (
            <div className="hashtags-display-area">
              <label className="input-label-sm">Curated High-Reach Hashtags:</label>
              <div className="hashtags-flex-row">
                <span className="hashtags-text-inline">{job.hashtags}</span>
                <button
                  type="button"
                  className="btn-copy-chip"
                  onClick={() => handleCopyText(job.hashtags || "", "hashtags")}
                >
                  {copiedState === "hashtags" ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                  <span>{copiedState === "hashtags" ? "Copied" : "Copy Tags"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. INSPECT FULLSCREEN MODAL */}
      {inspectModalOpen && currentImageUrl && (
        <div className="inspect-fullscreen-overlay" onClick={() => setInspectModalOpen(false)}>
          <div className="inspect-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Studio High-Resolution Inspection</span>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setInspectModalOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-image-body">
              <img src={currentImageUrl} alt="Full resolution inspect" className="modal-img-full" />
            </div>
            <div className="modal-footer">
              <span className="modal-meta-info">1024×1024px • 8K Commercial Diffusion</span>
              <button type="button" className="action-btn primary" onClick={handleDownload}>
                ⬇️ Download 1024px PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
