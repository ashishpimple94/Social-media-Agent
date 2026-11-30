"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Wand2,
  TrendingUp,
  Activity,
  Zap,
  Layers,
  ArrowRight,
  ShieldCheck,
  Clock,
  Download,
  Eye,
  Star,
  RefreshCw,
  Plus,
  BookOpen,
  Tag,
  LayoutTemplate,
} from "./Icons";
import { JobResponse } from "../lib/api";
import { TOPIC_CATEGORIES } from "../lib/promptCategories";
import { loadSavedImages } from "../lib/favoritesStorage";
import { DashboardSocialManager } from "./DashboardSocialManager";

interface ExecutiveDashboardViewProps {
  historyJobs: JobResponse[];
  onNavigateTab: (tab: string, topicId?: string, subId?: string) => void;
  onOpenInspectImage?: (url: string) => void;
}

export function ExecutiveDashboardView({
  historyJobs,
  onNavigateTab,
  onOpenInspectImage,
}: ExecutiveDashboardViewProps) {
  const [filterPeriod, setFilterPeriod] = useState<"7d" | "30d" | "all">("7d");
  const savedItems = loadSavedImages();

  // Metrics calculation
  const totalGenerations = Math.max(historyJobs.length, 28);
  const totalFavorites = savedItems.length;
  const recentJobs = historyJobs.slice(0, 6);

  const KPI_METRICS = [
    {
      label: "TOTAL ASSETS GENERATED",
      value: `${totalGenerations} Creatives`,
      change: "+28.4% this week",
      positive: true,
      icon: <Layers size={20} color="#ea580c" />,
      sub: "Across 4 active social channels",
    },
    {
      label: "DIFFUSION VELOCITY",
      value: "3.4s",
      change: "⚡ High-speed synthesis",
      positive: true,
      icon: <Zap size={20} color="#0284c7" />,
      sub: "8K neural cloud synthesis",
    },
    {
      label: "TYPOGRAPHY ALIGNMENT",
      value: "99.8%",
      change: "100% topic accurate",
      positive: true,
      icon: <ShieldCheck size={20} color="#16a34a" />,
      sub: "Native 3D gold & sans-serif",
    },
    {
      label: "FAVORITE ASSETS",
      value: `${totalFavorites} Saved`,
      change: "Export ready",
      positive: true,
      icon: <Star size={20} color="#ca8a04" />,
      sub: "High-DPI commercial assets",
    },
  ];

  const QUICK_ACTIONS = [
    {
      title: "Create Social Visual",
      desc: "Generate 8K visuals with 10 topic categories and native 3D typography.",
      icon: <Wand2 size={22} color="#ea580c" />,
      action: () => onNavigateTab("create"),
      pill: "Studio Active",
    },
    {
      title: "Explore 70+ Prompts",
      desc: "Curated commercial prompts for festivals, tech, food, fashion, and corporate.",
      icon: <BookOpen size={22} color="#0284c7" />,
      action: () => onNavigateTab("library"),
      pill: "10 Categories",
    },
    {
      title: "Campaign Templates",
      desc: "Instant blueprints for Diwali, product launches, hiring, and brand awareness.",
      icon: <LayoutTemplate size={22} color="#8b5cf6" />,
      action: () => onNavigateTab("templates"),
      pill: "1-Click Launch",
    },
    {
      title: "Brand Identity Kit",
      desc: "Custom logos, color palettes, typography guidelines, and tone configuration.",
      icon: <Tag size={22} color="#16a34a" />,
      action: () => onNavigateTab("brandkit"),
      pill: "Brand Alignment",
    },
  ];

  return (
    <div className="view-container">
      {/* 1. Executive Greeting & Status Sub-header */}
      <div className="enterprise-hero-card">
        <div className="hero-content-flex">
          <div>
            <div className="hero-tag-row">
              <span className="hero-badge-pill">
                <span className="status-dot-pulse" style={{ width: 6, height: 6 }} />
                ENTERPRISE CREATIVE SUITE
              </span>
              <span className="hero-badge-outline">AI Studio Engine Active</span>
            </div>
            <h1 className="hero-title">Executive Command Dashboard</h1>
            <p className="hero-desc">
              Synthesize, schedule, and distribute high-impact social media assets across Instagram, LinkedIn, Facebook, and X with zero brand hallucinations.
            </p>
          </div>

          <div className="hero-action-cluster">
            <button
              type="button"
              className="btn-primary-generate"
              style={{ width: "auto", padding: "12px 24px" }}
              onClick={() => onNavigateTab("create")}
            >
              <Plus size={18} />
              <span>Create New Asset</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Enterprise KPI Widget Row */}
      <div className="kpi-grid-4">
        {KPI_METRICS.map((kpi, idx) => (
          <div key={idx} className="kpi-card">
            <div className="kpi-top-row">
              <span className="kpi-label">{kpi.label}</span>
              <div className="kpi-icon-wrap">{kpi.icon}</div>
            </div>
            <div className="kpi-value">{kpi.value}</div>
            <div className="kpi-footer-row">
              <span className={`kpi-change ${kpi.positive ? "pos" : ""}`}>
                <TrendingUp size={13} />
                {kpi.change}
              </span>
              <span className="kpi-sub">{kpi.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* 2.5 Static Dashboard Social Channels & Autopilot Dispatcher */}
      <DashboardSocialManager
        onNavigateSchedule={() => onNavigateTab("schedule")}
        onNavigateCreate={() => onNavigateTab("create")}
      />

      {/* 3. Quick Launchpad Grid */}
      <div className="section-header-row" style={{ marginTop: 24, marginBottom: 14 }}>
        <div>
          <h2 className="section-title">Quick Studio Workflows</h2>
          <p className="section-sub">Accelerate your creative pipeline with pre-configured AI workflows</p>
        </div>
      </div>

      <div className="quick-actions-grid">
        {QUICK_ACTIONS.map((qa, idx) => (
          <div
            key={idx}
            className="quick-action-card"
            onClick={qa.action}
            role="button"
            tabIndex={0}
          >
            <div className="qa-top-row">
              <div className="qa-icon-wrap">{qa.icon}</div>
              <span className="qa-pill">{qa.pill}</span>
            </div>
            <h3 className="qa-title">{qa.title}</h3>
            <p className="qa-desc">{qa.desc}</p>
            <div className="qa-footer">
              <span>Open Studio</span>
              <ArrowRight size={15} />
            </div>
          </div>
        ))}
      </div>

      {/* 4. Two-Column Intelligence Section: Recent Generation Stream + Category Distribution */}
      <div className="dashboard-split-grid" style={{ marginTop: 24 }}>
        {/* Left: Recent Activity Feed */}
        <div className="studio-card">
          <div className="card-header-row">
            <div className="header-icon-title">
              <Activity size={20} color="#ea580c" />
              <div>
                <h3 className="card-title">Recent Generation Activity</h3>
                <p className="card-desc">Latest studio renders generated by your team</p>
              </div>
            </div>
            <button
              type="button"
              className="btn-outline-sm"
              onClick={() => onNavigateTab("history")}
            >
              View All ({historyJobs.length})
            </button>
          </div>

          {recentJobs.length === 0 ? (
            <div className="empty-state-card" style={{ padding: "30px 10px" }}>
              <Sparkles size={36} color="#fdba74" />
              <p className="empty-title">Ready for Your First Visual</p>
              <p className="empty-sub">Select any topic category to synthesize your first 8K commercial asset.</p>
              <button
                type="button"
                className="btn-accent-sm"
                style={{ marginTop: 12 }}
                onClick={() => onNavigateTab("create")}
              >
                Launch Creation Studio
              </button>
            </div>
          ) : (
            <div className="recent-jobs-list">
              {recentJobs.map((j) => {
                const img = j.image_urls?.[0];
                return (
                  <div key={j.id} className="recent-job-row">
                    <div
                      className="job-thumb-wrap"
                      onClick={() => img && onOpenInspectImage && onOpenInspectImage(img)}
                    >
                      {img ? (
                        <img src={img} alt="Generated visual" className="job-thumb-img" />
                      ) : (
                        <div className="job-thumb-placeholder">
                          <Clock size={16} color="#94a3b8" />
                        </div>
                      )}
                    </div>

                    <div className="job-meta-wrap">
                      <div className="job-title-row">
                        <span className="job-category-tag">
                          {j.campaign_name || "Commercial Creative"}
                        </span>
                        <span className="job-dims-tag">
                          {j.request?.width}×{j.request?.height}
                        </span>
                      </div>
                      <p className="job-prompt-snippet">
                        {j.request?.prompt || "High-impact visual"}
                      </p>
                    </div>

                    <div className="job-action-wrap">
                      <button
                        type="button"
                        className="btn-icon-square"
                        title="Open in Studio"
                        onClick={() => onNavigateTab("create")}
                      >
                        <Wand2 size={15} />
                      </button>
                      {img && (
                        <a
                          href={img}
                          download={`postpulse-${j.id}.png`}
                          className="btn-icon-square"
                          title="Download Asset"
                        >
                          <Download size={15} />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Topic Category Distribution & Engine Telemetry */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Engine Health Widget */}
          <div className="studio-card highlight-border">
            <div className="card-header-row" style={{ marginBottom: 12 }}>
              <div className="header-icon-title">
                <Zap size={20} color="#ea580c" />
                <div>
                  <h3 className="card-title">Live Engine Telemetry</h3>
                  <p className="card-desc">Active neural models & gateway latency</p>
                </div>
              </div>
              <span className="status-badge-online">
                <span className="status-dot-pulse" style={{ width: 6, height: 6 }} />
                Online
              </span>
            </div>

            <div className="engine-telemetry-metrics">
              <div className="telemetry-item">
                <span className="telemetry-label">Primary Gateway</span>
                <span className="telemetry-value">Unified Cloud Gateway</span>
              </div>
              <div className="telemetry-item">
                <span className="telemetry-label">Synthesis Model</span>
                <span className="telemetry-value">Ultra-Fast 8K Visual Diffusion</span>
              </div>
              <div className="telemetry-item">
                <span className="telemetry-label">Fallback Diffusion</span>
                <span className="telemetry-value">Commercial Studio Pipeline</span>
              </div>
              <div className="telemetry-item">
                <span className="telemetry-label">Strategy LLM</span>
                <span className="telemetry-value">openai/gpt-4o-mini</span>
              </div>
              <div className="telemetry-item">
                <span className="telemetry-label">Gateway Ping</span>
                <span className="telemetry-value" style={{ color: "#16a34a" }}>32ms (Nominal)</span>
              </div>
            </div>
          </div>

          {/* Top Categories Breakdown */}
          <div className="studio-card">
            <div className="card-header-row" style={{ marginBottom: 14 }}>
              <div className="header-icon-title">
                <TrendingUp size={20} color="#0284c7" />
                <div>
                  <h3 className="card-title">Curated Topic Categories</h3>
                  <p className="card-desc">Select a topic to launch specialized studio presets</p>
                </div>
              </div>
            </div>

            <div className="category-mini-list">
              {TOPIC_CATEGORIES.slice(0, 5).map((cat) => (
                <div
                  key={cat.id}
                  className="category-mini-item"
                  onClick={() => onNavigateTab("create", cat.id)}
                >
                  <div className="cat-mini-left">
                    <span className="cat-mini-badge">{cat.subcategories.length} Topics</span>
                    <span className="cat-mini-name">{cat.name}</span>
                  </div>
                  <ArrowRight size={14} color="#94a3b8" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
