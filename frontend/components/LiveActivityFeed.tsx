"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { RealtimeEvent, useRealtimeEvents } from "../hooks/useRealtimeEvents";
import { DashboardMetrics, apiGetDashboardMetrics } from "../lib/api";
import {
  Activity,
  Zap,
  Calendar,
  Check,
  Layers,
  RefreshCw,
  Sparkles,
} from "./Icons";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";

interface LiveActivityFeedProps {
  onNavigateTab?: (tab: "schedule" | "create") => void;
}

interface FeedItem {
  id: string;
  time: Date;
  type: "generation" | "schedule" | "publish";
  status: string;
  label: string;
  imageUrl?: string | null;
  platforms?: string[];
}

const STATUS_COLORS: Record<string, string> = {
  queued: "#94a3b8",
  running: "#f59e0b",
  done: "#16a34a",
  failed: "#dc2626",
  scheduled: "#0284c7",
  published: "#7c3aed",
};

const STATUS_LABELS: Record<string, string> = {
  queued: "Queued",
  running: "Generating…",
  done: "Done",
  failed: "Failed",
  scheduled: "Scheduled",
  published: "Published",
};

function PlatformIcons({ platforms }: { platforms?: string[] }) {
  if (!platforms?.length) return null;
  return (
    <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
      {platforms.map((p) => {
        if (p === "instagram") return <InstagramIcon key={p} size={13} />;
        if (p === "linkedin") return <LinkedInIcon key={p} size={13} />;
        if (p === "facebook") return <FacebookIcon key={p} size={13} />;
        return null;
      })}
    </span>
  );
}

