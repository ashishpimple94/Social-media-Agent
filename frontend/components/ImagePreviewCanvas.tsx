"use client";

import React, { useState } from "react";
import { LiquidHeart } from "./LiquidHeart";
import { usePillGlide } from "../hooks/useWorkspaceMotion";
import { JobResponse } from "../lib/api";
import { generatedCaption, type ApprovalSelection, type CaptionTone } from "../lib/approvalCaption";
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
  Heart,
  MessageCircle,
  Send,
  Repeat,
  ThumbsUp,
  Bookmark,
  MoreHorizontal,
  Globe,
  X,
  Smartphone,
  Sparkles,
  Zap,
  Briefcase,
} from "./Icons";

interface ImagePreviewCanvasProps {
  job: JobResponse | null;
  busy: boolean;
  onRegenerate?: () => void;
  onEditPrompt?: (prompt: string) => void;
  onApprovalSelectionChange?: (selection: ApprovalSelection) => void;
}

export function ImagePreviewCanvas({
  job,
  busy,
  onRegenerate,
  onEditPrompt,
  onApprovalSelectionChange,
}: ImagePreviewCanvasProps) {
  // Multi-variation index
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [activeViewTab, setActiveViewTab] = useState<"image" | "instagram" | "linkedin" | "facebook" | "twitter">("image");
  const pillRef = usePillGlide(activeViewTab);
  const [activePlatformTab, setActivePlatformTab] = useState<"instagram" | "linkedin" | "facebook" | "twitter">("facebook");
  const [activeCaptionTone, setActiveCaptionTone] = useState<CaptionTone>("engaging");
  const [copiedState, setCopiedState] = useState<string | null>(null);
  const [inspectModalOpen, setInspectModalOpen] = useState<boolean>(false);
  const [isSavedFavorite, setIsSavedFavorite] = useState<boolean>(false);

  // Interactive social mockup states
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [customComment, setCustomComment] = useState<string>("");
  const [igComments, setIgComments] = useState<Array<{ user: string; text: string }>>([
    { user: "design.lead", text: "The lighting and art direction on this are next level! 🔥" },
    { user: "marketing_pro", text: "Clean composition, this will perform exceptionally well 👏" },
  ]);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customComment.trim()) return;
    setIgComments((prev) => [
      ...prev,
      { user: "you", text: customComment.trim() },
    ]);
    setCustomComment("");
  };

  const handleSelectViewTab = (tab: "image" | "instagram" | "linkedin" | "facebook" | "twitter") => {
    setActiveViewTab(tab);
    if (tab !== "image") {
      setActivePlatformTab(tab);
    }
  };

  const handleSelectPlatform = (platform: "instagram" | "linkedin" | "facebook" | "twitter") => {
    setActivePlatformTab(platform);
    setActiveViewTab(platform);
  };

  // Auto-switch to image tab during active generation
  React.useEffect(() => {
    if (busy) {
      setActiveViewTab("image");
    }
  }, [busy]);

  const images = job?.image_urls || [];
  const currentImageUrl = images[selectedImageIndex] || images[0] || null;
  const currentImageIndex = images[selectedImageIndex] ? selectedImageIndex : 0;
  React.useEffect(() => {
    if (job?.status === "done" && currentImageUrl) onApprovalSelectionChange?.({ jobId: job.id, imageIndex: currentImageIndex, tone: activeCaptionTone });
  }, [job?.id, job?.status, currentImageUrl, currentImageIndex, activeCaptionTone, onApprovalSelectionChange]);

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

  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleDownload = async (format: "png" | "jpg" = "png") => {
    if (!currentImageUrl) return;
    setDownloading(true);
    try {
      const response = await fetch(currentImageUrl);
      const blob = await response.blob();

      let finalBlob = blob;
      if (format === "jpg") {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = currentImageUrl;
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
      const sanitizedTopic = job?.campaign_name
        ? job.campaign_name.toLowerCase().replace(/[^a-z0-9]/g, "_")
        : "commercial_creative";
      a.download = `zorvyn_${sanitizedTopic}_${Date.now()}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2200);
    } catch (err) {
      console.warn("Direct blob download failed, falling back to direct anchor:", err);
      const a = document.createElement("a");
      a.href = currentImageUrl;
      a.download = `zorvyn_${Date.now()}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(false);
    }
  };

  // Tone caption helper
  const getToneCaption = () => {
    if (!job) {
      switch (activeCaptionTone) {
        case "short":
          return "Savor every bite. Handcrafted gourmet flavors, crafted for modern palates. ✨\n\n👉 Reserve your table today.";
        case "professional":
          return "At Zorvyn Studio, we architect category-defining culinary and commercial experiences. High-precision art direction meets seamless execution.\n\n👉 Discover reservation availability.";
        case "emotional":
          return "Food is more than a meal—it's a shared memory, a warmth of home, and passion on a plate. ❤️\n\n👉 Join our table this evening.";
        case "engaging":
        default:
          return "Savor every bite. Handcrafted gourmet flavors, locally sourced ingredients, and culinary perfection crafted for modern palates.\n\n👉 Reserve your table today via the link in bio.";
      }
    }
    return generatedCaption(job, activeCaptionTone);
  };

  return (
    <div className="preview-canvas-container">
      {/* 1. TOP HEADER & METADATA */}
      <div className="preview-header-card">
        <div className="header-meta-left">
          <div className="meta-badge-row">
            <span className="live-status-pill" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              {busy ? (
                <>
                  <Zap size={12} className="spin-slow" />
                  <span>GENERATING...</span>
                </>
              ) : job ? (
                <>
                  <Check size={12} />
                  <span>READY FOR REVIEW</span>
                </>
              ) : (
                <span>CANVAS READY</span>
              )}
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

        {/* Master View Switcher: Generate Image | Facebook View | Instagram View | LinkedIn View | X View */}
        <div className="master-view-switcher-bar workspace-pill-glide" ref={pillRef} role="tablist" aria-label="Social Mockup & Image Views">
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "image"}
            className={`master-view-tab-btn ${activeViewTab === "image" ? "active image" : ""}`}
            onClick={() => handleSelectViewTab("image")}
            title="View Raw 8K Generated Image Canvas"
          >
            <Eye size={14} />
            <span>Generate Image</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "facebook"}
            className={`master-view-tab-btn ${activeViewTab === "facebook" ? "active facebook" : ""}`}
            onClick={() => handleSelectViewTab("facebook")}
            title="View Facebook Feed Mockup"
          >
            <FacebookGlyph size={15} />
            <span>Facebook View</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "instagram"}
            className={`master-view-tab-btn ${activeViewTab === "instagram" ? "active instagram" : ""}`}
            onClick={() => handleSelectViewTab("instagram")}
            title="View Instagram Feed Mockup"
          >
            <InstagramGlyph size={15} />
            <span>Instagram View</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "linkedin"}
            className={`master-view-tab-btn ${activeViewTab === "linkedin" ? "active linkedin" : ""}`}
            onClick={() => handleSelectViewTab("linkedin")}
            title="View LinkedIn Post Mockup"
          >
            <LinkedInGlyph size={15} />
            <span>LinkedIn View</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "twitter"}
            className={`master-view-tab-btn ${activeViewTab === "twitter" ? "active twitter" : ""}`}
            onClick={() => handleSelectViewTab("twitter")}
            title="View X / Twitter Feed Mockup"
          >
            <TwitterXGlyph size={13} />
            <span>X (Twitter) View</span>
          </button>
        </div>

        {/* Action Buttons Toolbar */}
        {job && currentImageUrl && (
          <div className="preview-actions-bar">
            <button
              type="button"
              className="action-btn secondary workspace-liquid-heart"
              aria-pressed={isSavedFavorite}
              onClick={handleToggleFavorite}
              title="Save to Personal Gallery"
            >
              <LiquidHeart saved={isSavedFavorite} />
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
              className={`action-btn primary ${downloadSuccess ? "success" : ""}`}
              onClick={() => handleDownload("png")}
              disabled={downloading}
              title="Download Lossless 8K PNG"
            >
              {downloading ? (
                <span className="spinner-icon-sm" />
              ) : downloadSuccess ? (
                <Check size={14} color="#ffffff" />
              ) : (
                <Download size={14} color="#ffffff" />
              )}
              <span>{downloadSuccess ? "Downloaded ✓" : downloading ? "Saving..." : "Download 8K PNG"}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. MAIN VIEWPORT SWITCHER: RAW 8K IMAGE CANVAS vs SOCIAL MEDIA FEED SIMULATOR */}
      {activeViewTab === "image" ? (
        <>
          <div className="canvas-display-viewport" id="studio-canvas-section">
            {busy ? (
              <div className="generation-skeleton-box workspace-generation-skeleton" role="status" aria-live="polite">
                <div className="skeleton-spinner-halo">
                  <span className="spinner-large" />
                </div>
                <h4 className="skeleton-title">Synthesizing Studio Visual...</h4>
                <p className="skeleton-desc">
                  Generating your draft. The image will appear here when it is ready.
                </p>
                <div className="skeleton-progress-bar">
                  <div className="skeleton-progress-fill" />
                </div>
              </div>
            ) : currentImageUrl ? (
              <div className="image-hero-frame workspace-image-handoff" key={currentImageUrl}>
                <img
                  src={currentImageUrl}
                  alt={job?.request.prompt || "Generated Social Creative"}
                  className="image-hero-asset"
                  decoding="async"
                  fetchPriority="high"
                  onLoad={(e) => (e.target as HTMLImageElement).classList.add("loaded")}
                  onError={(e) => { e.currentTarget.classList.add("image-unavailable"); e.currentTarget.parentElement?.classList.add("image-unavailable-frame"); }}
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
                    <img src={url} alt={`Variation ${idx + 1}`} className="thumb-img" loading="lazy" decoding="async" />
                    <span className="thumb-badge">Var {idx + 1}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* QUICK SOCIAL PREVIEW BAR */}
          <div className="social-view-quick-bar">
            <span className="quick-bar-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <Zap size={13} style={{ color: "var(--accent)" }} />
              <span>Switch to Platform Feed Mockups:</span>
            </span>
            <div className="quick-bar-buttons">
              <button
                type="button"
                className="quick-pill-btn facebook"
                onClick={() => handleSelectViewTab("facebook")}
                title="View on Facebook"
              >
                <FacebookGlyph size={14} />
                <span>Facebook View</span>
              </button>
              <button
                type="button"
                className="quick-pill-btn instagram"
                onClick={() => handleSelectViewTab("instagram")}
                title="View on Instagram"
              >
                <InstagramGlyph size={14} />
                <span>Instagram View</span>
              </button>
              <button
                type="button"
                className="quick-pill-btn linkedin"
                onClick={() => handleSelectViewTab("linkedin")}
                title="View on LinkedIn"
              >
                <LinkedInGlyph size={14} />
                <span>LinkedIn View</span>
              </button>
              <button
                type="button"
                className="quick-pill-btn twitter"
                onClick={() => handleSelectViewTab("twitter")}
                title="View on X (Twitter)"
              >
                <TwitterXGlyph size={12} />
                <span>X (Twitter) View</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        /* SOCIAL MEDIA PLATFORM MOCKUP PREVIEW */
        <div key={activeViewTab} className="social-mockup-scroll-frame" id="review-mockup-section">
          {(() => {
            const brandName = job?.request?.brand_name?.trim() || "Zorvyn AI";
            const brandHandle = brandName.toLowerCase().replace(/[^a-z0-9]/g, ".");
            const brandInitial = brandName.charAt(0).toUpperCase();
            const captionText = getToneCaption();
            const displayImage = currentImageUrl || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80";
            const hashtagsDisplay = (job ? (job.hashtags || "") : "#FoodieGram #GourmetFood #CommercialPhotography #TrendingNow #ZorvynAI");

            return (
              <div className="platform-feed-wrapper">
                {/* Visual Viewport Header Strip */}
                <div className="mockup-header-strip">
                  <div className="mockup-header-title">
                    <span className="mockup-live-dot" />
                    <span className="mockup-platform-name">
                      {activePlatformTab === "instagram" && "Instagram Feed"}
                      {activePlatformTab === "facebook" && "Facebook Feed"}
                      {activePlatformTab === "linkedin" && "LinkedIn Feed"}
                      {activePlatformTab === "twitter" && "X Feed"}
                    </span>
                    <div className="mockup-tone-pills">
                      {(["engaging", "short", "professional", "emotional"] as const).map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          className={`mockup-tone-btn ${activeCaptionTone === tone ? "active" : ""}`}
                          onClick={() => setActiveCaptionTone(tone)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          {tone === "engaging" && <><Sparkles size={11} /><span>Engaging</span></>}
                          {tone === "short" && <><Zap size={11} /><span>Short</span></>}
                          {tone === "professional" && <><Briefcase size={11} /><span>Pro</span></>}
                          {tone === "emotional" && <><Heart size={11} /><span>Emotion</span></>}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    <button
                      type="button"
                      className="btn-back-to-canvas"
                      onClick={() => handleCopyText(captionText, "caption")}
                      title="Copy Caption"
                    >
                      {copiedState === "caption" ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
                      <span>{copiedState === "caption" ? "Copied" : "Copy Caption"}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-back-to-canvas"
                      onClick={() => handleSelectViewTab("image")}
                      title="Return to Raw 8K Image View"
                    >
                      <Eye size={12} />
                      <span>8K Canvas</span>
                    </button>
                  </div>
                </div>

                {/* PLATFORM 1: INSTAGRAM FEED MOCKUP */}
                {activePlatformTab === "instagram" && (
                  <div className="social-feed-chrome ig-chrome">
                    {/* IG Top User Header */}
                    <div className="ig-header">
                      <div className="ig-user-left">
                        <div className="ig-story-ring">
                          <div className="ig-avatar">
                            <span>{brandInitial}</span>
                          </div>
                        </div>
                        <div>
                          <div className="ig-username-line">
                            <span className="ig-username">{brandHandle}</span>
                            <span className="ig-verified-badge">✓</span>
                          </div>
                          <span className="ig-location-sub">Sponsored • Original audio</span>
                        </div>
                      </div>
                      <button type="button" className="ig-icon-btn" title="Options">
                        <MoreHorizontal size={16} color="#262626" />
                      </button>
                    </div>

                    {/* IG Creative Asset Image */}
                    <div className="chrome-image-container">
                      <img src={displayImage} alt="Instagram Post" className="chrome-image" loading="lazy" decoding="async" />
                    </div>

                    {/* IG Interactive Action Bar (Like, Comment, Share, Save) */}
                    <div className="ig-action-bar">
                      <div className="ig-action-left">
                        <button
                          type="button"
                          className={`ig-icon-btn ${isLiked ? "liked" : ""}`}
                          onClick={() => setIsLiked(!isLiked)}
                          title={isLiked ? "Unlike post" : "Like post"}
                        >
                          <Heart
                            size={18}
                            color={isLiked ? "#ef4444" : "#0f172a"}
                            fill={isLiked ? "#ef4444" : "none"}
                          />
                        </button>
                        <button type="button" className="ig-icon-btn" title="Comment">
                          <MessageCircle size={18} color="#0f172a" />
                        </button>
                        <button type="button" className="ig-icon-btn" title="Share post">
                          <Send size={17} color="#0f172a" />
                        </button>
                      </div>
                      <button type="button" className="ig-icon-btn" title="Save to collection">
                        <Bookmark size={18} color="#0f172a" />
                      </button>
                    </div>

                    {/* IG Likes Count */}
                    <div className="ig-likes-row">
                      Liked by <span className="ig-bold">design.lead</span> and{" "}
                      <span className="ig-bold">{3428 + (isLiked ? 1 : 0)} others</span>
                    </div>

                    {/* IG Caption Body */}
                    <div className="ig-caption-body">
                      <span className="ig-bold">{brandHandle}</span>{" "}
                      <span className="ig-caption-text">{captionText}</span>
                      {hashtagsDisplay && <div className="ig-hashtags">{hashtagsDisplay}</div>}
                    </div>

                    {/* IG Comments Section */}
                    <div className="ig-comments-section">
                      <span className="ig-view-comments">View all {148 + igComments.length - 2} comments</span>
                      <div className="ig-comments-list">
                        {igComments.slice(-1).map((c, i) => (
                          <div key={i} className="ig-comment-item">
                            <span className="ig-bold">{c.user}</span> <span className="ig-comment-text">{c.text}</span>
                          </div>
                        ))}
                      </div>
                      <span className="ig-timestamp">2 HOURS AGO</span>
                    </div>

                    {/* Interactive Add a Comment Input */}
                    <form onSubmit={handleAddComment} className="ig-add-comment-row">
                      <input
                        type="text"
                        className="ig-comment-input"
                        placeholder="Add a comment as your brand..."
                        value={customComment}
                        onChange={(e) => setCustomComment(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="ig-post-comment-btn"
                        disabled={!customComment.trim()}
                      >
                        Post
                      </button>
                    </form>
                  </div>
                )}

                  {/* PLATFORM 2: LINKEDIN FEED MOCKUP */}
                  {activePlatformTab === "linkedin" && (
                    <div className="social-feed-chrome li-chrome">
                      <div className="li-header">
                        <div className="li-user-left">
                          <div className="li-avatar">
                            <span>{brandInitial}</span>
                          </div>
                          <div className="li-user-meta">
                            <div className="li-name-line">
                              <span className="li-name">{brandName}</span>
                              <span className="li-degree">• 1st</span>
                            </div>
                            <span className="li-headline">Autonomous AI Creative Suite • 42,980 followers</span>
                            <span className="li-time-line">Just now • <Globe size={11} color="#64748b" /></span>
                          </div>
                        </div>
                        <div className="li-header-right">
                          <button type="button" className="li-follow-btn">+ Follow</button>
                          <MoreHorizontal size={18} color="#64748b" />
                        </div>
                      </div>

                      <div className="li-post-text">
                        {captionText}
                        {hashtagsDisplay && <div className="li-hashtags">{hashtagsDisplay}</div>}
                      </div>

                      <div className="chrome-image-container li-image-box">
                        <img src={displayImage} alt="LinkedIn Post" className="chrome-image" loading="lazy" decoding="async" />
                      </div>

                      <div className="li-social-counts">
                        <div className="li-reactions-cluster">
                          <span className="li-reaction-icon li-blue" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                            <ThumbsUp size={10} fill="#0a66c2" color="#0a66c2" />
                          </span>
                          <span className="li-reaction-icon li-green" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                            <Sparkles size={10} fill="#16a34a" color="#16a34a" />
                          </span>
                          <span className="li-reaction-icon li-red" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                            <Heart size={10} fill="#dc2626" color="#dc2626" />
                          </span>
                          <span className="li-count-text">482</span>
                        </div>
                        <span className="li-meta-counts">38 comments • 19 reposts</span>
                      </div>

                      <div className="li-actions-bar">
                        <button type="button" className="li-action-btn"><ThumbsUp size={16} /><span>Like</span></button>
                        <button type="button" className="li-action-btn"><MessageCircle size={16} /><span>Comment</span></button>
                        <button type="button" className="li-action-btn"><Repeat size={16} /><span>Repost</span></button>
                        <button type="button" className="li-action-btn"><Send size={16} /><span>Send</span></button>
                      </div>
                    </div>
                  )}

                  {/* PLATFORM 3: FACEBOOK FEED MOCKUP */}
                  {activePlatformTab === "facebook" && (
                    <div className="social-feed-chrome fb-chrome">
                      <div className="fb-header">
                        <div className="fb-user-left">
                          <div className="fb-avatar">
                            <span>{brandInitial}</span>
                          </div>
                          <div>
                            <div className="fb-name-row">
                              <span className="fb-name">{brandName}</span>
                            </div>
                            <span className="fb-time-row">Sponsored • <Globe size={11} color="#64748b" /></span>
                          </div>
                        </div>
                        <MoreHorizontal size={18} color="#64748b" />
                      </div>

                      <div className="fb-post-text">
                        {captionText}
                        {hashtagsDisplay && <div className="fb-hashtags">{hashtagsDisplay}</div>}
                      </div>

                      <div className="chrome-image-container">
                        <img src={displayImage} alt="Facebook Post" className="chrome-image" loading="lazy" decoding="async" />
                      </div>

                      <div className="fb-cta-banner">
                        <div className="fb-cta-text-wrap">
                          <span className="fb-domain">ZORVYN AI</span>
                          <div className="fb-cta-title">Autonomous AI Creative Studio</div>
                        </div>
                        <button type="button" className="fb-cta-btn">Learn More</button>
                      </div>

                      <div className="fb-counts-row">
                        <div className="fb-reactions">
                          <span className="fb-thumb-circle" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                            <ThumbsUp size={10} fill="#ffffff" color="#ffffff" />
                          </span>
                          <span className="fb-heart-circle" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                            <Heart size={10} fill="#ffffff" color="#ffffff" />
                          </span>
                          <span className="fb-count-label">1.4K</span>
                        </div>
                        <span className="fb-meta-label">94 Comments • 42 Shares</span>
                      </div>

                      <div className="fb-actions-bar">
                        <button type="button" className="fb-action-btn"><ThumbsUp size={16} /><span>Like</span></button>
                        <button type="button" className="fb-action-btn"><MessageCircle size={16} /><span>Comment</span></button>
                        <button type="button" className="fb-action-btn"><Send size={16} /><span>Share</span></button>
                      </div>
                    </div>
                  )}

                  {/* PLATFORM 4: X / TWITTER FEED MOCKUP */}
                  {activePlatformTab === "twitter" && (
                    <div className="social-feed-chrome tw-chrome">
                      <div className="tw-feed-layout">
                        <div className="tw-left-col">
                          <div className="tw-avatar">
                            <span>{brandInitial}</span>
                          </div>
                        </div>
                        <div className="tw-right-col">
                          <div className="tw-author-line">
                            <div className="tw-author-meta">
                              <span className="tw-display-name">{brandName}</span>
                              <span className="tw-verified-badge">✓</span>
                              <span className="tw-handle">@{brandHandle.replace(/\./g, "")}</span>
                              <span className="tw-dot">•</span>
                              <span className="tw-time">12m</span>
                            </div>
                            <TwitterXGlyph size={14} color="#64748b" />
                          </div>

                          <div className="tw-tweet-text">
                            {captionText}
                            {hashtagsDisplay && <div className="tw-hashtags">{hashtagsDisplay}</div>}
                          </div>

                          <div className="tw-media-box">
                            <img src={displayImage} alt="X Post" className="chrome-image" loading="lazy" decoding="async" />
                          </div>

                          <div className="tw-metrics-bar">
                            <div className="tw-metric-item" title="Reply"><MessageCircle size={15} /><span>84</span></div>
                            <div className="tw-metric-item" title="Repost"><Repeat size={15} /><span>293</span></div>
                            <div className="tw-metric-item" title="Like"><Heart size={15} /><span>1.8K</span></div>
                            <div className="tw-metric-item" title="Bookmark"><Bookmark size={15} /><span>142</span></div>
                            <div className="tw-metric-item" title="Share"><Send size={15} /></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* 4. CONTEXT-AWARE 4-TONE CAPTIONS & HASHTAGS (FOR RAW 8K IMAGE CANVAS) */}
        {activeViewTab === "image" && (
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
                    style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                  >
                    {tone === "engaging" && <><Sparkles size={11} /><span>Engaging</span></>}
                    {tone === "short" && <><Zap size={11} /><span>Short</span></>}
                    {tone === "professional" && <><Briefcase size={11} /><span>Professional</span></>}
                    {tone === "emotional" && <><Heart size={11} /><span>Emotional</span></>}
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
            <div className="hashtags-display-area">
              <label className="input-label-sm">Curated High-Reach Hashtags:</label>
              <div className="hashtags-flex-row">
                <span className="hashtags-text-inline">
                  {(job ? (job.hashtags || "") : "#FoodieGram #GourmetFood #CommercialPhotography #TrendingNow #ZorvynAI")}
                </span>
                <button
                  type="button"
                  className="btn-copy-chip"
                  onClick={() =>
                    handleCopyText(
                      (job ? (job.hashtags || "") : "#FoodieGram #GourmetFood #CommercialPhotography #TrendingNow #ZorvynAI"),
                      "hashtags"
                    )
                  }
                >
                  {copiedState === "hashtags" ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                  <span>{copiedState === "hashtags" ? "Copied" : "Copy Tags"}</span>
                </button>
              </div>
            </div>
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
                title="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-image-body">
              <img src={currentImageUrl} alt="Full resolution inspect" className="modal-img-full" decoding="async" />
            </div>
            <div className="modal-footer">
              <span className="modal-meta-info">1024×1024px • 8K Commercial Diffusion</span>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  className="action-btn secondary"
                  onClick={() => handleDownload("jpg")}
                  disabled={downloading}
                  title="Download Web JPG"
                >
                  <Download size={14} />
                  <span>JPG</span>
                </button>
                <button
                  type="button"
                  className={`action-btn primary ${downloadSuccess ? "success" : ""}`}
                  onClick={() => handleDownload("png")}
                  disabled={downloading}
                >
                  {downloadSuccess ? (
                    <>
                      <Check size={14} color="#ffffff" />
                      <span>Saved Successfully ✓</span>
                    </>
                  ) : downloading ? (
                    <>
                      <span className="spinner-icon-sm" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Download size={14} color="#ffffff" />
                      <span>Download 8K PNG</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
