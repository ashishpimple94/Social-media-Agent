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
  Plus,
  ChevronDown,
  ChevronUp,
  Images,
} from "./Icons";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import {
  apiListSchedules,
  apiPublishScheduleNow,
  apiCancelSchedule,
  apiSchedulePost,
  apiGetConnectedPlatforms,
  listGenerations,
  ScheduledPost,
  JobResponse,
  ConnectedPlatformsResponse,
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
  const [selectedJob, setSelectedJob] = useState<JobResponse | null>(null);
  const [showHistoryPicker, setShowHistoryPicker] = useState<boolean>(false);

  // Recent generated images to pick from
  const [recentJobs, setRecentJobs] = useState<JobResponse[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);

  const fetchRecentJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const res = await listGenerations(12, 0);
      const done = (res.items || []).filter(
        (j: JobResponse) => (j.status === "done" || (j.status === "failed" && j.image_urls?.length > 0)) && j.image_urls?.length > 0
      );
      setRecentJobs(done);
    } catch {}
    finally { setJobsLoading(false); }
  }, []);

  const fetchQueue = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const res = await apiListSchedules(filter === "all" ? undefined : filter);
      setPosts(res.items || []);
      setTotal(res.total || 0);
      setScheduledCount(res.scheduled_count || 0);
      setPublishedCount(res.published_count || 0);
    } catch (e) {
      console.error("Failed to load schedules", e);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchQueue();
    fetchRecentJobs();
  }, [fetchQueue, fetchRecentJobs]);

  const refreshQueue = useCallback(() => { void fetchQueue(false); }, [fetchQueue]);
  useRealtimeEvents({ onScheduleUpdate: refreshQueue });
  useEffect(() => {
    const timer = window.setInterval(refreshQueue, 10000);
    return () => window.clearInterval(timer);
  }, [refreshQueue]);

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
                Review and approve drafts in Creative Studio. Scheduled posts publish at the selected time.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={() => void fetchQueue()}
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
            onClick={() => setShowHistoryPicker((v) => !v)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 10,
              border: `1.5px solid ${showHistoryPicker ? "#ea580c" : "#e2e8f0"}`,
              background: showHistoryPicker ? "#fff7ed" : "#ffffff",
              color: showHistoryPicker ? "#ea580c" : "#475569",
              fontSize: "0.88rem",
              fontWeight: 700,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            <Images size={16} />
            <span>My Generations</span>
            {showHistoryPicker ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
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

      {/* ── MY GENERATIONS PICKER (always accessible) ──────────────── */}
      {showHistoryPicker && (
        <div style={{
          marginBottom: 24,
          borderRadius: 16,
          border: "1.5px solid #fed7aa",
          background: "#fff7ed",
          padding: "18px 20px",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                Your Generated Images
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "0.78rem", color: "#64748b" }}>
                Click any image to schedule it or post it instantly to social media
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setSelectedJob(null); setIsModalOpen(true); }}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 14px", borderRadius: 9, border: "1px solid #e2e8f0",
                background: "#fff", color: "#475569", fontSize: "0.8rem", fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Upload size={13} /> Upload other image
            </button>
          </div>

          {jobsLoading ? (
            <div style={{ textAlign: "center", padding: "20px 0", color: "#64748b", fontSize: "0.85rem" }}>
              <RefreshCw size={18} style={{ animation: "spin 1s linear infinite", marginRight: 8 }} />
              Loading your generations...
            </div>
          ) : recentJobs.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px 0", color: "#94a3b8", fontSize: "0.85rem" }}>
              No generated images found. Go to <strong>Create Visual</strong> tab to generate your first image.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => { setSelectedJob(job); setIsModalOpen(true); }}
                  style={{
                    borderRadius: 12, overflow: "hidden", cursor: "pointer",
                    border: "2px solid #e2e8f0", background: "#0f172a",
                    transition: "all 0.15s", position: "relative",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = "#ea580c";
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = "#e2e8f0";
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                  }}
                >
                  <img
                    src={job.image_urls[0]}
                    alt={job.request?.prompt || "Generated image"}
                    loading="lazy"
                    decoding="async"
                    style={{ width: "100%", aspectRatio: "1/1", objectFit: "cover", display: "block" }}
                  />
                  <div style={{
                    position: "absolute", bottom: 0, left: 0, right: 0,
                    background: "linear-gradient(transparent, rgba(0,0,0,0.80))",
                    padding: "24px 8px 8px", color: "#fff",
                  }}>
                    <div style={{
                      fontSize: "0.65rem", fontWeight: 700, opacity: 0.9, lineHeight: 1.3,
                      overflow: "hidden", display: "-webkit-box",
                      WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const,
                    }}>
                      {job.campaign_name || (job.request?.prompt || "").slice(0, 40)}
                    </div>
                  </div>
                  <div style={{
                    position: "absolute", top: 7, right: 7,
                    background: "rgba(234,88,12,0.92)", color: "#fff",
                    borderRadius: 20, padding: "3px 10px",
                    fontSize: "0.65rem", fontWeight: 700,
                    backdropFilter: "blur(4px)",
                  }}>
                    + Post
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
        <div>
          {/* Empty / no scheduled posts yet */}
          {recentJobs.length === 0 ? (
            <div style={{
              textAlign: "center", padding: "60px 20px",
              background: "#ffffff", borderRadius: 16, border: "1px dashed #cbd5e1",
            }}>
              <div style={{ width: 56, height: 56, borderRadius: 28, background: "#fff7ed",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                color: "#ea580c", marginBottom: 12 }}>
                <Calendar size={28} />
              </div>
              <h3 style={{ margin: "0 0 6px", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                No posts yet
              </h3>
              <p style={{ margin: "0 0 20px", fontSize: "0.85rem", color: "#64748b", maxWidth: 360,
                marginLeft: "auto", marginRight: "auto", lineHeight: 1.5 }}>
                Generate a visual on <strong>Create Visual</strong> tab, then come here to post it — or upload any image directly.
              </p>
              <button
                onClick={() => { setSelectedJob(null); setIsModalOpen(true); }}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "12px 28px", borderRadius: 12, border: "none",
                  background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                  color: "#fff", fontSize: "0.9rem", fontWeight: 700, cursor: "pointer",
                  boxShadow: "0 4px 16px rgba(234,88,12,0.35)",
                }}
              >
                <Upload size={17} /> Upload Image & Post
              </button>
            </div>
          ) : (
            <div style={{
              textAlign: "center", padding: "48px 20px",
              background: "#ffffff", borderRadius: 16, border: "1px dashed #fed7aa",
            }}>
              <div style={{ width: 56, height: 56, borderRadius: 28, background: "#fff7ed",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                color: "#ea580c", marginBottom: 12 }}>
                <Calendar size={28} />
              </div>
              <h3 style={{ margin: "0 0 6px", fontSize: "1.05rem", fontWeight: 700, color: "#0f172a" }}>
                No {filter === "all" ? "" : filter} posts yet
              </h3>
              <p style={{ margin: "0 0 16px", fontSize: "0.82rem", color: "#64748b" }}>
                Click <strong>My Generations</strong> above to pick an image and schedule it.
              </p>
              <button
                onClick={() => setShowHistoryPicker(true)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "10px 24px", borderRadius: 10, border: "none",
                  background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                  color: "#fff", fontSize: "0.88rem", fontWeight: 700, cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(234,88,12,0.3)",
                }}
              >
                <Images size={16} /> Pick from My Generations
              </button>
            </div>
          )}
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
                  {post.error_message && (
                    <p style={{ margin: "4px 0", fontSize: "0.8rem", color: "#b91c1c" }}>
                      {post.error_message}
                    </p>
                  )}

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
        onClose={() => { setIsModalOpen(false); setSelectedJob(null); }}
        job={selectedJob}
        onSuccess={fetchQueue}
      />
    </div>
  );
}
