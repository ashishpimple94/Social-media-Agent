"use client";

import React, { useState, useEffect, useRef } from "react";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import { Calendar, Clock, Zap, Check, X, Sparkles, Send, ShieldCheck, Upload, RefreshCw } from "./Icons";
import { apiSchedulePost, apiGetConnectedPlatforms, JobResponse, ConnectedPlatformsResponse } from "../lib/api";
import { SocialConnectModal } from "./SocialConnectModal";

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  job?: JobResponse | null;
  imageUrl?: string;
  defaultCaption?: string;
  defaultHashtags?: string;
  onSuccess?: () => void;
}

export function ScheduleModal({
  isOpen,
  onClose,
  job,
  imageUrl,
  defaultCaption = "",
  defaultHashtags = "",
  onSuccess,
}: ScheduleModalProps) {
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["instagram", "linkedin", "facebook"]);
  const [caption, setCaption] = useState<string>(
    job?.caption || defaultCaption || "Excited to share our newest breakthrough with the community!"
  );
  const [hashtags, setHashtags] = useState<string>(
    job?.hashtags || defaultHashtags || "#AI #GenAI #TechInnovation #ZorvynAI"
  );
  const [useAutoSlot, setUseAutoSlot] = useState<boolean>(true);
  
  // Default to tomorrow 10:00 AM local
  const getDefaultDateTime = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  };

  const [scheduledDateTime, setScheduledDateTime] = useState<string>(getDefaultDateTime());
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [publishImmediate, setPublishImmediate] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [socialStatus, setSocialStatus] = useState<ConnectedPlatformsResponse | null>(null);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState<boolean>(false);

  const [selectedImage, setSelectedImage] = useState<string>(
    imageUrl || (job?.image_urls && job.image_urls[0]) || ""
  );
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setUploadedDataUrl(result);
      setSelectedImage(result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (imageUrl) {
      setSelectedImage(imageUrl);
    } else if (job?.image_urls && job.image_urls.length > 0) {
      setSelectedImage(job.image_urls[0]);
    }
  }, [imageUrl, job]);

  const checkSocialAccounts = async () => {
    try {
      const res = await apiGetConnectedPlatforms();
      setSocialStatus(res);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkSocialAccounts();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const resolvedImage = imageUrl || (job?.image_urls && job.image_urls[0]) || "";

  const togglePlatform = (p: string) => {
    if (selectedPlatforms.includes(p)) {
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter((item) => item !== p));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, p]);
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const scheduledUtc = publishImmediate
        ? new Date().toISOString()
        : useAutoSlot
        ? new Date(Date.now() + 1000 * 60 * 60).toISOString() // 1 hour out or smart slot
        : new Date(scheduledDateTime).toISOString();

      const post = await apiSchedulePost({
        job_id: job?.id,
        image_url: (uploadedDataUrl || selectedImage || resolvedImage).startsWith("data:")
          ? undefined
          : (uploadedDataUrl || selectedImage || resolvedImage),
        platforms: selectedPlatforms,
        caption: caption.trim(),
        hashtags: hashtags.trim(),
        scheduled_at: scheduledUtc,
        auto_slot: useAutoSlot && !publishImmediate,
      });

      if (post.status === "failed") {
        onSuccess?.();
        setStatusMessage({ type: "error", text: post.error_message || "Publishing failed." });
        return;
      }

      setStatusMessage({
        type: "success",
        text: post.status === "published"
          ? post.error_message || "Post published to your connected accounts."
          : publishImmediate
          ? "Publishing started. Follow its status in the scheduler."
          : `Post scheduled for ${new Date(post.scheduled_at).toLocaleString()}.`,
      });

      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 1800);
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.message || "Failed to schedule post. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="schedule-modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="schedule-modal-card"
        style={{
          background: "#ffffff",
          borderRadius: 20,
          width: "100%",
          maxWidth: 620,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          animation: "scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "#ea580c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <Calendar size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                Autonomous Post Scheduler
              </h3>
              <p style={{ margin: 0, fontSize: "0.78rem", color: "#64748b" }}>
                Auto-publish generated visual to Instagram, LinkedIn & Facebook
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#94a3b8",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleScheduleSubmit} style={{ padding: "20px 24px" }}>
          {statusMessage && (
            <div
              style={{
                marginBottom: 16,
                padding: "10px 14px",
                borderRadius: 10,
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: statusMessage.type === "success" ? "#ecfdf5" : "#fef2f2",
                color: statusMessage.type === "success" ? "#065f46" : "#991b1b",
                border: `1px solid ${statusMessage.type === "success" ? "#a7f3d0" : "#fecaca"}`,
              }}
            >
              <Check size={16} />
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* 1. Target Channels Selection */}
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#334155" }}>
                TARGET SOCIAL CHANNELS
              </label>
              <button
                type="button"
                onClick={() => setIsConnectModalOpen(true)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "0.74rem",
                  color: "#ea580c",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={14} /> Connect Accounts
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
              {/* Instagram */}
              <button
                type="button"
                onClick={() => togglePlatform("instagram")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  padding: "10px 14px",
                  borderRadius: 12,
                  border: selectedPlatforms.includes("instagram") ? "2px solid #e1306c" : "1px solid #e2e8f0",
                  background: selectedPlatforms.includes("instagram") ? "#fdf2f8" : "#ffffff",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  color: selectedPlatforms.includes("instagram") ? "#be185d" : "#64748b",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <InstagramIcon size={16} />
                  <span>Instagram</span>
                </div>
                <span style={{ fontSize: "0.68rem", color: socialStatus?.platforms?.instagram?.connected ? "#16a34a" : "#94a3b8" }}>
                  {socialStatus?.platforms?.instagram?.connected ? "● Connected" : "○ Not Linked"}
                </span>
              </button>

              {/* LinkedIn */}
              <button
                type="button"
                onClick={() => togglePlatform("linkedin")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  padding: "10px 14px",
                  borderRadius: 12,
                  border: selectedPlatforms.includes("linkedin") ? "2px solid #0077b5" : "1px solid #e2e8f0",
                  background: selectedPlatforms.includes("linkedin") ? "#f0f9ff" : "#ffffff",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  color: selectedPlatforms.includes("linkedin") ? "#0369a1" : "#64748b",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <LinkedInIcon size={16} />
                  <span>LinkedIn</span>
                </div>
                <span style={{ fontSize: "0.68rem", color: socialStatus?.platforms?.linkedin?.connected ? "#16a34a" : "#94a3b8" }}>
                  {socialStatus?.platforms?.linkedin?.connected ? "● Connected" : "○ Not Linked"}
                </span>
              </button>

              {/* Facebook */}
              <button
                type="button"
                onClick={() => togglePlatform("facebook")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  padding: "10px 14px",
                  borderRadius: 12,
                  border: selectedPlatforms.includes("facebook") ? "2px solid #1877f2" : "1px solid #e2e8f0",
                  background: selectedPlatforms.includes("facebook") ? "#eff6ff" : "#ffffff",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  color: selectedPlatforms.includes("facebook") ? "#1d4ed8" : "#64748b",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <FacebookIcon size={16} />
                  <span>Facebook</span>
                </div>
                <span style={{ fontSize: "0.68rem", color: socialStatus?.platforms?.facebook?.connected ? "#16a34a" : "#94a3b8" }}>
                  {socialStatus?.platforms?.facebook?.connected ? "● Connected" : "○ Not Linked"}
                </span>
              </button>
            </div>
          </div>

          {/* 2. Visual Selector (if multiple images generated) */}
          {job?.image_urls && job.image_urls.length > 1 && (
            <div style={{ marginBottom: 18 }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                SELECT VISUAL TO PUBLISH ({job.image_urls.length} Generated)
              </label>
              <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
                {job.image_urls.map((url, idx) => {
                  const isSelected = selectedImage === url;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(url)}
                      style={{
                        padding: 0,
                        border: isSelected ? "3px solid #ea580c" : "2px solid #e2e8f0",
                        borderRadius: 12,
                        overflow: "hidden",
                        width: 72,
                        height: 72,
                        cursor: "pointer",
                        position: "relative",
                        flexShrink: 0,
                        background: "#0f172a",
                      }}
                    >
                      <img
                        src={url}
                        alt={`Variation ${idx + 1}`}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                      {isSelected && (
                        <div
                          style={{
                            position: "absolute",
                            bottom: 2,
                            right: 2,
                            background: "#ea580c",
                            color: "#fff",
                            borderRadius: "50%",
                            width: 18,
                            height: 18,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.65rem",
                          }}
                        >
                          ✓
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Media Preview & Caption Box */}
          <div style={{ display: "grid", gridTemplateColumns: (selectedImage || resolvedImage) ? "90px 1fr" : "1fr", gap: 14, marginBottom: 18 }}>
            <div>
              {/* Upload zone / preview */}
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: 12,
                  overflow: "hidden",
                  border: (selectedImage || resolvedImage)
                    ? "1px solid #cbd5e1"
                    : "2px dashed #cbd5e1",
                  background: (selectedImage || resolvedImage) ? "#0f172a" : "#f8fafc",
                  flexShrink: 0,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                }}
                title="Click to upload an image"
              >
                {(selectedImage || resolvedImage) ? (
                  <img
                    src={selectedImage || resolvedImage}
                    alt="Post preview"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div style={{ textAlign: "center", color: "#94a3b8", padding: 8 }}>
                    <Upload size={22} />
                    <div style={{ fontSize: "0.68rem", marginTop: 4, fontWeight: 600 }}>
                      Upload Image
                    </div>
                    <div style={{ fontSize: "0.60rem", color: "#cbd5e1", marginTop: 2 }}>
                      JPG, PNG
                    </div>
                  </div>
                )}
              </div>
              {(selectedImage || resolvedImage) && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    marginTop: 4,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.68rem",
                    color: "#0284c7",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: 3,
                    padding: 0,
                  }}
                >
                  <RefreshCw size={10} /> Change
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                POST CAPTION
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={3}
                required
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  fontSize: "0.84rem",
                  fontFamily: "inherit",
                  resize: "vertical",
                  boxSizing: "border-box",
                }}
                placeholder="Write your high-impact caption here..."
              />
            </div>
          </div>

          {/* 3. Hashtags */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              HASHTAGS (OPTIONAL)
            </label>
            <input
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                fontSize: "0.84rem",
                boxSizing: "border-box",
              }}
              placeholder="#AI #TechInnovation #BangaloreTech"
            />
          </div>

          {/* 4. Scheduling Options */}
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              marginBottom: 20,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Zap size={16} color="#ea580c" />
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0f172a" }}>
                  AI Engagement Peak Time
                </span>
              </div>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: "0.8rem", color: "#475569" }}>
                <input
                  type="checkbox"
                  checked={useAutoSlot}
                  disabled={publishImmediate}
                  onChange={(e) => setUseAutoSlot(e.target.checked)}
                />
                Auto-Slot (Optimal 10:00 AM / 6:30 PM)
              </label>
            </div>

            {!useAutoSlot && !publishImmediate && (
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: 4 }}>
                  CHOOSE DATE & TIME
                </label>
                <input
                  type="datetime-local"
                  value={scheduledDateTime}
                  onChange={(e) => setScheduledDateTime(e.target.value)}
                  style={{
                    padding: "7px 10px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: "0.82rem",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <button
              type="button"
              onClick={() => {
                setPublishImmediate(true);
                handleScheduleSubmit({ preventDefault: () => {} } as any);
              }}
              disabled={isSubmitting}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "10px 16px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Send size={14} color="#ea580c" />
              <span>Publish Instantly</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 22px",
                borderRadius: 10,
                border: "none",
                background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                color: "#ffffff",
                fontSize: "0.88rem",
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(234, 88, 12, 0.3)",
              }}
            >
              <Sparkles size={16} />
              <span>{isSubmitting ? "Queuing Post..." : "Schedule Autopilot Post"}</span>
            </button>
          </div>
        </form>
      </div>

      <SocialConnectModal
        isOpen={isConnectModalOpen}
        onClose={() => {
          setIsConnectModalOpen(false);
          checkSocialAccounts();
        }}
        onUpdate={checkSocialAccounts}
      />
    </div>
  );
}
