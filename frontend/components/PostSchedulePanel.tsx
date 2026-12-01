"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import {
  Calendar,
  Clock,
  Zap,
  Check,
  Sparkles,
  Send,
  ShieldCheck,
  Upload,
  X,
  RefreshCw,
} from "./Icons";
import {
  apiSchedulePost,
  apiGetConnectedPlatforms,
  JobResponse,
  ConnectedPlatformsResponse,
} from "../lib/api";
import { SocialConnectModal } from "./SocialConnectModal";

interface PostSchedulePanelProps {
  job: JobResponse | null;
  onNavigateSchedule?: () => void;
}

type Mode = "schedule" | "publish";

const PLATFORM_CONFIG = [
  {
    id: "instagram",
    label: "Instagram",
    icon: (s: number) => <InstagramIcon size={s} />,
    activeColor: "#e1306c",
    activeBg: "#fdf2f8",
    activeText: "#be185d",
    activeBorder: "#e1306c",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    icon: (s: number) => <LinkedInIcon size={s} />,
    activeColor: "#0077b5",
    activeBg: "#f0f9ff",
    activeText: "#0369a1",
    activeBorder: "#0077b5",
  },
  {
    id: "facebook",
    label: "Facebook",
    icon: (s: number) => <FacebookIcon size={s} />,
    activeColor: "#1877f2",
    activeBg: "#eff6ff",
    activeText: "#1d4ed8",
    activeBorder: "#1877f2",
  },
];

function getDefaultSlotDateTime() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d.toISOString().slice(0, 16);
}

