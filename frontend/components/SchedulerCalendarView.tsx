"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Calendar,
  Clock,
  Sparkles,
  Send,
  Trash2,
  CheckCircle2,
  RefreshCw,
  Zap,
  Activity,
  Upload,
} from "./Icons";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import {
  apiListSchedules,
  apiPublishScheduleNow,
  apiCancelSchedule,
  ScheduledPost,
} from "../lib/api";
import { ScheduleModal } from "./ScheduleModal";
import { useRealtimeEvents } from "../hooks/useRealtimeEvents";

export function SchedulerCalendarView() {
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [publishedCount, setPublishedCount] = useState<number>(0);
  const [filter, setFilter] = useState<"all" | "scheduled" | "published">("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await apiListSchedules(filter === "all" ? undefined : filter);
      setPosts(res.items || []);
      setTotal(res.total || 0);
      setScheduledCount(res.scheduled_count || 0);
      setPublishedCount(res.published_count || 0);
    } catch (e) {
      console.error("Failed to load schedules", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [filter]);

  // Live updates: re-fetch when a schedule_update event arrives
  useRealtimeEvents({
    onScheduleUpdate: () => {
      fetchQueue();
    },
    onJobUpdate: (event) => {
      // A job just finished — a new ScheduledPost may have been auto-created
      if (event.status === "done") fetchQueue();
    },
  });

  const handlePublishNow = async (id: string) => {
    setActionLoadingId(id);
    try {
      await apiPublishScheduleNow(id);
      await fetchQueue();
    } catch (e: any) {
      alert(e?.message || "Publish failed");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Are you sure you want to cancel this scheduled post?")) return;
    setActionLoadingId(id);
    try {
      await apiCancelSchedule(id);
      await fetchQueue();
    } catch (e: any) {
      alert(e?.message || "Cancel failed");
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="scheduler-calendar-view" style={{ padding: "24px 32px", maxWidth: 1200, margin: "0 auto" }}>
      {/* Top Banner / Metrics */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 4px 12px rgba(234, 88, 12, 0.3)",
              }}
            >
              <Calendar size={22} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px" }}>
                Autonomous Social Media Scheduler
              </h1>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                Agent auto-schedules posts after generation · publishes at peak engagement · updates live
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={fetchQueue}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "10px 14px",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              background: "#ffffff",
              color: "#475569",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 20px",
              borderRadius: 10,
              border: "none",
              background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
              color: "#ffffff",
              fontSize: "0.88rem",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(234, 88, 12, 0.35)",
            }}
          >
            <Upload size={16} />
            <span>+ Upload & Post</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 28 }}>
        <div style={{ background: "#ffffff", padding: 18, borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#ea580c", marginBottom: 6 }}>
            <Clock size={16} />
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.5px" }}>SCHEDULED IN QUEUE</span>
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0f172a" }}>{scheduledCount}</div>
          <span style={{ fontSize: "0.74rem", color: "#64748b" }}>Awaiting autonomous dispatch</span>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#16a34a", marginBottom: 6 }}>
            <CheckCircle2 size={16} />
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.5px" }}>PUBLISHED ALL-TIME</span>
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0f172a" }}>{publishedCount}</div>
          <span style={{ fontSize: "0.74rem", color: "#64748b" }}>Live on linked social channels</span>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#0284c7", marginBottom: 6 }}>
            <Zap size={16} />
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.5px" }}>ACTIVE CHANNELS</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
            <span style={{ color: "#e1306c" }} title="Instagram"><InstagramIcon size={20} /></span>
            <span style={{ color: "#0077b5" }} title="LinkedIn"><LinkedInIcon size={20} /></span>
            <span style={{ color: "#1877f2" }} title="Facebook"><FacebookIcon size={20} /></span>
          </div>
          <span style={{ fontSize: "0.74rem", color: "#64748b", marginTop: 6, display: "block" }}>Multi-channel autodispatch ready</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 18, borderBottom: "1px solid #e2e8f0", paddingBottom: 12 }}>
        <button
          type="button"
          onClick={() => setFilter("all")}
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            border: "none",
            background: filter === "all" ? "#0f172a" : "transparent",
            color: filter === "all" ? "#ffffff" : "#64748b",
            fontSize: "0.82rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          All Posts ({total})
        </button>
        <button
          type="button"
          onClick={() => setFilter("scheduled")}
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            border: "none",
            background: filter === "scheduled" ? "#ea580c" : "transparent",
            color: filter === "scheduled" ? "#ffffff" : "#64748b",
            fontSize: "0.82rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Upcoming Queue ({scheduledCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter("published")}
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            border: "none",
            background: filter === "published" ? "#16a34a" : "transparent",
            color: filter === "published" ? "#ffffff" : "#64748b",
            fontSize: "0.82rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Published History ({publishedCount})
        </button>
      </div>

      {/* Posts Queue List */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: "#64748b" }}>
          <RefreshCw size={24} style={{ animation: "spin 1s linear infinite" }} />
          <p style={{ marginTop: 10, fontSize: "0.9rem" }}>Loading schedule queue...</p>
        </div>
      ) : posts.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "60px 20px",
            background: "#ffffff",
            borderRadius: 16,
            border: "1px dashed #cbd5e1",
          }}
        >
          <div style={{ width: 56, height: 56, borderRadius: 28, background: "#fff7ed", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#ea580c", marginBottom: 12 }}>
            <Calendar size={28} />
          </div>
          <h3 style={{ margin: "0 0 6px", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
            No Scheduled Posts Yet
          </h3>
          <p style={{ margin: "0 0 20px", fontSize: "0.85rem", color: "#64748b", maxWidth: 420, marginLeft: "auto", marginRight: "auto", lineHeight: 1.5 }}>
            Upload any image + write a caption → click <strong>Post Now</strong> to publish instantly or <strong>Schedule</strong> to auto-publish at peak time.
          </p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "12px 28px",
              borderRadius: 12,
              border: "none",
              background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
              color: "#ffffff",
              fontSize: "0.9rem",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 4px 16px rgba(234,88,12,0.35)",
            }}
          >
            <Upload size={17} />
            Upload Image & Post
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {posts.map((post) => {
            const isDueOrPast = new Date(post.scheduled_at) <= new Date();
            const isScheduled = post.status === "scheduled";
            const isPublished = post.status === "published";

            return (
              <div
                key={post.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 14,
                  border: "1px solid #e2e8f0",
                  padding: 16,
                  display: "grid",
                  gridTemplateColumns: "100px 1fr auto",
                  gap: 16,
                  alignItems: "center",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
                }}
              >
                {/* Thumbnail */}
                <div
                  style={{
                    width: 100,
                    height: 90,
                    borderRadius: 10,
                    background: "#0f172a",
                    overflow: "hidden",
                    border: "1px solid #cbd5e1",
                    flexShrink: 0,
                  }}
                >
                  {post.image_url ? (
                    <img
                      src={post.image_url}
                      alt="Scheduled visual"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>
                      <Calendar size={24} />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        background:
                          post.status === "published"
                            ? "#ecfdf5"
                            : post.status === "scheduled"
                            ? "#fff7ed"
                            : "#f1f5f9",
                        color:
                          post.status === "published"
                            ? "#15803d"
                            : post.status === "scheduled"
                            ? "#c2410c"
                            : "#64748b",
                        border: `1px solid ${
                          post.status === "published"
                            ? "#bbf7d0"
                            : post.status === "scheduled"
                            ? "#fed7aa"
                            : "#e2e8f0"
                        }`,
                      }}
                    >
                      {post.status}
                    </span>

                    <span style={{ fontSize: "0.8rem", color: "#64748b", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Clock size={13} />
                      {new Date(post.scheduled_at).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>

                    {/* Platform badges */}
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 6 }}>
                      {post.platforms.map((p) => {
                        const pName = p.toLowerCase();
                        return (
                          <span key={p} style={{ color: pName === "instagram" ? "#e1306c" : pName === "linkedin" ? "#0077b5" : "#1877f2" }}>
                            {pName === "instagram" && <InstagramIcon size={14} />}
                            {pName === "linkedin" && <LinkedInIcon size={14} />}
                            {pName === "facebook" && <FacebookIcon size={14} />}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <p style={{ margin: "0 0 4px", fontSize: "0.88rem", fontWeight: 600, color: "#1e293b", lineHeight: 1.4 }}>
                    {post.caption}
                  </p>

                  {post.hashtags && (
                    <span style={{ fontSize: "0.76rem", color: "#0284c7", fontWeight: 500 }}>
                      {post.hashtags}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {isScheduled && (
                    <>
                      <button
                        type="button"
                        onClick={() => handlePublishNow(post.id)}
                        disabled={actionLoadingId === post.id}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 14px",
                          borderRadius: 8,
                          border: "none",
                          background: "#ea580c",
                          color: "#ffffff",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        <Send size={12} />
                        <span>{actionLoadingId === post.id ? "Publishing..." : "Publish Now"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCancel(post.id)}
                        disabled={actionLoadingId === post.id}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 8,
                          border: "1px solid #e2e8f0",
                          background: "#ffffff",
                          color: "#ef4444",
                          cursor: "pointer",
                        }}
                        title="Cancel post"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}

                  {isPublished && (
                    <span style={{ fontSize: "0.8rem", color: "#16a34a", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 size={16} /> Live
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Modal */}
      <ScheduleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchQueue}
      />
    </div>
  );
}
