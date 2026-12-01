"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import {
  Calendar,
  Zap,
  Check,
  Sparkles,
  Send,
  ShieldCheck,
  Upload,
  X,
  RefreshCw,
  Clock,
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

const PLATFORMS = [
  {
    id: "instagram",
    label: "Instagram",
    shortLabel: "IG",
    icon: (s: number) => <InstagramIcon size={s} />,
    color: "#e1306c",
    bg: "#fdf2f8",
    text: "#be185d",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    shortLabel: "LI",
    icon: (s: number) => <LinkedInIcon size={s} />,
    color: "#0077b5",
    bg: "#f0f9ff",
    text: "#0369a1",
  },
  {
    id: "facebook",
    label: "Facebook",
    shortLabel: "FB",
    icon: (s: number) => <FacebookIcon size={s} />,
    color: "#1877f2",
    bg: "#eff6ff",
    text: "#1d4ed8",
  },
];

function getNextSlot() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d.toISOString().slice(0, 16);
}

export function PostSchedulePanel({ job, onNavigateSchedule }: PostSchedulePanelProps) {
  const [platforms, setPlatforms] = useState(["instagram", "linkedin", "facebook"]);
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [expanded, setExpanded] = useState(false);
  const [useAutoSlot, setUseAutoSlot] = useState(true);
  const [customDateTime, setCustomDateTime] = useState(getNextSlot());
  const [socialStatus, setSocialStatus] = useState<ConnectedPlatformsResponse | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [lastAction, setLastAction] = useState<"publish" | "schedule" | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Auto-fill from job on each new generation
  useEffect(() => {
    if (!job || job.status !== "done") return;
    const pc = job.platform_captions || {};
    setCaption(
      pc.instagram || pc.linkedin || pc.facebook ||
      job.caption || job.request?.caption || ""
    );
    const ph = job.platform_hashtags || {};
    setHashtags(
      ph.instagram || ph.linkedin || ph.hashtags ||
      job.hashtags || job.request?.hashtags || "#ZorvynAI #AIContent"
    );
    if (job.image_urls?.[0]) {
      setImageUrl(job.image_urls[0]);
      setUploadedDataUrl(null);
    }
    setFeedback(null);
    // Auto-open the panel once an image is ready
    setExpanded(true);
  }, [job?.id, job?.status]);

  useEffect(() => {
    apiGetConnectedPlatforms().then(setSocialStatus).catch(() => {});
  }, []);

  const refreshStatus = useCallback(() => {
    apiGetConnectedPlatforms().then(setSocialStatus).catch(() => {});
  }, []);

  const toggle = (id: string) =>
    setPlatforms((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((p) => p !== id) : prev) : [...prev, id]
    );

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const resolvedImage = uploadedDataUrl || imageUrl || job?.image_urls?.[0] || "";

  const submit = async (mode: "publish" | "schedule") => {
    if (!caption.trim()) {
      setFeedback({ ok: false, text: "Add a caption before posting." });
      return;
    }
    if (!resolvedImage) {
      setFeedback({ ok: false, text: "Generate an image or attach one first." });
      return;
    }
    setSubmitting(true);
    setLastAction(mode);
    setFeedback(null);
    try {
      const scheduledAt =
        mode === "publish"
          ? new Date().toISOString()
          : useAutoSlot
          ? new Date(Date.now() + 60 * 60 * 1000).toISOString()
          : new Date(customDateTime).toISOString();

      await apiSchedulePost({
        job_id: job?.id,
        image_url: resolvedImage.startsWith("data:") ? undefined : resolvedImage,
        platforms,
        caption: caption.trim(),
        hashtags: hashtags.trim(),
        scheduled_at: scheduledAt,
        auto_slot: mode === "schedule" && useAutoSlot,
      });

      setFeedback({
        ok: true,
        text:
          mode === "publish"
            ? `✓ Posted live to ${platforms.join(", ")}!`
            : `✓ Scheduled — auto-publishes at peak time.`,
      });
    } catch (err: unknown) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "Failed. Try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const isDone = job?.status === "done";
  const hasImage = !!resolvedImage;

  if (!isDone && !hasImage) return null; // hide until image is ready

  return (
    <div
      style={{
        marginTop: 10,
        borderRadius: 16,
        overflow: "hidden",
        border: "1px solid #e2e8f0",
        background: "#ffffff",
        boxShadow: "0 4px 24px rgba(0,0,0,0.07)",
      }}
    >
      {/* ── ONE-CLICK ACTION BAR ─────────────────────────────────── */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        {/* Thumbnail */}
        {resolvedImage && (
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 8,
              backgroundImage: `url(${resolvedImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              flexShrink: 0,
              border: "2px solid rgba(255,255,255,0.15)",
            }}
          />
        )}

        {/* Platform pills */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {PLATFORMS.map((p) => {
            const sel = platforms.includes(p.id);
            const connected = !!socialStatus?.platforms?.[p.id]?.connected;
            return (
              <button
                key={p.id}
                onClick={() => toggle(p.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "5px 10px",
                  borderRadius: 20,
                  border: `1.5px solid ${sel ? p.color : "rgba(255,255,255,0.2)"}`,
                  background: sel ? `${p.color}22` : "rgba(255,255,255,0.06)",
                  color: sel ? p.color : "rgba(255,255,255,0.5)",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  position: "relative",
                }}
              >
                {p.icon(13)}
                <span>{p.shortLabel}</span>
                {connected && (
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: "#22c55e",
                      flexShrink: 0,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div style={{ flex: 1 }} />

        {/* Publish Now */}
        <button
          onClick={() => submit("publish")}
          disabled={submitting}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            padding: "9px 18px",
            borderRadius: 10,
            border: "none",
            background: submitting && lastAction === "publish"
              ? "#475569"
              : "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
            color: "#fff",
            fontSize: "0.84rem",
            fontWeight: 700,
            cursor: submitting ? "not-allowed" : "pointer",
            boxShadow: "0 4px 12px rgba(37,99,235,0.35)",
            whiteSpace: "nowrap",
          }}
        >
          <Send size={15} />
          {submitting && lastAction === "publish" ? "Posting…" : "Post Now"}
        </button>

        {/* Auto-Schedule */}
        <button
          onClick={() => submit("schedule")}
          disabled={submitting}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            padding: "9px 18px",
            borderRadius: 10,
            border: "none",
            background: submitting && lastAction === "schedule"
              ? "#475569"
              : "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
            color: "#fff",
            fontSize: "0.84rem",
            fontWeight: 700,
            cursor: submitting ? "not-allowed" : "pointer",
            boxShadow: "0 4px 12px rgba(234,88,12,0.35)",
            whiteSpace: "nowrap",
          }}
        >
          <Sparkles size={15} />
          {submitting && lastAction === "schedule" ? "Scheduling…" : "Auto-Schedule"}
        </button>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? "Collapse" : "Edit caption & options"}
          style={{
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 8,
            color: "rgba(255,255,255,0.6)",
            cursor: "pointer",
            padding: "7px 10px",
            fontSize: "0.78rem",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          {expanded ? <X size={13} /> : <span>✏ Edit</span>}
        </button>
      </div>

      {/* ── FEEDBACK BANNER ──────────────────────────────────────── */}
      {feedback && (
        <div
          style={{
            padding: "10px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            background: feedback.ok ? "#ecfdf5" : "#fef2f2",
            borderBottom: `1px solid ${feedback.ok ? "#a7f3d0" : "#fecaca"}`,
            fontSize: "0.83rem",
            color: feedback.ok ? "#065f46" : "#991b1b",
            fontWeight: 600,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Check size={15} />
            <span>{feedback.text}</span>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {feedback.ok && onNavigateSchedule && (
              <button
                onClick={onNavigateSchedule}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.78rem", color: "#065f46", fontWeight: 700 }}
              >
                View Queue →
              </button>
            )}
            <button
              onClick={() => setFeedback(null)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* ── EXPANDED EDITOR ──────────────────────────────────────── */}
      {expanded && (
        <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Image + Caption row */}
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            {/* Thumbnail / upload */}
            <div style={{ flexShrink: 0 }}>
              <div
                onClick={() => fileRef.current?.click()}
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 10,
                  border: resolvedImage ? "2px solid #e2e8f0" : "2px dashed #cbd5e1",
                  backgroundImage: resolvedImage ? `url(${resolvedImage})` : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  background: resolvedImage ? undefined : "#f8fafc",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  overflow: "hidden",
                  position: "relative",
                }}
                title="Click to change image"
              >
                {!resolvedImage && (
                  <div style={{ textAlign: "center", color: "#94a3b8" }}>
                    <Upload size={18} />
                    <div style={{ fontSize: "0.6rem", marginTop: 2, fontWeight: 600 }}>Attach</div>
                  </div>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} style={{ display: "none" }} />
              {resolvedImage && (
                <button
                  onClick={() => fileRef.current?.click()}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.68rem", color: "#0284c7", fontWeight: 600, marginTop: 3, display: "flex", alignItems: "center", gap: 2, padding: 0 }}
                >
                  <RefreshCw size={10} /> Change
                </button>
              )}
            </div>

            {/* Caption */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>
                Caption
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={3}
                placeholder="Your caption (auto-filled from AI…)"
                style={{
                  width: "100%", padding: "8px 10px", borderRadius: 9,
                  border: "1px solid #cbd5e1", fontSize: "0.82rem", fontFamily: "inherit",
                  resize: "vertical", boxSizing: "border-box", lineHeight: 1.5, color: "#0f172a",
                }}
              />
            </div>
          </div>

          {/* Hashtags */}
          <div>
            <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>
              Hashtags
            </label>
            <input
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="#AI #ZorvynAI #SocialMedia"
              style={{ width: "100%", padding: "7px 10px", borderRadius: 9, border: "1px solid #cbd5e1", fontSize: "0.82rem", boxSizing: "border-box" }}
            />
          </div>

          {/* Channel selector */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <label style={{ fontSize: "0.72rem", fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Channels
              </label>
              <button
                onClick={() => setConnectOpen(true)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.73rem", color: "#ea580c", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                <ShieldCheck size={12} /> Connect Accounts
              </button>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {PLATFORMS.map((p) => {
                const sel = platforms.includes(p.id);
                const connected = !!socialStatus?.platforms?.[p.id]?.connected;
                return (
                  <button
                    key={p.id}
                    onClick={() => toggle(p.id)}
                    style={{
                      flex: 1,
                      display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                      padding: "8px 6px", borderRadius: 10,
                      border: sel ? `2px solid ${p.color}` : "1px solid #e2e8f0",
                      background: sel ? p.bg : "#fafafa",
                      cursor: "pointer", transition: "all 0.15s",
                    }}
                  >
                    {p.icon(16)}
                    <span style={{ fontSize: "0.72rem", fontWeight: 700, color: sel ? p.text : "#64748b" }}>{p.label}</span>
                    <span style={{ fontSize: "0.63rem", color: connected ? "#16a34a" : "#94a3b8", fontWeight: 600 }}>
                      {connected ? "● Connected" : "○ Not linked"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schedule options */}
          <div style={{ padding: "12px 14px", borderRadius: 11, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Zap size={14} color="#ea580c" />
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0f172a" }}>AI Peak Time</span>
                <span style={{ fontSize: "0.72rem", color: "#64748b" }}>10:00 AM / 6:30 PM optimal slots</span>
              </div>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: "0.78rem", color: "#475569", userSelect: "none" }}>
                <input
                  type="checkbox"
                  checked={useAutoSlot}
                  onChange={(e) => setUseAutoSlot(e.target.checked)}
                  style={{ accentColor: "#ea580c" }}
                />
                Auto-slot
              </label>
            </div>
            {!useAutoSlot && (
              <div style={{ marginTop: 10 }}>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "#64748b", marginBottom: 4 }}>
                  CUSTOM DATE & TIME
                </label>
                <input
                  type="datetime-local"
                  value={customDateTime}
                  onChange={(e) => setCustomDateTime(e.target.value)}
                  style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.82rem", boxSizing: "border-box" }}
                />
              </div>
            )}
          </div>

          {/* Footer action row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button
              onClick={() => submit("publish")}
              disabled={submitting}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                padding: "11px 14px", borderRadius: 10,
                border: "1px solid #cbd5e1", background: "#ffffff", color: "#334155",
                fontSize: "0.84rem", fontWeight: 700,
                cursor: submitting ? "not-allowed" : "pointer", opacity: submitting ? 0.6 : 1,
              }}
            >
              <Send size={15} color="#2563eb" />
              {submitting && lastAction === "publish" ? "Posting…" : "Publish Now"}
            </button>
            <button
              onClick={() => submit("schedule")}
              disabled={submitting}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                padding: "11px 14px", borderRadius: 10,
                border: "none", background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)", color: "#fff",
                fontSize: "0.84rem", fontWeight: 700,
                cursor: submitting ? "not-allowed" : "pointer",
                boxShadow: "0 4px 12px rgba(234,88,12,0.28)", opacity: submitting ? 0.7 : 1,
              }}
            >
              <Sparkles size={15} />
              {submitting && lastAction === "schedule" ? "Queuing…" : useAutoSlot ? "Auto-Schedule" : "Schedule Post"}
            </button>
          </div>

          {onNavigateSchedule && (
            <div style={{ textAlign: "center" }}>
              <button
                onClick={onNavigateSchedule}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.75rem", color: "#94a3b8", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                <Calendar size={12} /> View full schedule queue →
              </button>
            </div>
          )}
        </div>
      )}

      <SocialConnectModal
        isOpen={connectOpen}
        onClose={() => { setConnectOpen(false); refreshStatus(); }}
        onUpdate={refreshStatus}
      />
    </div>
  );
}