export function PostSchedulePanel({ job, onNavigateSchedule }: PostSchedulePanelProps) {
  // Platform selection
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([
    "instagram",
    "linkedin",
    "facebook",
  ]);

  // Caption / hashtags — synced from job on each new generation
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");

  // Image: either from job or manually uploaded
  const [imageUrl, setImageUrl] = useState<string>("");
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Schedule mode
  const [mode, setMode] = useState<Mode>("schedule");
  const [useAutoSlot, setUseAutoSlot] = useState(true);
  const [scheduledDateTime, setScheduledDateTime] = useState(getDefaultSlotDateTime());

  // Social connection status
  const [socialStatus, setSocialStatus] = useState<ConnectedPlatformsResponse | null>(null);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Sync job data into form when a new generation finishes
  useEffect(() => {
    if (!job || job.status !== "done") return;
    setCaption(
      job.platform_captions?.instagram ||
        job.platform_captions?.linkedin ||
        job.caption ||
        job.request?.caption ||
        ""
    );
    setHashtags(
      job.platform_hashtags?.instagram ||
        job.platform_hashtags?.linkedin ||
        job.hashtags ||
        job.request?.hashtags ||
        "#ZorvynAI #AIContent"
    );
    if (job.image_urls?.[0]) {
      setImageUrl(job.image_urls[0]);
      setUploadedDataUrl(null);
    }
    setFeedback(null);
  }, [job?.id, job?.status]);

  // Load connected platform status once
  useEffect(() => {
    apiGetConnectedPlatforms()
      .then(setSocialStatus)
      .catch(() => {});
  }, []);

  const refreshSocialStatus = useCallback(() => {
    apiGetConnectedPlatforms()
      .then(setSocialStatus)
      .catch(() => {});
  }, []);

  const togglePlatform = (id: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id)
        ? prev.length > 1 ? prev.filter((p) => p !== id) : prev
        : [...prev, id]
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setUploadedDataUrl(result);
      setImageUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (overrideMode?: Mode) => {
    const finalMode = overrideMode ?? mode;
    if (!caption.trim()) {
      setFeedback({ type: "error", text: "Please enter a caption before posting." });
      return;
    }
    const resolvedImage = uploadedDataUrl || imageUrl || job?.image_urls?.[0] || "";
    if (!resolvedImage) {
      setFeedback({ type: "error", text: "Attach an image or generate one first." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const scheduledAt =
        finalMode === "publish"
          ? new Date().toISOString()
          : useAutoSlot
          ? new Date(Date.now() + 60 * 60 * 1000).toISOString()
          : new Date(scheduledDateTime).toISOString();

      await apiSchedulePost({
        job_id: job?.id,
        image_url: resolvedImage.startsWith("data:") ? undefined : resolvedImage,
        platforms: selectedPlatforms,
        caption: caption.trim(),
        hashtags: hashtags.trim(),
        scheduled_at: scheduledAt,
        auto_slot: finalMode === "schedule" && useAutoSlot,
      });

      setFeedback({
        type: "success",
        text:
          finalMode === "publish"
            ? `✓ Published to ${selectedPlatforms.join(", ")}!`
            : `✓ Scheduled for autopilot queue — posts at peak engagement time.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to post. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const resolvedPreviewImage = uploadedDataUrl || imageUrl || job?.image_urls?.[0] || null;
  const hasImage = !!resolvedPreviewImage;
  const isReady = job?.status === "done" || hasImage;

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: 16,
        overflow: "hidden",
        marginTop: 12,
      }}
    >
      {/* Panel Header */}
      <div
        style={{
          padding: "14px 18px",
          borderBottom: "1px solid #f1f5f9",
          background: "linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Send size={15} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: "0.9rem", color: "#0f172a" }}>
              Post & Schedule
            </div>
            <div style={{ fontSize: "0.73rem", color: "#64748b" }}>
              Publish or queue to Instagram, LinkedIn & Facebook
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsConnectModalOpen(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "5px 10px",
            borderRadius: 8,
            border: "1px solid #e2e8f0",
            background: "#f8fafc",
            cursor: "pointer",
            fontSize: "0.74rem",
            fontWeight: 600,
            color: "#475569",
          }}
        >
          <ShieldCheck size={13} color="#ea580c" />
          Connect Accounts
        </button>
      </div>

      <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Feedback banner */}
        {feedback && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              fontSize: "0.83rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              background: feedback.type === "success" ? "#ecfdf5" : "#fef2f2",
              color: feedback.type === "success" ? "#065f46" : "#991b1b",
              border: `1px solid ${feedback.type === "success" ? "#a7f3d0" : "#fecaca"}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <Check size={14} />
              <span>{feedback.text}</span>
            </div>
            {feedback.type === "success" && onNavigateSchedule && (
              <button
                onClick={onNavigateSchedule}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "0.74rem",
                  color: "#065f46",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                View Queue →
              </button>
            )}
            <button
              onClick={() => setFeedback(null)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", padding: 2, lineHeight: 1 }}
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Image row: preview + upload */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          {/* Thumbnail / upload zone */}
          <div
            onClick={() => !resolvedPreviewImage && fileInputRef.current?.click()}
            style={{
              width: 72,
              height: 72,
              borderRadius: 10,
              border: resolvedPreviewImage ? "2px solid #e2e8f0" : "2px dashed #cbd5e1",
              background: resolvedPreviewImage
                ? `url(${resolvedPreviewImage}) center/cover no-repeat`
                : "#f8fafc",
              flexShrink: 0,
              cursor: resolvedPreviewImage ? "default" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {!resolvedPreviewImage && (
              <div style={{ textAlign: "center", color: "#94a3b8" }}>
                <Upload size={18} />
                <div style={{ fontSize: "0.62rem", marginTop: 3, fontWeight: 600 }}>Attach</div>
              </div>
            )}
            {/* Change image overlay */}
            {resolvedPreviewImage && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(0,0,0,0.45)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: 0,
                  transition: "opacity 0.15s",
                }}
                className="thumb-hover-overlay"
              >
                <Upload size={16} color="#fff" />
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            style={{ display: "none" }}
          />

          {/* Caption */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <label
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "#334155",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Caption
              </label>
              {resolvedPreviewImage && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.7rem",
                    color: "#0284c7",
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 3,
                    padding: 0,
                  }}
                >
                  <RefreshCw size={11} />
                  Change image
                </button>
              )}
            </div>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={3}
              placeholder={
                isReady
                  ? "Caption auto-filled from AI generation…"
                  : "Generate an image first, or attach one to write your post…"
              }
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 9,
                border: "1px solid #cbd5e1",
                fontSize: "0.82rem",
                fontFamily: "inherit",
                resize: "vertical",
                boxSizing: "border-box",
                lineHeight: 1.5,
                color: "#0f172a",
                background: caption ? "#ffffff" : "#fafafa",
              }}
            />
          </div>
        </div>

        {/* Hashtags */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: "0.72rem",
              fontWeight: 700,
              color: "#334155",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              marginBottom: 4,
            }}
          >
            Hashtags
          </label>
          <input
            type="text"
            value={hashtags}
            onChange={(e) => setHashtags(e.target.value)}
            placeholder="#AI #ZorvynAI #SocialMedia"
            style={{
              width: "100%",
              padding: "7px 10px",
              borderRadius: 9,
              border: "1px solid #cbd5e1",
              fontSize: "0.82rem",
              boxSizing: "border-box",
            }}
          />
        </div>

        {/* Platform selector */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: "0.72rem",
              fontWeight: 700,
              color: "#334155",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              marginBottom: 8,
            }}
          >
            Channels
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            {PLATFORM_CONFIG.map((p) => {
              const isSelected = selectedPlatforms.includes(p.id);
              const isConnected =
                !!socialStatus?.platforms?.[p.id]?.connected;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePlatform(p.id)}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                    padding: "8px 6px",
                    borderRadius: 10,
                    border: isSelected
                      ? `2px solid ${p.activeBorder}`
                      : "1px solid #e2e8f0",
                    background: isSelected ? p.activeBg : "#fafafa",
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  {p.icon(16)}
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: isSelected ? p.activeText : "#64748b",
                    }}
                  >
                    {p.label}
                  </span>
                  <span
                    style={{
                      fontSize: "0.63rem",
                      color: isConnected ? "#16a34a" : "#94a3b8",
                      fontWeight: 600,
                    }}
                  >
                    {isConnected ? "● Connected" : "○ Not linked"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Schedule options */}
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 11,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: useAutoSlot || mode === "publish" ? 0 : 10,
            }}
          >
            <Zap size={14} color="#ea580c" />
            <span
              style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0f172a", flex: 1 }}
            >
              AI Peak Time Scheduler
            </span>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                cursor: mode === "publish" ? "not-allowed" : "pointer",
                fontSize: "0.78rem",
                color: mode === "publish" ? "#94a3b8" : "#475569",
              }}
            >
              <input
                type="checkbox"
                checked={useAutoSlot && mode !== "publish"}
                disabled={mode === "publish"}
                onChange={(e) => setUseAutoSlot(e.target.checked)}
                style={{ accentColor: "#ea580c" }}
              />
              Auto-slot (10 AM / 6:30 PM)
            </label>
          </div>

          {!useAutoSlot && mode !== "publish" && (
            <div style={{ marginTop: 8 }}>
              <label
                style={{
                  display: "block",
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  color: "#64748b",
                  marginBottom: 4,
                }}
              >
                CUSTOM DATE & TIME
              </label>
              <input
                type="datetime-local"
                value={scheduledDateTime}
                onChange={(e) => setScheduledDateTime(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: "0.82rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
        >
          {/* Publish Now */}
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit("publish")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              padding: "11px 14px",
              borderRadius: 10,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#334155",
              fontSize: "0.84rem",
              fontWeight: 700,
              cursor: submitting ? "not-allowed" : "pointer",
              opacity: submitting ? 0.6 : 1,
            }}
          >
            <Send size={15} color="#ea580c" />
            {submitting && mode === "publish" ? "Publishing…" : "Publish Now"}
          </button>

          {/* Schedule / Autopilot */}
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit("schedule")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              padding: "11px 14px",
              borderRadius: 10,
              border: "none",
              background:
                "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
              color: "#ffffff",
              fontSize: "0.84rem",
              fontWeight: 700,
              cursor: submitting ? "not-allowed" : "pointer",
              boxShadow: "0 4px 12px rgba(234,88,12,0.28)",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            <Sparkles size={15} />
            {submitting && mode === "schedule"
              ? "Queuing…"
              : useAutoSlot
              ? "Auto-Schedule"
              : "Schedule Post"}
          </button>
        </div>

        {/* After-success link to queue */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
          }}
        >
          <button
            type="button"
            onClick={onNavigateSchedule}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.75rem",
              color: "#94a3b8",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "4px 0",
            }}
          >
            <Calendar size={12} />
            View full schedule queue →
          </button>
        </div>
      </div>

      {/* Hover CSS fix for thumbnail overlay */}
      <style>{`
        .thumb-hover-overlay { opacity: 0 !important; }
        div:hover > .thumb-hover-overlay { opacity: 1 !important; }
      `}</style>

      <SocialConnectModal
        isOpen={isConnectModalOpen}
        onClose={() => {
          setIsConnectModalOpen(false);
          refreshSocialStatus();
        }}
        onUpdate={refreshSocialStatus}
      />
    </div>
  );
}
