"use client";

import React, { useState, useEffect } from "react";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import { ShieldCheck, Calendar, Clock, Zap, Check, Sparkles, Send, ArrowRight } from "./Icons";
import {
  apiGetConnectedPlatforms,
  apiSchedulePost,
  apiListSchedules,
  ConnectedPlatformsResponse,
  ScheduledPost,
} from "../lib/api";
import { SocialConnectModal } from "./SocialConnectModal";

interface DashboardSocialManagerProps {
  onNavigateSchedule?: () => void;
  onNavigateCreate?: () => void;
}

export function DashboardSocialManager({
  onNavigateSchedule,
  onNavigateCreate,
}: DashboardSocialManagerProps) {
  const [socialStatus, setSocialStatus] = useState<ConnectedPlatformsResponse | null>(null);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [upcomingPosts, setUpcomingPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Dispatch form state
  const [quickCaption, setQuickCaption] = useState("");
  const [quickHashtags, setQuickHashtags] = useState("#AI #GenAI #Tech #Innovation");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([
    "instagram",
    "linkedin",
    "facebook",
  ]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statusRes, schedRes] = await Promise.allSettled([
        apiGetConnectedPlatforms(),
        apiListSchedules("scheduled"),
      ]);
      if (statusRes.status === "fulfilled") setSocialStatus(statusRes.value);
      if (schedRes.status === "fulfilled") setUpcomingPosts(schedRes.value.items.slice(0, 4));
    } catch (e) {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const togglePlatform = (plat: string) => {
    if (selectedPlatforms.includes(plat)) {
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter((p) => p !== plat));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, plat]);
    }
  };

  const handleQuickPublish = async (immediate: boolean) => {
    if (!quickCaption.trim()) {
      setFeedback({ type: "error", text: "Please enter a post caption before publishing." });
      return;
    }
    setIsPublishing(true);
    setFeedback(null);
    try {
      const scheduledUtc = immediate
        ? new Date().toISOString()
        : new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour out

      await apiSchedulePost({
        caption: quickCaption.trim(),
        hashtags: quickHashtags.trim(),
        platforms: selectedPlatforms,
        scheduled_at: scheduledUtc,
        auto_slot: !immediate,
      });

      setFeedback({
        type: "success",
        text: immediate
          ? "✓ Successfully broadcasted live across selected channels!"
          : "✓ Scheduled to Autopilot queue for next optimal engagement slot!",
      });
      setQuickCaption("");
      loadData();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to dispatch post." });
    } finally {
      setIsPublishing(false);
    }
  };

  const platforms = [
    {
      id: "linkedin",
      title: "LinkedIn",
      icon: <LinkedInIcon size={20} />,
      color: "#0a66c2",
      badge: "Professional Network",
      connected: !!socialStatus?.platforms?.linkedin?.connected,
      accountName: socialStatus?.platforms?.linkedin?.account_name || "Personal / Page",
    },
    {
      id: "instagram",
      title: "Instagram",
      icon: <InstagramIcon size={20} />,
      color: "#e1306c",
      badge: "Visual Feeds & Reels",
      connected: !!socialStatus?.platforms?.instagram?.connected,
      accountName: socialStatus?.platforms?.instagram?.account_name || "Business Account",
    },
    {
      id: "facebook",
      title: "Facebook",
      icon: <FacebookIcon size={20} />,
      color: "#1877f2",
      badge: "Company Page",
      connected: !!socialStatus?.platforms?.facebook?.connected,
      accountName: socialStatus?.platforms?.facebook?.account_name || "Official Page",
    },
  ];

  return (
    <div style={{ marginTop: 24, marginBottom: 24 }}>
      {/* Section Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                background: "rgba(234, 88, 12, 0.12)",
                color: "#ea580c",
                padding: "3px 10px",
                borderRadius: 999,
                fontSize: "0.74rem",
                fontWeight: 800,
                letterSpacing: "0.04em",
              }}
            >
              MULTI-CHANNEL BROADCAST CENTER
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "#16a34a",
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "#16a34a",
                }}
              />
              Live Dispatch Active
            </span>
          </div>
          <h2 style={{ fontSize: "1.35rem", fontWeight: 800, color: "#0f172a", margin: "4px 0 2px 0" }}>
            Connected Social Accounts & Autopilot Scheduler
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#64748b", margin: 0 }}>
            Real-time status of your social networks, 1-click publishing, and automated campaign queue.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsConnectModalOpen(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 18px",
            borderRadius: 10,
            background: "#0f172a",
            color: "#ffffff",
            fontSize: "0.84rem",
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(15, 23, 42, 0.15)",
          }}
        >
          <ShieldCheck size={16} /> Manage OAuth Tokens
        </button>
      </div>

      {/* 1. Connected Channels Live Bar */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 14,
          marginBottom: 18,
        }}
      >
        {platforms.map((p) => (
          <div
            key={p.id}
            style={{
              background: "#ffffff",
              border: `1px solid ${p.connected ? "#bbf7d0" : "#e2e8f0"}`,
              borderRadius: 14,
              padding: "16px 18px",
              boxShadow: "0 2px 10px rgba(0, 0, 0, 0.03)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              transition: "all 0.2s ease",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${p.color}15`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {p.icon}
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h4 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#0f172a" }}>
                    {p.title}
                  </h4>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "2px 8px",
                      borderRadius: 999,
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      background: p.connected ? "#dcfce7" : "#f1f5f9",
                      color: p.connected ? "#15803d" : "#64748b",
                    }}
                  >
                    {p.connected ? "● Connected" : "○ Not Linked"}
                  </span>
                </div>
                <p style={{ margin: "2px 0 0 0", fontSize: "0.75rem", color: "#64748b" }}>
                  {p.connected ? p.accountName : p.badge}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsConnectModalOpen(true)}
              style={{
                fontSize: "0.76rem",
                fontWeight: 700,
                color: p.connected ? "#0f172a" : p.color,
                background: p.connected ? "#f8fafc" : `${p.color}15`,
                border: "1px solid #e2e8f0",
                padding: "6px 12px",
                borderRadius: 8,
                cursor: "pointer",
              }}
            >
              {p.connected ? "Config" : "Connect"}
            </button>
          </div>
        ))}
      </div>

      {/* 2. Split Workspace: Direct Dispatch Hub (Left) + Autopilot Calendar Stream (Right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
          gap: 18,
        }}
      >
        {/* Left: Instant Post & Autopilot Composer */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 16,
            border: "1px solid #e2e8f0",
            padding: 20,
            boxShadow: "0 2px 12px rgba(0, 0, 0, 0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: "#ea580c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ffffff",
                }}
              >
                <Zap size={16} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                  Autonomous Campaign Dispatcher
                </h3>
                <p style={{ margin: 0, fontSize: "0.74rem", color: "#64748b" }}>
                  1-Click multi-platform broadcast or schedule into peak engagement queue
                </p>
              </div>
            </div>
          </div>

          {feedback && (
            <div
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                fontSize: "0.8rem",
                fontWeight: 600,
                marginBottom: 12,
                background: feedback.type === "success" ? "#dcfce7" : "#fee2e2",
                color: feedback.type === "success" ? "#15803d" : "#b91c1c",
              }}
            >
              {feedback.text}
            </div>
          )}

          {/* Platform toggle row */}
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: "block",
                fontSize: "0.74rem",
                fontWeight: 700,
                color: "#475569",
                marginBottom: 6,
              }}
            >
              ACTIVE TARGET CHANNELS:
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              {platforms.map((p) => {
                const isSelected = selectedPlatforms.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlatform(p.id)}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "8px 10px",
                      borderRadius: 10,
                      border: isSelected ? `2px solid ${p.color}` : "1px solid #e2e8f0",
                      background: isSelected ? `${p.color}10` : "#ffffff",
                      color: isSelected ? p.color : "#64748b",
                      fontWeight: 700,
                      fontSize: "0.8rem",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {p.icon}
                    <span>{p.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Caption input */}
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: "block",
                fontSize: "0.74rem",
                fontWeight: 700,
                color: "#475569",
                marginBottom: 4,
              }}
            >
              POST HEADLINE & CAPTION:
            </label>
            <textarea
              rows={3}
              value={quickCaption}
              onChange={(e) => setQuickCaption(e.target.value)}
              placeholder="e.g. Announcing our newest AI milestone! Elevating visual workflows with zero friction..."
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                fontSize: "0.82rem",
                fontFamily: "inherit",
                resize: "vertical",
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          {/* Hashtags input */}
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: "0.74rem",
                fontWeight: 700,
                color: "#475569",
                marginBottom: 4,
              }}
            >
              HASHTAGS:
            </label>
            <input
              type="text"
              value={quickHashtags}
              onChange={(e) => setQuickHashtags(e.target.value)}
              style={{
                width: "100%",
                padding: "7px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: "0.82rem",
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              disabled={isPublishing}
              onClick={() => handleQuickPublish(true)}
              style={{
                flex: 1,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 16px",
                borderRadius: 10,
                background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                color: "#ffffff",
                border: "none",
                fontWeight: 700,
                fontSize: "0.84rem",
                cursor: isPublishing ? "not-allowed" : "pointer",
                boxShadow: "0 2px 8px rgba(37, 99, 235, 0.25)",
              }}
            >
              <Send size={15} />
              <span>{isPublishing ? "Publishing..." : "⚡ 1-Click Post Now"}</span>
            </button>

            <button
              type="button"
              disabled={isPublishing}
              onClick={() => handleQuickPublish(false)}
              style={{
                flex: 1,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 16px",
                borderRadius: 10,
                background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                color: "#ffffff",
                border: "none",
                fontWeight: 700,
                fontSize: "0.84rem",
                cursor: isPublishing ? "not-allowed" : "pointer",
                boxShadow: "0 2px 8px rgba(234, 88, 12, 0.25)",
              }}
            >
              <Sparkles size={15} />
              <span>Schedule Auto-Slot</span>
            </button>
          </div>
        </div>

        {/* Right: Autopilot Queue Stream */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 16,
            border: "1px solid #e2e8f0",
            padding: 20,
            boxShadow: "0 2px 12px rgba(0, 0, 0, 0.04)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: "#0284c7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ffffff",
                }}
              >
                <Calendar size={16} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                  Upcoming Autopilot Queue
                </h3>
                <p style={{ margin: 0, fontSize: "0.74rem", color: "#64748b" }}>
                  Posts queued for automatic broadcast
                </p>
              </div>
            </div>

            {onNavigateSchedule && (
              <button
                type="button"
                onClick={onNavigateSchedule}
                style={{
                  background: "none",
                  border: "none",
                  color: "#ea580c",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                Full Calendar <ArrowRight size={14} />
              </button>
            )}
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            {upcomingPosts.length === 0 ? (
              <div
                style={{
                  padding: "30px 16px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: 12,
                  border: "1px dashed #cbd5e1",
                  margin: "auto 0",
                }}
              >
                <Clock size={28} color="#94a3b8" />
                <p style={{ margin: "8px 0 4px 0", fontSize: "0.85rem", fontWeight: 700, color: "#334155" }}>
                  No Posts Currently Queued
                </p>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  Use the quick dispatcher on the left or generate a visual to schedule your next post.
                </p>
                {onNavigateCreate && (
                  <button
                    type="button"
                    onClick={onNavigateCreate}
                    style={{
                      marginTop: 12,
                      padding: "6px 14px",
                      borderRadius: 8,
                      background: "#ea580c",
                      color: "#ffffff",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Open Studio
                  </button>
                )}
              </div>
            ) : (
              upcomingPosts.map((post) => (
                <div
                  key={post.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    {post.image_url ? (
                      <img
                        src={post.image_url}
                        alt="Queued"
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 8,
                          objectFit: "cover",
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 8,
                          background: "#e2e8f0",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Clock size={16} color="#64748b" />
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.82rem",
                          fontWeight: 600,
                          color: "#0f172a",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {post.caption}
                      </p>
                      <span style={{ fontSize: "0.7rem", color: "#64748b" }}>
                        {new Date(post.scheduled_at).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>

                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 999,
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      background: "#ffedd5",
                      color: "#c2410c",
                      flexShrink: 0,
                    }}
                  >
                    Queued
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* OAuth Token Modal */}
      <SocialConnectModal
        isOpen={isConnectModalOpen}
        onClose={() => {
          setIsConnectModalOpen(false);
          loadData();
        }}
        onUpdate={loadData}
      />
    </div>
  );
}
