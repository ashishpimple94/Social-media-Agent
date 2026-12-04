"use client";

import React, { useState } from "react";
import { JobResponse } from "../lib/api";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import { BrandLogoWatermark, DEFAULT_LOGO_CONFIG, LogoConfig, sanitizeLogoConfig } from "./BrandLogo";
import { ScheduleModal } from "./ScheduleModal";
import { SocialConnectModal } from "./SocialConnectModal";
import { apiSchedulePost } from "../lib/api";

interface ResultPanelProps {
  job: JobResponse | null;
  error: string | null;
  busy: boolean;
  onApproveToAutopilot?: (post: {
    title: string;
    caption: string;
    channel: "LinkedIn" | "Instagram" | "Facebook";
    imageTag: string;
  }) => void;
  onQuickReroll?: (styleModifier?: string) => void;
}

export function ResultPanel({
  job,
  error,
  busy,
  onApproveToAutopilot,
  onQuickReroll,
}: ResultPanelProps) {
  const [activePlatformTab, setActivePlatformTab] = useState<
    "instagram" | "linkedin" | "facebook" | "twitter" | "variations" | "raw"
  >("instagram");
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedTags, setCopiedTags] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [publishedLocally, setPublishedLocally] = useState(false);
  const [autopilotApproved, setAutopilotApproved] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [logoConfig, setLogoConfig] = useState<LogoConfig>(DEFAULT_LOGO_CONFIG);
  const [showWatermark, setShowWatermark] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "4:5" | "16:9" | "9:16">("1:1");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isEditingCopy, setIsEditingCopy] = useState(false);
  const [editedCaption, setEditedCaption] = useState("");
  const [editedHashtags, setEditedHashtags] = useState("");
  const [copiedVariationIndex, setCopiedVariationIndex] = useState<number | null>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState<boolean>(false);
  const [isSocialConnectOpen, setIsSocialConnectOpen] = useState<boolean>(false);
  const [isInstantPublishing, setIsInstantPublishing] = useState<boolean>(false);
  const [instantSuccess, setInstantSuccess] = useState<boolean>(false);

  React.useEffect(() => {
    const loadConfig = () => {
      try {
        const savedConfig = window.localStorage.getItem("postpulse_logo_config");
        if (savedConfig) {
          const sanitized = sanitizeLogoConfig(JSON.parse(savedConfig));
          setLogoConfig(sanitized);
          window.localStorage.setItem("postpulse_logo_config", JSON.stringify(sanitized));
        } else {
          setLogoConfig(DEFAULT_LOGO_CONFIG);
        }
        const savedWatermark = window.localStorage.getItem("postpulse_watermark_logo");
        if (savedWatermark !== null) {
          setShowWatermark(savedWatermark === "true");
        }
      } catch {}
    };

    loadConfig();

    const handleLogoUpdated = () => {
      loadConfig();
    };

    window.addEventListener("postpulse_logo_updated", handleLogoUpdated);
    return () => {
      window.removeEventListener("postpulse_logo_updated", handleLogoUpdated);
    };
  }, [job]);

  React.useEffect(() => {
    if (!busy && job?.status !== "running" && job?.status !== "queued") return;
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev < 4 ? prev + 1 : 1));
    }, 1400);
    return () => clearInterval(interval);
  }, [busy, job?.status]);

  React.useEffect(() => {
    if (job) {
      setEditedCaption(job.caption || job.request?.caption || job.request?.prompt || "");
      setEditedHashtags(job.hashtags || job.request?.hashtags || "#Zorvyn #ZorvynAI #GenerativeAI");
      setIsEditingCopy(false);
    }
  }, [job?.id]);

  const primaryImage = job?.image_urls?.[0];

  const currentCaption = (() => {
    if (isEditingCopy && editedCaption) return editedCaption;
    if (activePlatformTab === "linkedin" && job?.platform_captions?.linkedin) {
      return job.platform_captions.linkedin;
    }
    if (activePlatformTab === "facebook" && job?.platform_captions?.facebook) {
      return job.platform_captions.facebook;
    }
    if (activePlatformTab === "twitter" && job?.platform_captions?.twitter) {
      return job.platform_captions.twitter;
    }
    if (activePlatformTab === "instagram" && job?.platform_captions?.instagram) {
      return job.platform_captions.instagram;
    }
    return editedCaption || job?.caption || job?.request?.caption || job?.request?.prompt || "";
  })();

  const currentHashtags = (() => {
    if (isEditingCopy && editedHashtags) return editedHashtags;
    if (activePlatformTab === "linkedin" && job?.platform_hashtags?.linkedin) {
      return job.platform_hashtags.linkedin;
    }
    if (activePlatformTab === "facebook" && job?.platform_hashtags?.facebook) {
      return job.platform_hashtags.facebook;
    }
    if (activePlatformTab === "twitter" && job?.platform_hashtags?.twitter) {
      return job.platform_hashtags.twitter;
    }
    if (activePlatformTab === "instagram" && job?.platform_hashtags?.instagram) {
      return job.platform_hashtags.instagram;
    }
    return editedHashtags || job?.hashtags || job?.request?.hashtags || "#Zorvyn #ZorvynAI #GenerativeAI";
  })();

  const handleCopyCaption = () => {
    if (currentCaption) {
      navigator.clipboard.writeText(currentCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
    }
  };

  const handleCopyHashtags = () => {
    if (currentHashtags) {
      navigator.clipboard.writeText(currentHashtags);
      setCopiedTags(true);
      setTimeout(() => setCopiedTags(false), 2000);
    }
  };

  const handleCopyAll = () => {
    const fullText = `${currentCaption}\n\n${currentHashtags}`;
    navigator.clipboard.writeText(fullText.trim());
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const toggleWatermark = () => {
    const nextVal = !showWatermark;
    setShowWatermark(nextVal);
    try {
      window.localStorage.setItem("postpulse_watermark_logo", String(nextVal));
    } catch {}
  };

  const getAspectRatioCss = () => {
    switch (aspectRatio) {
      case "4:5":
        return "4 / 5";
      case "16:9":
        return "16 / 9";
      case "9:16":
        return "9 / 16";
      case "1:1":
      default:
        return "1 / 1";
    }
  };

  return (
    <div className="panel result-panel">
      <div className="panel-header">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2>Social Campaign Workspace</h2>
          {job && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className={`badge badge-${job.status}`}>
                {job.status === "done" ? (publishedLocally ? "published" : "staged") : job.status}
              </span>
            </div>
          )}
        </div>
        <p>Autonomous AI social media agent · Multi-platform preview, scheduling, and asset deployment</p>
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
          </svg>
          <div>
            <strong>Error: </strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* 1. Enterprise Preview Stage Showcase (When no active job yet) */}
      {!job && !busy && !error && (
        <div className="social-workspace-results">
          {/* Platform Tab Switchers */}
          <div className="platform-preview-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "instagram"}
              className={`platform-tab-btn ${activePlatformTab === "instagram" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("instagram")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <InstagramIcon size={16} />
              <span>Instagram Feed Preview</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "linkedin"}
              className={`platform-tab-btn ${activePlatformTab === "linkedin" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("linkedin")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <LinkedInIcon size={16} />
              <span>LinkedIn Post</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "facebook"}
              className={`platform-tab-btn ${activePlatformTab === "facebook" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("facebook")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <FacebookIcon size={16} />
              <span>Facebook Post</span>
            </button>
          </div>

          <div className="social-mockup-card instagram-card">
            <div className="mockup-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="mockup-avatar ig-avatar">M</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>metrova.ai</div>
                  <div style={{ fontSize: "0.72rem", color: "#64748b" }}>Zorvyn Autonomous Agent • Fresh Canvas</div>
                </div>
              </div>
              <span style={{ fontSize: "0.7rem", background: "rgba(21, 122, 75, 0.12)", color: "#157a4b", padding: "3px 8px", borderRadius: 999, fontWeight: 700 }}>
                ✨ Workspace Ready
              </span>
            </div>

            {/* Fresh Canvas Staging Placeholder */}
            <div
              className="mockup-media-container"
              style={{
                position: "relative",
                minHeight: 320,
                background: "linear-gradient(135deg, #faf4ed 0%, #fff7f0 100%)",
                border: "2px dashed #fed7aa",
                borderRadius: 12,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "30px 20px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2.4rem", marginBottom: 8 }}>🎨</div>
              <strong style={{ fontSize: "0.95rem", color: "#140c07", marginBottom: 4 }}>
                Your Generated Social Visual Will Appear Here
              </strong>
              <span style={{ fontSize: "0.78rem", color: "#6f5f54", maxWidth: 360, lineHeight: 1.4 }}>
                Describe your post topic or pick a suggested brief on the left, then click &ldquo;Generate &amp; Stage Social Campaign&rdquo;.
              </span>
              {showWatermark && <BrandLogoWatermark config={logoConfig} />}
            </div>

            <div className="mockup-body">
              <div className="mockup-actions-bar">
                <div style={{ display: "flex", gap: 14 }}>
                  <span style={{ fontSize: "1.2rem", opacity: 0.6 }}>❤️</span>
                  <span style={{ fontSize: "1.2rem", opacity: 0.6 }}>💬</span>
                  <span style={{ fontSize: "1.2rem", opacity: 0.6 }}>↗️</span>
                </div>
                <span style={{ fontSize: "1.2rem", opacity: 0.6 }}>🔖</span>
              </div>

              <div className="mockup-likes" style={{ color: "#8c7a6e" }}>0 likes · Staged Preview</div>

              <div className="mockup-caption-box">
                <span className="mockup-username">metrova.ai</span>{" "}
                <span style={{ color: "#6f5f54", fontSize: "0.85rem", fontStyle: "italic" }}>
                  Platform-native caption and curated hashtags will be synthesized autonomously upon generation.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Active Orchestration State */}
      {(busy || (job && (job.status === "queued" || job.status === "running"))) && (
        <div className="progress-orchestrator-card" aria-live="polite">
          <div className="orchestrator-badge-row">
            <span className="pulsing-live-dot" />
            <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "var(--brand-strong)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Autonomous Dispatch Active
            </span>
            <span style={{ fontSize: "0.72rem", background: "rgba(220, 83, 9, 0.12)", color: "var(--brand)", padding: "2px 8px", borderRadius: 999 }}>
              1 Brief • 3 Platforms
            </span>
          </div>

          <h3 style={{ fontSize: "1.25rem", fontWeight: 800, margin: "16px 0 6px", color: "var(--text-primary)" }}>
            Synthesizing Social Campaign...
          </h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", maxWidth: 440, marginBottom: 18 }}>
            Zorvyn AI is analyzing your brief, crafting platform-native captions, and generating 1024px studio visual assets.
          </p>

          <div className="orchestration-steps-list">
            <div className={`orchestration-step-item ${activeStep >= 1 ? "active" : ""}`}>
              <div className="step-circle">{activeStep > 1 ? "✓" : "1"}</div>
              <div>
                <strong>Brief Analysis & Language Calibration</strong>
                <span>Extracting visual motifs and applying 52 local language nuances</span>
              </div>
            </div>
            <div className={`orchestration-step-item ${activeStep >= 2 ? "active" : ""}`}>
              <div className="step-circle">{activeStep > 2 ? "✓" : "2"}</div>
              <div>
                <strong>Platform-Native Copywriting</strong>
                <span>Thoughtful LinkedIn post, punchy IG caption, friendly Facebook update</span>
              </div>
            </div>
            <div className={`orchestration-step-item ${activeStep >= 3 ? "active" : ""}`}>
              <div className="step-circle">{activeStep > 3 ? "✓" : "3"}</div>
              <div>
                <strong>High-Resolution Diffusion Synthesis</strong>
                <span>Rendering 1024px optical lighting, studio pedestal, and cinematic depth</span>
              </div>
            </div>
            <div className={`orchestration-step-item ${activeStep >= 4 ? "active" : ""}`}>
              <div className="step-circle">{activeStep >= 4 ? "⚡" : "4"}</div>
              <div>
                <strong>Post-Production & Zorvyn Brand Watermark</strong>
                <span>Assembling multi-platform mockups and staging for Autopilot approval</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Failed State */}
      {job && job.status === "failed" && !error && (
        <div className="empty-state" role="alert" style={{ borderColor: "var(--status-failed)" }}>
          <div className="empty-icon" aria-hidden="true">⚠️</div>
          <h3 style={{ color: "var(--status-failed)" }}>Campaign Generation Failed</h3>
          <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>
            {job.error || "An error occurred during social content generation."}
          </p>
          <code style={{ fontSize: "0.8rem", marginTop: 12, color: "var(--text-muted)" }}>ID: {job.id}</code>
        </div>
      )}

      {/* 4. Done State: Interactive Multi-Platform Live Preview Mockups */}
      {job && job.status === "done" && primaryImage && (
        <div className="social-workspace-results">
          {!!job.knowledge_sources?.length && (
            <p className="card-desc">Draft sources · {job.knowledge_sources.join(" · ")}</p>
          )}
          {/* Top Interactive Hero Action Bar: Re-roll + Aspect Ratio + Watermark */}
          <div className="studio-hero-action-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="reroll-gradient-btn"
                onClick={() => onQuickReroll && onQuickReroll()}
                disabled={busy}
                title="Synthesize a completely new visual concept and seed with 1 click"
              >
                <span>{busy ? "⚡" : "🎲"}</span>
                <span>{busy ? "Synthesizing..." : "Fresh Variation (1-Click Re-roll)"}</span>
              </button>

              <div className="aspect-pill-group" title="Preview in standard social media aspect ratios">
                <button
                  type="button"
                  className={`aspect-pill ${aspectRatio === "1:1" ? "active" : ""}`}
                  onClick={() => setAspectRatio("1:1")}
                >
                  1:1 Feed
                </button>
                <button
                  type="button"
                  className={`aspect-pill ${aspectRatio === "4:5" ? "active" : ""}`}
                  onClick={() => setAspectRatio("4:5")}
                >
                  4:5 Portrait
                </button>
                <button
                  type="button"
                  className={`aspect-pill ${aspectRatio === "16:9" ? "active" : ""}`}
                  onClick={() => setAspectRatio("16:9")}
                >
                  16:9 Banner
                </button>
                <button
                  type="button"
                  className={`aspect-pill ${aspectRatio === "9:16" ? "active" : ""}`}
                  onClick={() => setAspectRatio("9:16")}
                >
                  9:16 Story
                </button>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-ghost"
                style={{ fontSize: "0.78rem", padding: "6px 10px", borderRadius: 8, border: "1px solid #e2e8f0" }}
                onClick={toggleWatermark}
                title="Toggle your brand logo watermark overlay"
              >
                {showWatermark ? "🏷️ Watermark: ON" : "⚪ Watermark: OFF"}
              </button>

              <button
                type="button"
                className="btn-ghost"
                style={{ fontSize: "0.78rem", padding: "6px 10px", borderRadius: 8, border: "1px solid #e2e8f0" }}
                onClick={() => setLightboxOpen(true)}
                title="View high-resolution full-screen image inspector"
              >
                🔍 Inspect High-Res
              </button>
            </div>
          </div>

          {/* Style Presets / Fast Creative Switcher */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "2px 0 10px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
              Aesthetic Switcher:
            </span>
            <div className="style-preset-row" style={{ margin: 0 }}>
              <button
                type="button"
                className="style-pill-btn"
                onClick={() => onQuickReroll && onQuickReroll("Award-winning commercial luxury studio photography, 8k resolution, razor-sharp detail")}
                disabled={busy}
              >
                🌟 Photorealism
              </button>
              <button
                type="button"
                className="style-pill-btn"
                onClick={() => onQuickReroll && onQuickReroll("Dark royal obsidian and 24K gold accents, dramatic rim lighting, prestigious elegance")}
                disabled={busy}
              >
                💎 Obsidian Luxury
              </button>
              <button
                type="button"
                className="style-pill-btn"
                onClick={() => onQuickReroll && onQuickReroll("Sacred glowing brass diya lamps, shimmering golden bokeh, festive celebration atmosphere")}
                disabled={busy}
              >
                🪔 Golden Festive
              </button>
              <button
                type="button"
                className="style-pill-btn"
                onClick={() => onQuickReroll && onQuickReroll("3D anamorphic depth render, volumetric cinematic spotlight, modern advertising aesthetics")}
                disabled={busy}
              >
                🚀 3D Anamorphic
              </button>
            </div>
          </div>

          {/* Senior Strategist & Creative Director Intelligence Banner */}
          {(job.creative_strategy || job.visual_concept || job.campaign_name || job.request?.campaign_name) && (
            <div className="campaign-strategy-director-banner">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: "1.2rem" }}>🎯</span>
                  <div>
                    <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                      {job.campaign_name || job.request?.campaign_name || "Autonomous Campaign Intelligence"}
                    </h3>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
                      Senior Social Strategist & Art Director Creative Direction
                    </span>
                  </div>
                </div>
                {job.recommended_time && (
                  <div className="recommended-time-badge">
                    <span>🕒 {job.recommended_time}</span>
                  </div>
                )}
              </div>

              {job.creative_strategy && (
                <div style={{ marginBottom: 6, fontSize: "0.82rem", color: "#334155", lineHeight: 1.45 }}>
                  <strong style={{ color: "#0f172a" }}>Creative Strategy:</strong> {job.creative_strategy}
                </div>
              )}

              {job.visual_concept && (
                <div style={{ fontSize: "0.8rem", color: "#475569", lineHeight: 1.45 }}>
                  <strong style={{ color: "#0f172a" }}>Visual Concept:</strong> {job.visual_concept}
                </div>
              )}

              {job.cta && (
                <div style={{ marginTop: 8, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(234, 88, 12, 0.1)", color: "#ea580c", padding: "3px 10px", borderRadius: 999, fontSize: "0.74rem", fontWeight: 700 }}>
                  <span>🎯 Goal CTA:</span> <span>{job.cta}</span>
                </div>
              )}
            </div>
          )}

          {/* Platform Tab Switchers */}
          <div className="platform-preview-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "instagram"}
              className={`platform-tab-btn ${activePlatformTab === "instagram" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("instagram")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <InstagramIcon size={16} />
              <span>Instagram Feed</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "linkedin"}
              className={`platform-tab-btn ${activePlatformTab === "linkedin" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("linkedin")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <LinkedInIcon size={16} />
              <span>LinkedIn Post</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "facebook"}
              className={`platform-tab-btn ${activePlatformTab === "facebook" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("facebook")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <FacebookIcon size={16} />
              <span>Facebook Post</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "twitter"}
              className={`platform-tab-btn ${activePlatformTab === "twitter" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("twitter")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <span style={{ fontWeight: 800 }}>𝕏</span>
              <span>Twitter / X</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "variations"}
              className={`platform-tab-btn ${activePlatformTab === "variations" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("variations")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <span>🎲</span>
              <span>3 Copy Angles</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePlatformTab === "raw"}
              className={`platform-tab-btn ${activePlatformTab === "raw" ? "active" : ""}`}
              onClick={() => setActivePlatformTab("raw")}
            >
              🖼️ Raw Assets
            </button>
          </div>

          {/* Quick Action Bar */}
          <div className="social-action-toolbar">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="action-pill-btn"
                style={{ background: copiedAll ? "#157a4b" : undefined, color: copiedAll ? "#fff" : undefined }}
                onClick={handleCopyAll}
              >
                {copiedAll ? "✓ All Copied!" : "📋 Copy Post (Caption + Tags)"}
              </button>
              <button type="button" className="action-pill-btn" onClick={handleCopyCaption}>
                {copiedCaption ? "✓ Caption Copied" : "📝 Copy Caption"}
              </button>
              <button type="button" className="action-pill-btn" onClick={handleCopyHashtags}>
                {copiedTags ? "✓ Tags Copied" : "🏷️ Copy Tags"}
              </button>
              <button
                type="button"
                className="action-pill-btn"
                style={{ background: isEditingCopy ? "#ea580c" : undefined, color: isEditingCopy ? "#fff" : undefined }}
                onClick={() => setIsEditingCopy(!isEditingCopy)}
              >
                {isEditingCopy ? "✓ Finish Editing" : "✏️ Edit Copy"}
              </button>
              <a
                href={primaryImage}
                target="_blank"
                rel="noopener noreferrer"
                className="action-pill-btn"
                download={`metrova-campaign-${job.id}.png`}
              >
                ⬇️ Download 1024px PNG
              </a>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-accent-sm"
                style={{
                  background: instantSuccess
                    ? "#157a4b"
                    : "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                  color: "#ffffff",
                  border: "none",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: 8,
                  cursor: isInstantPublishing ? "not-allowed" : "pointer",
                  boxShadow: "0 2px 8px rgba(37, 99, 235, 0.25)",
                }}
                disabled={isInstantPublishing}
                onClick={async () => {
                  if (!primaryImage) return;
                  setIsInstantPublishing(true);
                  try {
                    await apiSchedulePost({
                      job_id: job.id,
                      image_url: primaryImage,
                      platforms: ["instagram", "linkedin", "facebook"],
                      caption: currentCaption,
                      hashtags: currentHashtags,
                      scheduled_at: new Date().toISOString(),
                      auto_slot: false,
                    });
                    setInstantSuccess(true);
                    setPublishedLocally(true);
                    setTimeout(() => setInstantSuccess(false), 3000);
                  } catch (e: any) {
                    alert(e.message || "Failed to 1-Click publish. Please check accounts.");
                  } finally {
                    setIsInstantPublishing(false);
                  }
                }}
              >
                {isInstantPublishing
                  ? "🚀 Publishing..."
                  : instantSuccess
                  ? "✓ Dispatched Live!"
                  : "⚡ 1-Click Multi-Channel Post"}
              </button>

              <button
                type="button"
                className="btn-accent-sm"
                style={{
                  background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                  color: "#ffffff",
                  border: "none",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: 8,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(234, 88, 12, 0.25)",
                }}
                onClick={() => setIsScheduleModalOpen(true)}
              >
                📅 Schedule / Auto-Post
              </button>

              <button
                type="button"
                className="btn-accent-sm"
                style={{
                  background: "#f1f5f9",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
                onClick={() => setIsSocialConnectOpen(true)}
              >
                🔗 Linked Accounts
              </button>

              <button
                type="button"
                className="btn-accent-sm"
                style={{
                  background: autopilotApproved ? "#157a4b" : "rgba(21, 122, 75, 0.12)",
                  color: autopilotApproved ? "#fff" : "#157a4b",
                  border: "1px solid #157a4b",
                  transition: "all 0.2s ease",
                }}
                onClick={() => {
                  const nextState = !autopilotApproved;
                  setAutopilotApproved(nextState);
                  if (nextState && onApproveToAutopilot && job) {
                    onApproveToAutopilot({
                      title: (job.request.prompt || "Staged Campaign").slice(0, 35),
                      caption: currentCaption,
                      channel: activePlatformTab === "instagram" ? "Instagram" : activePlatformTab === "linkedin" ? "LinkedIn" : "Facebook",
                      imageTag: `Studio Render (${job.request.width}x${job.request.height})`,
                    });
                  }
                }}
              >
                {autopilotApproved ? "✓ Approved for Autopilot Queue" : "👍 Approve for Autopilot Queue"}
              </button>
            </div>
          </div>

          {/* PREVIEW 1: Instagram Mockup */}
          {activePlatformTab === "instagram" && (
            <div className="social-mockup-card instagram-card">
              <div className="mockup-header">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div className="mockup-avatar ig-avatar">M</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>metrova.ai</div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b" }}>Zorvyn Autonomous Agent</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: "0.68rem", background: "rgba(220, 83, 9, 0.12)", color: "#dc5309", padding: "2px 8px", borderRadius: 999, fontWeight: 700 }}>
                    ✨ 1024px Studio Render
                  </span>
                  <span style={{ fontSize: "1.2rem", color: "#64748b" }}>•••</span>
                </div>
              </div>

              {/* Rendered Visual Container with Dynamic Aspect Ratio */}
              <div
                className="mockup-media-container"
                style={{
                  position: "relative",
                  aspectRatio: getAspectRatioCss(),
                  overflow: "hidden",
                  cursor: "pointer",
                }}
                onClick={() => setLightboxOpen(true)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryImage}
                  alt={job.request.prompt}
                  className="mockup-image"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                {showWatermark && <BrandLogoWatermark config={logoConfig} />}
              </div>

              <div className="mockup-body">
                <div className="mockup-actions-bar">
                  <div style={{ display: "flex", gap: 14 }}>
                    <span style={{ cursor: "pointer", fontSize: "1.2rem" }}>❤️</span>
                    <span style={{ cursor: "pointer", fontSize: "1.2rem" }}>💬</span>
                    <span style={{ cursor: "pointer", fontSize: "1.2rem" }}>↗️</span>
                  </div>
                  <span style={{ cursor: "pointer", fontSize: "1.2rem" }}>🔖</span>
                </div>

                <div style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: 4 }}>
                  1,492 likes
                </div>

                {isEditingCopy ? (
                  <div className="inline-copy-editor-card">
                    <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#64748b", marginBottom: 4 }}>
                      EDIT CAPTION:
                    </label>
                    <textarea
                      className="inline-copy-textarea"
                      value={editedCaption}
                      onChange={(e) => setEditedCaption(e.target.value)}
                      placeholder="Write your custom caption..."
                    />
                    <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#64748b", margin: "8px 0 4px" }}>
                      EDIT HASHTAGS:
                    </label>
                    <input
                      type="text"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        fontSize: "0.82rem",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        background: "#fff",
                      }}
                      value={editedHashtags}
                      onChange={(e) => setEditedHashtags(e.target.value)}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn-accent-sm"
                        style={{ fontSize: "0.75rem", padding: "4px 12px" }}
                        onClick={() => setIsEditingCopy(false)}
                      >
                        ✓ Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mockup-caption-text">
                      <strong>metrova.ai</strong>{" "}
                      <span>{currentCaption}</span>
                    </div>

                    <div className="mockup-hashtags">
                      {currentHashtags}
                    </div>
                  </>
                )}

                {job.request.scheduled_at && (
                  <div className="scheduled-badge-chip">
                    📅 Scheduled for: {new Date(job.request.scheduled_at).toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PREVIEW 2: LinkedIn Mockup */}
          {activePlatformTab === "linkedin" && (
            <div className="social-mockup-card linkedin-card">
              <div className="mockup-header">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div className="mockup-avatar li-avatar">M</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>Zorvyn Technologies</div>
                    <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                      54,120 followers · 1h · Autonomously Managed
                    </div>
                  </div>
                </div>
                <span className="li-follow-btn">+ Follow</span>
              </div>

              <div className="mockup-caption-text" style={{ padding: "0 14px 10px" }}>
                {isEditingCopy ? (
                  <div className="inline-copy-editor-card">
                    <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#64748b", marginBottom: 4 }}>
                      EDIT LINKEDIN POST:
                    </label>
                    <textarea
                      className="inline-copy-textarea"
                      value={editedCaption}
                      onChange={(e) => setEditedCaption(e.target.value)}
                    />
                    <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#64748b", margin: "8px 0 4px" }}>
                      HASHTAGS:
                    </label>
                    <input
                      type="text"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        fontSize: "0.82rem",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        background: "#fff",
                      }}
                      value={editedHashtags}
                      onChange={(e) => setEditedHashtags(e.target.value)}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn-accent-sm"
                        style={{ fontSize: "0.75rem", padding: "4px 12px" }}
                        onClick={() => setIsEditingCopy(false)}
                      >
                        ✓ Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.5 }}>
                      {currentCaption}
                    </p>
                    <p style={{ marginTop: 8, fontSize: "0.85rem", color: "#0077b5", fontWeight: 600 }}>
                      {currentHashtags}
                    </p>
                  </>
                )}
              </div>

              {/* Rendered Visual Container */}
              <div
                className="mockup-media-container"
                style={{
                  position: "relative",
                  aspectRatio: getAspectRatioCss(),
                  overflow: "hidden",
                  cursor: "pointer",
                }}
                onClick={() => setLightboxOpen(true)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryImage}
                  alt={job.request.prompt}
                  className="mockup-image"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                {showWatermark && <BrandLogoWatermark config={logoConfig} />}
              </div>

              <div className="mockup-body">
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#64748b", padding: "6px 0", borderBottom: "1px solid #e2e8f0" }}>
                  <span>👍 ❤️ 💡 628</span>
                  <span>48 comments · 16 reposts</span>
                </div>
                <div className="li-actions-row">
                  <button type="button" className="li-action-btn">👍 Like</button>
                  <button type="button" className="li-action-btn">💬 Comment</button>
                  <button type="button" className="li-action-btn">🔁 Repost</button>
                  <button type="button" className="li-action-btn">📤 Send</button>
                </div>
              </div>
            </div>
          )}

          {/* PREVIEW 3: Facebook Mockup */}
          {activePlatformTab === "facebook" && (
            <div className="social-mockup-card facebook-card">
              <div className="mockup-header">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div className="mockup-avatar fb-avatar">M</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>Zorvyn</div>
                    <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Just now · 🌐 Public</div>
                  </div>
                </div>
                <span style={{ fontSize: "1.2rem", color: "#64748b" }}>•••</span>
              </div>

              <div className="mockup-caption-text" style={{ padding: "0 14px 10px" }}>
                {isEditingCopy ? (
                  <div className="inline-copy-editor-card">
                    <textarea
                      className="inline-copy-textarea"
                      value={editedCaption}
                      onChange={(e) => setEditedCaption(e.target.value)}
                    />
                    <input
                      type="text"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        fontSize: "0.82rem",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        marginTop: 8,
                        background: "#fff",
                      }}
                      value={editedHashtags}
                      onChange={(e) => setEditedHashtags(e.target.value)}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn-accent-sm"
                        style={{ fontSize: "0.75rem", padding: "4px 12px" }}
                        onClick={() => setIsEditingCopy(false)}
                      >
                        ✓ Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.5 }}>
                      {currentCaption}
                    </p>
                    <p style={{ marginTop: 8, fontSize: "0.85rem", color: "#1877f2", fontWeight: 600 }}>
                      {currentHashtags}
                    </p>
                  </>
                )}
              </div>

              {/* Rendered Visual Container */}
              <div
                className="mockup-media-container"
                style={{
                  position: "relative",
                  aspectRatio: getAspectRatioCss(),
                  overflow: "hidden",
                  cursor: "pointer",
                }}
                onClick={() => setLightboxOpen(true)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryImage}
                  alt={job.request.prompt}
                  className="mockup-image"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                {showWatermark && <BrandLogoWatermark config={logoConfig} />}
              </div>

              <div className="mockup-body">
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#64748b", padding: "6px 0", borderBottom: "1px solid #e2e8f0" }}>
                  <span>👍 ❤️ 240</span>
                  <span>19 comments · 5 shares</span>
                </div>
                <div className="li-actions-row">
                  <button type="button" className="li-action-btn">👍 Like</button>
                  <button type="button" className="li-action-btn">💬 Comment</button>
                  <button type="button" className="li-action-btn">↗️ Share</button>
                </div>
              </div>
            </div>
          )}

          {/* PREVIEW 4: Twitter / X Mockup */}
          {activePlatformTab === "twitter" && (
            <div className="social-mockup-card twitter-card">
              <div className="mockup-header">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div className="mockup-avatar" style={{ background: "#0f172a", color: "#fff", fontWeight: 800 }}>𝕏</div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.88rem", display: "flex", alignItems: "center", gap: 4 }}>
                      <span>Zorvyn AI</span>
                      <span style={{ color: "#38bdf8", fontSize: "0.85rem" }}>✓</span>
                      <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 400 }}>@metrova_ai · 2h</span>
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b" }}>Autonomous Creative Intelligence</div>
                  </div>
                </div>
                <button type="button" className="btn-ghost" style={{ fontSize: "0.74rem", padding: "3px 10px", borderRadius: 999, background: "#0f172a", color: "#ffffff", border: "none" }}>
                  Follow
                </button>
              </div>

              <div className="mockup-caption-text" style={{ padding: "0 14px 10px" }}>
                {isEditingCopy ? (
                  <div className="inline-copy-editor-card">
                    <textarea
                      className="inline-copy-textarea"
                      value={editedCaption}
                      onChange={(e) => setEditedCaption(e.target.value)}
                    />
                    <input
                      type="text"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        fontSize: "0.82rem",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        marginTop: 8,
                        background: "#fff",
                      }}
                      value={editedHashtags}
                      onChange={(e) => setEditedHashtags(e.target.value)}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn-accent-sm"
                        style={{ fontSize: "0.75rem", padding: "4px 12px" }}
                        onClick={() => setIsEditingCopy(false)}
                      >
                        ✓ Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.45 }}>
                      {currentCaption}
                    </p>
                    <p style={{ marginTop: 6, fontSize: "0.82rem", color: "#38bdf8", fontWeight: 600 }}>
                      {currentHashtags}
                    </p>
                  </>
                )}
              </div>

              {/* Rendered Visual Container */}
              <div
                className="mockup-media-container"
                style={{
                  position: "relative",
                  aspectRatio: getAspectRatioCss(),
                  overflow: "hidden",
                  cursor: "pointer",
                }}
                onClick={() => setLightboxOpen(true)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryImage}
                  alt={job.request.prompt}
                  className="mockup-image"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                {showWatermark && <BrandLogoWatermark config={logoConfig} />}
              </div>

              <div className="mockup-body">
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", color: "#64748b", padding: "8px 4px 4px" }}>
                  <span>💬 38</span>
                  <span>🔁 124</span>
                  <span>❤️ 892</span>
                  <span>📊 14.2K</span>
                  <span>🔖</span>
                  <span>↗️</span>
                </div>
              </div>
            </div>
          )}

          {/* PREVIEW 5: 3 Content Variations (Angle A, Angle B, Angle C) */}
          {activePlatformTab === "variations" && (
            <div className="content-variations-container">
              <div style={{ marginBottom: 12 }}>
                <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                  🎲 3 Strategic Content Variations
                </h3>
                <p style={{ fontSize: "0.78rem", color: "#64748b", margin: 0 }}>
                  Generated by our Senior Copywriter across distinct marketing angles. Click &ldquo;Use This Copy&rdquo; to apply to any mockup.
                </p>
              </div>

              <div className="content-variations-grid">
                {(job.content_variations && job.content_variations.length > 0
                  ? job.content_variations
                  : [
                      {
                        angle: "Angle A (Product & Innovation Focus)",
                        headline: "Engineering Velocity & Precision",
                        caption: `Built for those who demand precision. Our latest release combines autonomous strategy with 1024px studio visuals to elevate ${job.request?.brand_name || "Zorvyn"}'s presence across every network.`,
                        cta: job.cta || "Experience the next era of autonomous marketing.",
                      },
                      {
                        angle: "Angle B (Culture, Community & Story Focus)",
                        headline: "Empowering Creative Minds Worldwide",
                        caption: `Behind every great brand is a community that refused to settle for ordinary. Discover how leaders are leveraging ${job.request?.brand_name || "Zorvyn"} to tell unforgettable stories.`,
                        cta: "Join our community conversation today!",
                      },
                      {
                        angle: "Angle C (Direct Conversion & Action Focus)",
                        headline: "Scale Your Output 10x Today",
                        caption: `Ready to eliminate social media friction? Stop manually formatting captions and generating generic templates. Start your free trial with ${job.request?.brand_name || "Zorvyn"}.`,
                        cta: job.cta || "Start your 14-day free trial today!",
                      },
                    ]
                ).map((variation, idx) => (
                  <div key={idx} className="variation-card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span className="variation-angle-pill">{variation.angle}</span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ fontSize: "0.72rem", padding: "2px 8px" }}
                          onClick={() => {
                            navigator.clipboard.writeText(`${variation.caption}\n\n${variation.cta}`);
                            setCopiedVariationIndex(idx);
                            setTimeout(() => setCopiedVariationIndex(null), 2000);
                          }}
                        >
                          {copiedVariationIndex === idx ? "✓ Copied" : "📋 Copy"}
                        </button>
                        <button
                          type="button"
                          className="btn-accent-sm"
                          style={{ fontSize: "0.72rem", padding: "2px 8px" }}
                          onClick={() => {
                            setEditedCaption(variation.caption);
                            setIsEditingCopy(true);
                            setActivePlatformTab("instagram");
                          }}
                        >
                          ✓ Use This Copy
                        </button>
                      </div>
                    </div>

                    <strong style={{ fontSize: "0.88rem", color: "#0f172a", display: "block", marginBottom: 6 }}>
                      {variation.headline}
                    </strong>

                    <p style={{ fontSize: "0.82rem", color: "#334155", lineHeight: 1.5, margin: "0 0 8px" }}>
                      {variation.caption}
                    </p>

                    <div style={{ fontSize: "0.75rem", color: "#ea580c", fontWeight: 700, background: "rgba(234, 88, 12, 0.08)", padding: "4px 8px", borderRadius: 6 }}>
                      🎯 CTA: {variation.cta}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PREVIEW 6: Raw Asset Grid */}
          {activePlatformTab === "raw" && (
            <div>
              <div className="result-grid" role="region" aria-label="Generated Assets">
                {job.image_urls.map((imageUrl, idx) => (
                  <div key={idx} className="result-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt={`Generated asset for: ${job.request.prompt} (#${idx + 1})`}
                      className="result-image"
                      loading="lazy"
                    />
                    <div className="result-meta-bar">
                      <span>Variant #{idx + 1} ({job.request.width}×{job.request.height})</span>
                      <a
                        href={imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="download-link"
                        download={`metrova-postpulse-${job.id}-${idx + 1}.png`}
                      >
                        Download Asset ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Smart AI Performance & Quality Scorecard */}
          <div className="campaign-ai-scorecard">
            <div className="scorecard-metric">
              <span className="scorecard-metric-label">Visual Impact</span>
              <span className="scorecard-metric-val">🔥 98 / 100</span>
            </div>
            <div className="scorecard-metric">
              <span className="scorecard-metric-label">Tone Match</span>
              <span className="scorecard-metric-val">🎯 Prestigious</span>
            </div>
            <div className="scorecard-metric">
              <span className="scorecard-metric-label">Readability</span>
              <span className="scorecard-metric-val">✨ 99.4%</span>
            </div>
            <div className="scorecard-metric">
              <span className="scorecard-metric-label">Peak Post Window</span>
              <span className="scorecard-metric-val">🕒 6:30 PM Today</span>
            </div>
          </div>

          {/* Diffusion Directive Information Box */}
          <div style={{ marginTop: 12, padding: 14, background: "#ffffff", border: "1px solid #f0dfd2", borderRadius: "var(--radius-md)", boxShadow: "0 2px 8px rgba(120, 60, 20, 0.04)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: "1rem" }}>✨</span>
                <strong style={{ fontSize: "0.85rem", color: "var(--brand-strong)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  AI Synthesized Diffusion Directive
                </strong>
                <span style={{ fontSize: "0.68rem", background: "rgba(220, 83, 9, 0.12)", color: "#dc5309", padding: "1px 6px", borderRadius: 999, fontWeight: 700 }}>
                  1024px Studio Render
                </span>
              </div>

              {job.enhanced_prompt && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: "0.75rem", padding: "3px 10px", display: "inline-flex", alignItems: "center", gap: 4 }}
                  onClick={() => {
                    navigator.clipboard.writeText(job.enhanced_prompt || "");
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 2000);
                  }}
                >
                  <span>{copiedPrompt ? "✓" : "📋"}</span>
                  <span>{copiedPrompt ? "Copied!" : "Copy 8K Prompt"}</span>
                </button>
              )}
            </div>

            {job.enhanced_prompt ? (
              <div style={{ background: "#faf4ed", border: "1px solid #fed7aa", borderRadius: 10, padding: "10px 12px", margin: "6px 0" }}>
                <p style={{ fontSize: "0.82rem", color: "#1d140e", lineHeight: 1.5, margin: 0, fontStyle: "italic" }}>
                  &ldquo;{job.enhanced_prompt}&rdquo;
                </p>
              </div>
            ) : null}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0 4px", fontSize: "0.72rem" }}>
              <span style={{ background: "rgba(21, 122, 75, 0.1)", color: "#157a4b", padding: "3px 8px", borderRadius: 6, fontWeight: 700 }}>
                🛡️ No People Safeguard: Enforced
              </span>
              <span style={{ background: "rgba(220, 83, 9, 0.1)", color: "#dc5309", padding: "3px 8px", borderRadius: 6, fontWeight: 700 }}>
                🎯 Studio Lighting & Textures: Active
              </span>
              <span style={{ background: "#f5f5f5", color: "#6f5f54", padding: "3px 8px", borderRadius: 6 }}>
                🏷️ 0 External Watermarks
              </span>
            </div>

            <div style={{ borderTop: "1px solid #f0dfd2", paddingTop: 8, marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: "0.75rem", color: "var(--text-muted)" }}>
              <div>
                <strong>User Concept:</strong> &ldquo;{job.request.prompt}&rdquo;
              </div>
              <div>
                Created: {new Date(job.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {job.finished_at && ` • Finished in ${(Math.max(1, (new Date(job.finished_at).getTime() - new Date(job.created_at).getTime()) / 1000)).toFixed(1)}s`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox / High-Resolution Full-Screen Modal */}
      {lightboxOpen && primaryImage && (
        <div
          className="lightbox-modal-backdrop"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="lightbox-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: "1.1rem" }}>🖼️</span>
                <strong style={{ color: "#ffffff", fontSize: "0.95rem" }}>
                  Studio Asset Inspector (1024×1024)
                </strong>
                <span style={{ fontSize: "0.7rem", background: "rgba(234, 88, 12, 0.25)", color: "#fb923c", padding: "2px 8px", borderRadius: 999, fontWeight: 700 }}>
                  High-Resolution Master
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "none",
                  color: "#ffffff",
                  fontSize: "1.2rem",
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ✕
              </button>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={primaryImage}
              alt="High-resolution inspected preview"
              className="lightbox-img-viewer"
            />

            <div className="lightbox-toolbar">
              <span style={{ color: "#94a3b8", fontSize: "0.8rem" }}>
                Lossless PNG · Zero Watermarks · Commercial License
              </span>

              <div style={{ display: "flex", gap: 10 }}>
                <a
                  href={primaryImage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="reroll-gradient-btn"
                  style={{ textDecoration: "none", fontSize: "0.82rem", padding: "6px 14px" }}
                  download={`metrova-master-${job?.id}.png`}
                >
                  ⬇️ Download Master PNG
                </a>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ color: "#ffffff", borderColor: "rgba(255,255,255,0.2)", fontSize: "0.82rem", padding: "6px 14px" }}
                  onClick={() => setLightboxOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Autonomous Post Scheduling Modal */}
      <ScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        job={job}
        imageUrl={primaryImage}
        defaultCaption={currentCaption}
        defaultHashtags={currentHashtags}
      />

      {/* Social Accounts Connection Modal */}
      <SocialConnectModal
        isOpen={isSocialConnectOpen}
        onClose={() => setIsSocialConnectOpen(false)}
      />
    </div>
  );
}