export function LiveActivityFeed({ onNavigateTab }: LiveActivityFeedProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsUnavailable, setMetricsUnavailable] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const feedRef = useRef<FeedItem[]>([]);
  const refreshingRef = useRef(false);

  const refreshMetrics = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    try {
      const m = await apiGetDashboardMetrics();
      setMetrics(m);
      setMetricsUnavailable(false);
      // Seed the feed from recent jobs on first load
      const seedItems: FeedItem[] = [
        ...m.recent_jobs.map((j) => ({
          id: `job-${j.id}`,
          time: j.created_at ? new Date(j.created_at) : new Date(),
          type: "generation" as const,
          status: j.status,
          label: j.campaign_name || j.prompt || "AI Visual",
          imageUrl: j.image_url,
          platforms: j.channels,
        })),
        ...m.recent_schedules.map((s) => ({
          id: `sched-${s.id}`,
          time: s.scheduled_at ? new Date(s.scheduled_at) : new Date(),
          type: s.status === "published" ? ("publish" as const) : ("schedule" as const),
          status: s.status,
          label: s.caption || "Scheduled Post",
          imageUrl: s.image_url,
          platforms: s.platforms,
        })),
      ].sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, 10);

      feedRef.current = seedItems;
      setFeed(seedItems);
    } catch {
      setMetricsUnavailable(true);
    } finally {
      refreshingRef.current = false;
      setRefreshing(false);
      setMetricsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMetrics();
    // Refresh metrics every 60 s to keep numbers up-to-date
    const t = setInterval(refreshMetrics, 60_000);
    return () => clearInterval(t);
  }, [refreshMetrics]);

  const handleJobUpdate = useCallback((event: RealtimeEvent) => {
    // Refresh metrics when any job completes
    if (event.status === "done" || event.status === "failed") {
      refreshMetrics();
    }
    // Add/update feed item
    const item: FeedItem = {
      id: `job-${event.job_id}`,
      time: new Date(),
      type: "generation",
      status: event.status || "queued",
      label: event.campaign_name || "AI Visual",
      imageUrl: event.image_urls?.[0] || null,
      platforms: event.channels,
    };
    feedRef.current = [item, ...feedRef.current.filter((f) => f.id !== item.id)].slice(0, 10);
    setFeed([...feedRef.current]);
  }, [refreshMetrics]);

  const handleScheduleUpdate = useCallback((event: RealtimeEvent) => {
    if (["scheduled", "published", "failed", "cancelled"].includes(event.status ?? "")) refreshMetrics();
    const item: FeedItem = {
      id: `sched-${event.schedule_id}`,
      time: new Date(),
      type: event.status === "published" ? "publish" : "schedule",
      status: event.status || "scheduled",
      label: event.caption || "Scheduled Post",
      imageUrl: event.image_url,
      platforms: event.platforms,
    };
    feedRef.current = [item, ...feedRef.current.filter((f) => f.id !== item.id)].slice(0, 10);
    setFeed([...feedRef.current]);
  }, [refreshMetrics]);

  const { connected, isRealtime } = useRealtimeEvents({
    onJobUpdate: handleJobUpdate,
    onScheduleUpdate: handleScheduleUpdate,
  });

  if (metricsLoading) {
    return (
      <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontSize: "0.85rem" }}>
        <RefreshCw size={16} style={{ marginRight: 8, opacity: 0.5 }} />
        Loading live metrics…
      </div>
    );
  }

  const kpis = metrics
    ? [
        {
          label: "TOTAL ASSETS",
          value: metrics.total_generations,
          sub: `+${metrics.generations_this_week} this week`,
          icon: <Layers size={18} color="#ea580c" />,
          accent: "#ea580c",
        },
        {
          label: "AVG GENERATION",
          value: metrics.avg_generation_seconds > 0 ? `${metrics.avg_generation_seconds}s` : "—",
          sub: "Neural synthesis speed",
          icon: <Zap size={18} color="#0284c7" />,
          accent: "#0284c7",
        },
        {
          label: "SCHEDULED",
          value: metrics.scheduled_count,
          sub: `${metrics.published_count} published`,
          icon: <Calendar size={18} color="#7c3aed" />,
          accent: "#7c3aed",
        },
        {
          label: "CREDITS LEFT",
          value: metrics.tokens_remaining,
          sub: `of ${metrics.tokens_total} total`,
          icon: <Sparkles size={18} color="#16a34a" />,
          accent: "#16a34a",
        },
      ]
    : [];

  return (
    <section className="overview-live" aria-label="Workspace activity">
      {/* Live status badge */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "4px 10px",
            borderRadius: 20,
            background: connected && isRealtime ? "rgba(22,163,74,0.1)" : "rgba(148,163,184,0.1)",
            border: `1px solid ${connected && isRealtime ? "rgba(22,163,74,0.3)" : "rgba(148,163,184,0.3)"}`,
            fontSize: "0.72rem",
            fontWeight: 600,
            color: connected && isRealtime ? "#16a34a" : "#94a3b8",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: connected && isRealtime ? "#16a34a" : "#94a3b8",
              animation: connected && isRealtime ? "pulse 1.5s infinite" : "none",
            }}
          />
          {connected && isRealtime ? "Live updates" : "Periodic refresh"}
        </span>
        <button
          type="button"
          onClick={refreshMetrics}
          title="Refresh metrics"
          aria-label="Refresh metrics"
          disabled={refreshing}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "#94a3b8",
            padding: 4,
            borderRadius: 6,
            display: "flex",
            alignItems: "center",
          }}
        >
          <RefreshCw size={13} />
        </button>
      </div>
      {metricsUnavailable && <p role="status" className="card-desc">Activity metrics unavailable. Use Refresh metrics to retry.</p>}

      {/* Live KPI row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))",
          gap: 12,
        }}
      >
        {kpis.map((k, i) => (
          <div
            key={i}
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: "14px 16px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#94a3b8", letterSpacing: "0.06em" }}>
                {k.label}
              </span>
              {k.icon}
            </div>
            <div style={{ fontSize: "1.5rem", fontWeight: 800, color: k.accent, lineHeight: 1 }}>
              {k.value}
            </div>
            <div style={{ fontSize: "0.73rem", color: "#64748b" }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Activity feed */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            borderBottom: "1px solid #f1f5f9",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Activity size={15} color="#ea580c" />
            <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0f172a" }}>Live Activity</span>
          </div>
          <button
            onClick={() => onNavigateTab?.("schedule")}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.75rem",
              color: "#0284c7",
              fontWeight: 600,
              padding: 0,
            }}
          >
            View all →
          </button>
        </div>

        {feed.length === 0 ? (
          <div style={{ padding: "24px 16px", textAlign: "center", color: "#94a3b8", fontSize: "0.82rem" }}>
            No recent activity. Generate your first visual to see live updates here.
          </div>
        ) : (
          <div>
            {feed.map((item) => {
              const statusColor = STATUS_COLORS[item.status] || "#94a3b8";
              const statusLabel = STATUS_LABELS[item.status] || item.status;
              const timeStr = item.time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              return (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 16px",
                    borderBottom: "1px solid #f8fafc",
                    transition: "background 0.2s",
                  }}
                >
                  {/* Thumbnail */}
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      background: item.imageUrl ? `url(${item.imageUrl}) center/cover` : "#f1f5f9",
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    {!item.imageUrl && (
                      item.type === "generation" ? (
                        <Zap size={14} color="#94a3b8" />
                      ) : item.type === "publish" ? (
                        <Check size={14} color="#94a3b8" />
                      ) : (
                        <Calendar size={14} color="#94a3b8" />
                      )
                    )}
                  </div>

                  {/* Text */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        color: "#0f172a",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.label}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                      <PlatformIcons platforms={item.platforms} />
                      <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>{timeStr}</span>
                    </div>
                  </div>

                  {/* Status badge */}
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 20,
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      background: `${statusColor}18`,
                      color: statusColor,
                      border: `1px solid ${statusColor}30`,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.status === "running" && (
                      <span style={{ marginRight: 4 }}>⟳</span>
                    )}
                    {statusLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick schedule prompt */}
      {(metrics?.scheduled_count ?? 0) === 0 && (
        <div
          style={{
            background: "linear-gradient(135deg, rgba(234,88,12,0.06) 0%, rgba(2,132,199,0.06) 100%)",
            border: "1px dashed rgba(234,88,12,0.25)",
            borderRadius: 12,
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0f172a" }}>
              No posts scheduled yet
            </div>
            <div style={{ fontSize: "0.76rem", color: "#64748b", marginTop: 2 }}>
              Generate a draft in Creative Studio, then review and approve it for scheduling.
            </div>
          </div>
          <button
            onClick={() => onNavigateTab?.("create")}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              fontSize: "0.78rem",
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            + Create
          </button>
        </div>
      )}
    </section>
  );
}
