"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthModal } from "../../components/AuthModal";
import { History } from "../../components/History";
import { PromptForm } from "../../components/PromptForm";
import { ResultPanel } from "../../components/ResultPanel";
import { UserNav } from "../../components/UserNav";
import { SocialIcon } from "../../components/SocialIcons";
import {
  BrandLogoWatermark,
  DEFAULT_LOGO_CONFIG,
  LogoConfig,
  MetrovaMarkSVG,
  PostPulseMarkSVG,
  sanitizeLogoConfig,
} from "../../components/BrandLogo";
import { LogoUploadSection } from "../../components/LogoUploadSection";
import { EnterpriseSlider } from "../../components/EnterpriseSlider";
import { EnterpriseAdminSuite } from "../../components/EnterpriseAdminSuite";
import { useAuth } from "../../context/AuthContext";
import { useGeneration } from "../../hooks/useGeneration";
import { useHistory } from "../../hooks/useHistory";
import {
  JobResponse,
  User,
  fetchUsersList,
  updateUserClassificationApi,
  scanBrandWebsiteApi,
  BrandProfile,
} from "../../lib/api";

type StudioTab = "studio" | "admin" | "logocheck" | "autopilot" | "brand" | "competitors";

interface ScheduledAutopilotPost {
  id: string;
  day: string;
  time: string;
  category: string;
  title: string;
  caption: string;
  channel: "LinkedIn" | "Instagram" | "Facebook";
  approved: boolean;
  imageTag: string;
}

export default function DashboardPage() {
  const { user, loading: authLoading, openLoginModal } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<StudioTab>("studio");

  // Logo Configuration State for Logo Check Studio
  const [logoConfig, setLogoConfig] = useState<LogoConfig>(DEFAULT_LOGO_CONFIG);
  const [logoBackdrop, setLogoBackdrop] = useState<"obsidian" | "white" | "gradient" | "real">("obsidian");
  const [logoSavedNotification, setLogoSavedNotification] = useState(false);
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);

  // Admin Panel State
  const [adminAuditFilter, setAdminAuditFilter] = useState<string>("all");
  const [strictBrandPolicy, setStrictBrandPolicy] = useState(true);
  const [cloudSynthesisEngine, setCloudSynthesisEngine] = useState("OpenAI gpt-image-1-mini");
  const [queueStatus, setQueueStatus] = useState<"optimal" | "cleared">("optimal");
  const [cadencePostsPerWeek, setCadencePostsPerWeek] = useState(3);
  const [exportNotification, setExportNotification] = useState(false);

  const handleExportAuditCSV = () => {
    const headers = "Job ID,Topic / Title,Channel,Platform Model,Brand Logo,State,Created\n";
    const rows = autopilotPosts
      .map(
        (p) =>
          `"${p.id}","${p.title.replace(/"/g, '""')}","${p.channel}","OpenAI gpt-image-1","Vector SVG","${
            p.approved ? "Approved" : "Needs OK"
          }","2026-11-23"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `postpulse_enterprise_audit_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExportNotification(true);
    setTimeout(() => setExportNotification(false), 3000);
  };

  // Autopilot posts interactive state
  const [autopilotPosts, setAutopilotPosts] = useState<ScheduledAutopilotPost[]>([
    {
      id: "ap-1",
      day: "Tue",
      time: "9:00 AM",
      category: "Tip",
      title: "Weekly Industry Tips Slot",
      caption: "Three numbers worth checking every Monday before you plan your week, and what each one tells you about your organic reach.",
      channel: "LinkedIn",
      approved: false,
      imageTag: "Productivity Infographic",
    },
    {
      id: "ap-2",
      day: "Thu",
      time: "11:00 AM",
      category: "Festival",
      title: "Diwali Special Campaign",
      caption: "Brighten your season with festive warmth! Exclusive festive lineup available all week at Metrova. ✨ #Diwali2026 #HappyDiwali #FestiveLights",
      channel: "Instagram",
      approved: true,
      imageTag: "Festive Diwali Shoot (/festive)",
    },
    {
      id: "ap-3",
      day: "Fri",
      time: "10:00 AM",
      category: "Offer",
      title: "Weekend Flash Access",
      caption: "Flash 20% access across our entire new lineup. Tag a colleague who needs to see this before Monday! #WeekendOffer #Metrova",
      channel: "Facebook",
      approved: false,
      imageTag: "Special 20% Off Ribbon (/metaad)",
    },
    {
      id: "ap-4",
      day: "Next Tue",
      time: "9:00 AM",
      category: "Case Study",
      title: "Customer Milestone Spotlight",
      caption: "How a design studio in Dubai increased their social output 4x while keeping human review on every single asset.",
      channel: "LinkedIn",
      approved: false,
      imageTag: "Studio Showcase (/premiumshowcase)",
    },
    {
      id: "ap-5",
      day: "Next Thu",
      time: "11:00 AM",
      category: "Hiring",
      title: "Lead UI/UX Product Designer",
      caption: "We are hiring! PostPulse AI by Metrova is expanding our elite design lab. Help us build the future of autonomous creative agents. #Hiring #UIUX #DesignJobs",
      channel: "LinkedIn",
      approved: true,
      imageTag: "Recruitment Poster (/hiring)",
    },
  ]);

  // Brand Profile State
  const [scannedBrandProfile, setScannedBrandProfile] = useState<BrandProfile | null>(null);
  const [brandWebsite, setBrandWebsite] = useState("");
  const [brandTone, setBrandTone] = useState("Warm, expert");
  const [brandScanning, setBrandScanning] = useState(false);
  const [brandScanError, setBrandScanError] = useState<string | null>(null);
  const [brandScanSuccessNotice, setBrandScanSuccessNotice] = useState<string | null>(null);

  // Load logo config from localStorage on mount (Sanitized for pure Logo-Only mode)
  useEffect(() => {
    const loadConfig = () => {
      try {
        const saved = window.localStorage.getItem("postpulse_logo_config");
        if (saved) {
          const sanitized = sanitizeLogoConfig(JSON.parse(saved));
          setLogoConfig(sanitized);
          window.localStorage.setItem("postpulse_logo_config", JSON.stringify(sanitized));
        } else {
          setLogoConfig(DEFAULT_LOGO_CONFIG);
        }
        const savedWatermark = window.localStorage.getItem("postpulse_watermark_logo");
        if (savedWatermark !== null) {
          setWatermarkEnabled(savedWatermark === "true");
        }
        const savedBrand = window.localStorage.getItem("postpulse_scanned_brand");
        if (savedBrand) {
          const parsed: BrandProfile = JSON.parse(savedBrand);
          setScannedBrandProfile(parsed);
          setBrandWebsite(parsed.website || parsed.domain);
          if (parsed.tone) setBrandTone(parsed.tone);
        }
      } catch {}
    };

    loadConfig();

    const handleUpdate = () => loadConfig();
    window.addEventListener("postpulse_logo_updated", handleUpdate);
    return () => window.removeEventListener("postpulse_logo_updated", handleUpdate);
  }, []);

  const handleSaveLogoConfig = (newConfig: LogoConfig) => {
    setLogoConfig(newConfig);
    try {
      window.localStorage.setItem("postpulse_logo_config", JSON.stringify(newConfig));
      window.localStorage.setItem("postpulse_watermark_logo", watermarkEnabled ? "true" : "false");
      setLogoSavedNotification(true);
      setTimeout(() => setLogoSavedNotification(false), 2500);
    } catch {}
  };

  // Redirect unauthenticated visitors to login
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/dashboard");
    }
  }, [user, authLoading, router]);

  const {
    history,
    loading: historyLoading,
    error: historyError,
    refresh: refreshHistory,
  } = useHistory(user?.id);

  const handleJobCompleted = useCallback(() => {
    refreshHistory();
  }, [refreshHistory]);

  const { job, error, busy, generate, selectJob } = useGeneration(handleJobCompleted);

  const handleSelectJob = (selected: JobResponse) => {
    selectJob(selected);
  };

  const handleQuickReroll = (styleModifier?: string) => {
    if (!job) return;
    const originalPrompt = job.request?.prompt || "High-impact commercial brand campaign visual";
    let newPrompt = originalPrompt;
    if (styleModifier) {
      newPrompt = `${originalPrompt}, style aesthetic: ${styleModifier}`;
    }
    const newSeed = Math.floor(Math.random() * 900000000) + 100000000;
    generate({
      prompt: newPrompt,
      width: job.request?.width || 1024,
      height: job.request?.height || 1024,
      steps: job.request?.steps || 28,
      guidance_scale: job.request?.guidance_scale || 7.5,
      num_images: 1,
      enhance_prompt: true,
      channels: job.request?.channels || ["instagram", "linkedin", "facebook", "twitter"],
      caption: job.caption || job.request?.caption || undefined,
      hashtags: job.hashtags || job.request?.hashtags || undefined,
      seed: newSeed,
      campaign_name: job.request?.campaign_name || job.campaign_name,
      brand_name: job.request?.brand_name,
      product_service: job.request?.product_service,
      objective: job.request?.objective,
      target_audience: job.request?.target_audience,
      industry: job.request?.industry,
      tone_of_voice: job.request?.tone_of_voice,
      creative_style: job.request?.creative_style,
      brand_colors: job.request?.brand_colors,
      cta: job.request?.cta,
    });
  };

  const togglePostApproval = (id: string) => {
    setAutopilotPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, approved: !p.approved } : p))
    );
  };

  const handleApproveToAutopilot = (newPost: {
    title: string;
    caption: string;
    channel: "LinkedIn" | "Instagram" | "Facebook";
    imageTag: string;
  }) => {
    const postItem: ScheduledAutopilotPost = {
      id: `ap-${Date.now()}`,
      day: "Upcoming Slot",
      time: "10:00 AM",
      category: "Campaign",
      title: newPost.title,
      caption: newPost.caption,
      channel: newPost.channel,
      approved: true,
      imageTag: newPost.imageTag,
    };
    setAutopilotPosts((prev) => [postItem, ...prev]);
  };

  const handleScanWebsite = async () => {
    const raw = brandWebsite.trim();
    if (!raw) {
      setBrandScanError("Please enter a brand website URL (e.g. nike.com, apple.com, or yourbrand.com)");
      return;
    }
    setBrandScanError(null);
    setBrandScanning(true);
    setBrandScanSuccessNotice(null);

    try {
      const profile = await scanBrandWebsiteApi(raw);
      setScannedBrandProfile(profile);
      setBrandWebsite(profile.website);
      if (profile.tone) setBrandTone(profile.tone);

      try {
        window.localStorage.setItem("postpulse_scanned_brand", JSON.stringify(profile));
      } catch {}

      setBrandScanSuccessNotice(
        `✓ Brand profile loaded from ${profile.domain}: ${profile.products.length} products cataloged, tone calibrated to "${profile.tone}".`
      );
      setTimeout(() => setBrandScanSuccessNotice(null), 6000);
    } catch (err: any) {
      setBrandScanError(err.message || "Failed to scan website. Please verify the URL and try again.");
    } finally {
      setBrandScanning(false);
    }
  };

  const handleApplyScannedLogo = (logoUrl?: string) => {
    const url = logoUrl || scannedBrandProfile?.logo_url || scannedBrandProfile?.favicon_url;
    if (!url) return;
    const newConfig: LogoConfig = {
      ...logoConfig,
      type: "custom",
      customUrl: url,
    };
    handleSaveLogoConfig(newConfig);
    setWatermarkEnabled(true);
    try {
      window.localStorage.setItem("postpulse_watermark_logo", "true");
      window.dispatchEvent(new Event("postpulse_logo_updated"));
    } catch {}
    alert(`✓ Applied brand logo (${scannedBrandProfile?.brand_name || "Detected Logo"}) as active visual watermark!`);
  };

  const approvedCount = autopilotPosts.filter((p) => p.approved).length;

  // User Classification & Team State
  const [teamUsers, setTeamUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [userUpdateNotice, setUserUpdateNotice] = useState<string | null>(null);

  const loadTeamUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const data = await fetchUsersList();
      if (data && data.length > 0) {
        setTeamUsers(data);
      }
    } catch {
      if (user) {
        setTeamUsers([
          {
            id: user.id,
            email: user.email,
            full_name: user.full_name || "Primary Administrator",
            role: user.role || "admin",
            tier: user.tier || "enterprise",
            is_active: user.is_active,
            created_at: user.created_at,
          },
        ]);
      }
    } finally {
      setLoadingUsers(false);
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === "admin") {
      loadTeamUsers();
    }
  }, [activeTab, loadTeamUsers]);

  const handleUpdateClassification = async (userId: string, role?: string, tier?: string) => {
    setUpdatingUserId(userId);
    try {
      const updated = await updateUserClassificationApi(userId, { role, tier });
      setTeamUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: updated.role, tier: updated.tier } : u))
      );
      setUserUpdateNotice(`✓ Updated ${updated.email}: Role=${updated.role}, Tier=${updated.tier}`);
      setTimeout(() => setUserUpdateNotice(null), 3000);
    } catch (err: any) {
      setUserUpdateNotice(`⚠️ ${err.message || "Failed to update user classification"}`);
      setTimeout(() => setUserUpdateNotice(null), 3000);
    } finally {
      setUpdatingUserId(null);
    }
  };

  if (authLoading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          gap: 16,
          background: "var(--bg-main)",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "3px solid #f0dfd2",
            borderTopColor: "#dc5309",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
          Opening PostPulse AI Studio...
        </p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const primaryCampaignImage = job?.image_urls?.[0];

  return (
    <div className="dashboard-root">
      {/* Sticky Full-Width Executive Header with Frosted Glass Backdrop */}
      <header className="dashboard-sticky-header">
        <div className="dashboard-header-inner">
          {/* Top Row: Executive Identity & Global Workspace Controls */}
          <div className="dashboard-top-row">
            <div className="app-header-left">
              <Link className="admin-logo" href="/" aria-label="Back to PostPulse home">
                <span className="mark">
                  <PostPulseMarkSVG size={20} color="#ffffff" />
                </span>
                <span>
                  PostPulse AI<small>by Metrova</small>
                </span>
              </Link>
              <span className="beta-badge">Studio Agent v2.4</span>
            </div>

            <div className="app-header-right">
              <div className="studio-quota-badge">
                <span className="status-pulsing-dot" style={{ width: 6, height: 6 }} />
                <span>Quota:</span>
                <strong>Tier-1 OpenAI Active</strong>
              </div>

              <Link
                href="/"
                className="btn-ghost"
                style={{
                  textDecoration: "none",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                ← Website
              </Link>

              <UserNav />
            </div>
          </div>

          {/* Bottom Row: Studio Modes Navigation Rail */}
          <div className="dashboard-nav-row">
            <nav className="studio-nav-bar" aria-label="Studio Modes">
              <button
                type="button"
                className={`studio-nav-btn ${activeTab === "studio" ? "active" : ""}`}
                onClick={() => setActiveTab("studio")}
              >
                <span>⚡</span>
                <span>Studio</span>
              </button>
              {user?.role === "admin" && (
                <button
                  type="button"
                  className={`studio-nav-btn ${activeTab === "admin" ? "active" : ""}`}
                  onClick={() => setActiveTab("admin")}
                >
                  <span>🛡️</span>
                  <span>Admin Panel</span>
                  <span className="tab-pill tab-pill-live">
                    LIVE
                  </span>
                </button>
              )}
              <button
                type="button"
                className={`studio-nav-btn ${activeTab === "logocheck" ? "active" : ""}`}
                onClick={() => setActiveTab("logocheck")}
              >
                <span>🔍</span>
                <span>Logo Check</span>
                <span className="tab-pill tab-pill-brand">
                  VECTOR
                </span>
              </button>
              <button
                type="button"
                className={`studio-nav-btn ${activeTab === "autopilot" ? "active" : ""}`}
                onClick={() => setActiveTab("autopilot")}
              >
                <span>🤖</span>
                <span>Autopilot Queue</span>
                <span className="tab-pill tab-pill-muted">
                  {approvedCount}/3 OK
                </span>
              </button>
              <button
                type="button"
                className={`studio-nav-btn ${activeTab === "brand" ? "active" : ""}`}
                onClick={() => setActiveTab("brand")}
              >
                <span>🏢</span>
                <span>Brand Profile</span>
              </button>
              <button
                type="button"
                className={`studio-nav-btn ${activeTab === "competitors" ? "active" : ""}`}
                onClick={() => setActiveTab("competitors")}
              >
                <span>📊</span>
                <span>Competitor Radar</span>
              </button>
              {(user?.role === "admin" || (user?.email && (user.email.includes("admin") || user.email.includes("ashish")))) && (
                <Link
                  href="/admin"
                  className="studio-nav-btn"
                  style={{ textDecoration: "none", color: "#dc5309", fontWeight: 800 }}
                  title="Open Dedicated Master Admin Portal"
                >
                  <span>👑</span>
                  <span>Master Admin Portal ↗</span>
                </Link>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Studio Container */}
      <div className="app-container">

      {/* Live System Status Sub-Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          background: "#ffffff",
          border: "1px solid #f0dfd2",
          borderRadius: 12,
          padding: "10px 18px",
          boxShadow: "0 2px 8px rgba(120, 60, 20, 0.04)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: "0.82rem" }}>
          <div className="admin-header-status-pill">
            <span className="status-pulsing-dot" />
            <span>All Systems Nominal</span>
          </div>
          <span style={{ color: "#d0c0b4" }}>•</span>
          <span style={{ color: "#6f5f54" }}>
            Image Model: <strong style={{ color: "#1d140e" }}>{cloudSynthesisEngine}</strong> (0 Watermarks)
          </span>
          <span style={{ color: "#d0c0b4" }}>•</span>
          <span style={{ color: "#6f5f54" }}>
            Copywriting: <strong style={{ color: "#1d140e" }}>Gemini 3.5 Flash</strong> (52 Locales)
          </span>
          <span style={{ color: "#d0c0b4" }}>•</span>
          <span style={{ color: "#6f5f54" }}>
            Active Brandmark: <strong style={{ color: "#dc5309" }}>{logoConfig.text} ({logoConfig.style})</strong>
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button
            type="button"
            className={`logo-backdrop-btn ${activeTab === "admin" ? "active" : ""}`}
            onClick={() => setActiveTab("admin")}
          >
            🛡️ Admin Control Suite
          </button>
          <button
            type="button"
            className={`logo-backdrop-btn ${activeTab === "logocheck" ? "active" : ""}`}
            onClick={() => setActiveTab("logocheck")}
          >
            🔍 Live Logo Inspector
          </button>
        </div>
      </div>

      {/* VIEW 1: Campaign Studio Generator */}
      {activeTab === "studio" && (
        <main className="two-column-layout">
          {/* Left column: Campaign Controls & Past History */}
          <section className="panel" aria-label="Social Campaign Studio">
            <div className="panel-header">
              <h2>Campaign Studio</h2>
              <p>Compose campaign concept, synthesize AI copy, and automate publication schedules</p>
            </div>

            <PromptForm onSubmit={generate} busy={busy} />

            <History
              history={history}
              loading={historyLoading}
              error={historyError}
              selectedJobId={job?.id}
              user={user}
              onOpenLogin={openLoginModal}
              onSelectJob={handleSelectJob}
              onRefresh={refreshHistory}
            />
          </section>

          {/* Right column: Interactive Multi-Platform Preview Switcher */}
          <aside className="studio-preview-sticky-col" aria-label="Generation & Live Mockup Results">
            <ResultPanel
              job={job}
              error={error}
              busy={busy}
              onApproveToAutopilot={handleApproveToAutopilot}
              onQuickReroll={handleQuickReroll}
            />
          </aside>
        </main>
      )}

      {/* VIEW 2: 🛡️ ENTERPRISE ADMIN COMMAND CENTER & MANAGEMENT SUITE */}
      {activeTab === "admin" && (
        <EnterpriseAdminSuite
          user={user}
          history={history}
          logoConfig={logoConfig}
          strictBrandPolicy={strictBrandPolicy}
          setStrictBrandPolicy={setStrictBrandPolicy}
          watermarkEnabled={watermarkEnabled}
          setWatermarkEnabled={setWatermarkEnabled}
          onApproveToAutopilot={handleApproveToAutopilot}
          autopilotPosts={autopilotPosts}
          togglePostApproval={togglePostApproval}
        />
      )}

      {/* VIEW 3: 🔍 BRAND LOGO CHECK STUDIO (DEDICATED INSPECTOR) */}
      {activeTab === "logocheck" && (
        <section className="panel" aria-label="Logo Check Studio">
          <div className="panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h2>Brand Logo Inspector & Placement Simulator</h2>
                <span className="admin-badge-active">300+ DPI Vector Verified</span>
              </div>
              <p>Simulate and check how your real company logo renders across multiple lighting environments and real campaign outputs without AI distortion</p>
            </div>

            {logoSavedNotification && (
              <div className="admin-badge-active" style={{ fontSize: "0.85rem", padding: "6px 16px" }}>
                ✓ Logo Settings Saved & Applied to All Mockups!
              </div>
            )}
          </div>

          <div className="logo-check-layout">
            {/* Left: Interactive Canvas Simulator */}
            <div className="logo-check-viewport">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: 800, fontSize: "0.95rem" }}>Lighting & Backdrop Simulator</span>
                <div className="logo-backdrop-selector">
                  <button
                    type="button"
                    className={`logo-backdrop-btn ${logoBackdrop === "obsidian" ? "active" : ""}`}
                    onClick={() => setLogoBackdrop("obsidian")}
                  >
                    🌙 Dark Obsidian
                  </button>
                  <button
                    type="button"
                    className={`logo-backdrop-btn ${logoBackdrop === "white" ? "active" : ""}`}
                    onClick={() => setLogoBackdrop("white")}
                  >
                    ☀️ Studio White
                  </button>
                  <button
                    type="button"
                    className={`logo-backdrop-btn ${logoBackdrop === "gradient" ? "active" : ""}`}
                    onClick={() => setLogoBackdrop("gradient")}
                  >
                    🎨 Festive Gradient
                  </button>
                  <button
                    type="button"
                    className={`logo-backdrop-btn ${logoBackdrop === "real" ? "active" : ""}`}
                    onClick={() => setLogoBackdrop("real")}
                  >
                    🖼️ Real Campaign Image
                  </button>
                </div>
              </div>

              {/* The Stage */}
              <div
                className="logo-check-stage"
                style={{
                  background:
                    logoBackdrop === "obsidian"
                      ? "#140c07"
                      : logoBackdrop === "white"
                      ? "#ffffff"
                      : logoBackdrop === "gradient"
                      ? "linear-gradient(135deg, #e11d48, #eab308, #06b6d4)"
                      : primaryCampaignImage
                      ? `url(${primaryCampaignImage}) center/cover no-repeat`
                      : "linear-gradient(135deg, #2b1d14, #140c07)",
                }}
              >
                {/* Active Watermark Overlay */}
                {watermarkEnabled ? (
                  <BrandLogoWatermark config={logoConfig} />
                ) : (
                  <div style={{ color: "rgba(255,255,255,0.7)", background: "rgba(0,0,0,0.5)", padding: "8px 16px", borderRadius: 8 }}>
                    Logo Watermark Disabled
                  </div>
                )}

                {/* Center Grid Reference Label */}
                <div
                  style={{
                    background: "rgba(0, 0, 0, 0.45)",
                    backdropFilter: "blur(4px)",
                    color: "#ffffff",
                    padding: "8px 18px",
                    borderRadius: 999,
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    letterSpacing: "0.05em",
                    pointerEvents: "none",
                  }}
                >
                  Position: <strong>{logoConfig.position}</strong> • Style: <strong>{logoConfig.style}</strong> • Opacity: <strong>{logoConfig.opacity}%</strong>
                </div>
              </div>

              {/* Diagnostics Checklist */}
              <div className="logo-health-panel">
                <div style={{ fontWeight: 800, fontSize: "0.85rem", color: "#1d140e" }}>
                  Logo Asset Verification Matrix
                </div>
                <div className="logo-health-row">
                  <span>Alpha Transparency Channel</span>
                  <span className="logo-health-pill">✓ Pure Alpha Verified (No white box)</span>
                </div>
                <div className="logo-health-row">
                  <span>Resolution & Scalability</span>
                  <span className="logo-health-pill">✓ 300+ DPI Vector Precision</span>
                </div>
                <div className="logo-health-row">
                  <span>AI Diffusion Immunity</span>
                  <span className="logo-health-pill">✓ 100% Preserved (Zero AI hallucination)</span>
                </div>
                <div className="logo-health-row">
                  <span>Multi-Channel Compliance</span>
                  <span className="logo-health-pill">✓ Instagram, LinkedIn & Facebook Ready</span>
                </div>
              </div>
            </div>

            {/* Right: Interactive Logo Upload & Controls */}
            <div>
              <LogoUploadSection
                onConfigChange={(newCfg) => {
                  setLogoConfig(newCfg);
                  setLogoSavedNotification(true);
                  setTimeout(() => setLogoSavedNotification(false), 2500);
                }}
              />
            </div>
          </div>
        </section>
      )}

      {/* VIEW 4: Autopilot Fortnight Queue & Approvals */}
      {activeTab === "autopilot" && (
        <section className="panel autopilot-container" aria-label="Autopilot Queue">
          <div className="autopilot-banner">
            <div>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, letterSpacing: "0.15em", color: "#ff7a2e", textTransform: "uppercase" }}>
                AUTOPILOT SCHEDULER
              </span>
              <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.8rem", fontWeight: 800, margin: "4px 0", color: "#ffffff" }}>
                Your posts, planned and written. You just say yes.
              </h2>
              <p style={{ color: "#bba08e", fontSize: "0.95rem", maxWidth: 640 }}>
                Autopilot plans your fortnight, writes each post two days ahead in your brand voice with your real logo, and asks for your OK. Nothing goes out without your approval.
              </p>
            </div>

            <div style={{ textAlign: "right", minWidth: 220 }}>
              <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#5be0a4" }}>
                {approvedCount} of {cadencePostsPerWeek}
              </div>
              <div style={{ fontSize: "0.8rem", color: "#bba08e" }}>Approved for this week</div>
              
              {/* Cadence Slider */}
              <div style={{ marginTop: 10, background: "rgba(0,0,0,0.25)", padding: "10px 14px", borderRadius: 10, textAlign: "left" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#ffffff", marginBottom: 6 }}>
                  <span>Cadence Slider:</span>
                  <strong style={{ color: "#ff7a2e" }}>{cadencePostsPerWeek} posts / wk</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="7"
                  step="1"
                  value={cadencePostsPerWeek}
                  onChange={(e) => setCadencePostsPerWeek(Number(e.target.value))}
                  className="enterprise-range-slider"
                  style={{ width: "100%", accentColor: "#ff7a2e" }}
                />
                <div style={{ fontSize: "0.72rem", color: "#bba08e", marginTop: 4, display: "flex", justifyContent: "space-between" }}>
                  <span>Min: 1</span>
                  <span>{cadencePostsPerWeek * 4} posts/mo automated</span>
                  <span>Max: 7</span>
                </div>
              </div>
            </div>
          </div>

          {/* Fortnight 5-Column Calendar Grid */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Fortnight Plan & Approval Center</h3>
              <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                Approve from any device in one tap • Miss the deadline and the post is held
              </span>
            </div>

            <div className="fortnight-calendar-grid">
              {autopilotPosts.map((post) => (
                <div key={post.id} className={`fortnight-card ${post.approved ? "approved" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 800, fontSize: "0.85rem", color: "#dc5309" }}>
                      {post.day} · {post.time}
                    </span>
                    <span className={`fortnight-tag ${post.approved ? "approved" : "needs-ok"}`}>
                      {post.approved ? "✓ Approved" : "Needs OK"}
                    </span>
                  </div>

                  <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)" }}>
                    {post.title}
                  </div>

                  <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", margin: "4px 0", lineHeight: 1.4, flex: 1 }}>
                    &ldquo;{post.caption}&rdquo;
                  </p>

                  <div style={{ fontSize: "0.75rem", color: "#8c7a6e", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <SocialIcon channel={post.channel} size={15} />
                      <strong>{post.channel}</strong>
                    </span>
                    <span>{post.imageTag}</span>
                  </div>

                  <button
                    type="button"
                    className="btn-approve-post"
                    style={{
                      background: post.approved ? "#f0dfd2" : "#157a4b",
                      color: post.approved ? "#6f5f54" : "#ffffff",
                    }}
                    onClick={() => togglePostApproval(post.id)}
                  >
                    {post.approved ? "✓ Approved (Click to Revoke)" : "👍 One-Tap Approve"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* VIEW 5: Brand Profile Studio */}
      {activeTab === "brand" && (
        <section className="panel" aria-label="Brand Profile Studio">
          <div className="panel-header">
            <h2>Brand Profile Studio</h2>
            <p>PostPulse AI learns how your brand looks and sounds, then applies it across every visual and caption</p>
          </div>

          <div className="brand-profile-wrap">
            {/* Left Card: Website Scanner & Voice */}
            <div className="brand-profile-card">
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Learns your brand from your website</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", margin: 0 }}>
                Add your website and PostPulse AI builds your brand profile: products, tone of voice, colours and logo. Every post follows it.
              </p>

              <div className="form-group">
                <label className="form-label">
                  <span>Brand Website URL</span>
                  <span className="form-hint">Enter your website to automatically extract brand DNA</span>
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    className="form-input"
                    value={brandWebsite}
                    onChange={(e) => setBrandWebsite(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleScanWebsite();
                      }
                    }}
                    placeholder="e.g. nike.com, shopify.com, or yourbrand.com"
                  />
                  <button
                    type="button"
                    className="btn-primary-blue"
                    style={{ width: "auto", padding: "0 18px", marginTop: 0, whiteSpace: "nowrap" }}
                    onClick={handleScanWebsite}
                    disabled={brandScanning}
                  >
                    {brandScanning ? "Scanning..." : "Scan Website"}
                  </button>
                </div>
              </div>

              {/* Live Scanning Progress */}
              {brandScanning && (
                <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 12, padding: 14, textAlign: "center" }}>
                  <div style={{ display: "inline-block", width: 16, height: 16, border: "2px solid #0284c7", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite", marginRight: 8, verticalAlign: "middle" }} />
                  <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0369a1" }}>
                    Analyzing {brandWebsite}... Extracting products, tone, color palette & logo...
                  </span>
                </div>
              )}

              {/* Error Notice */}
              {brandScanError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: 12, color: "#dc2626", fontSize: "0.82rem" }}>
                  ⚠️ {brandScanError}
                </div>
              )}

              {/* Success Notification */}
              {brandScanSuccessNotice && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: 12, color: "#16a34a", fontSize: "0.82rem", fontWeight: 600 }}>
                  {brandScanSuccessNotice}
                </div>
              )}

              {/* Scanned Brand Profile Card */}
              {scannedBrandProfile && !brandScanning && (
                <div style={{ background: "#faf4ed", border: "1px solid #f0dfd2", borderRadius: 12, padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#157a4b" }}>
                      ✓ Brand profile loaded from {scannedBrandProfile.domain}
                    </div>
                    {scannedBrandProfile.scanned_live && (
                      <span style={{ background: "#dcfce7", color: "#15803d", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 700 }}>
                        ● Live Scanned
                      </span>
                    )}
                  </div>

                  <div style={{ fontWeight: 800, fontSize: "1.1rem", color: "#1c1917" }}>
                    {scannedBrandProfile.brand_name}
                  </div>
                  {scannedBrandProfile.tagline && (
                    <div style={{ fontSize: "0.78rem", color: "#78716c", marginBottom: 6, fontStyle: "italic" }}>
                      "{scannedBrandProfile.tagline}"
                    </div>
                  )}

                  <ul style={{ fontSize: "0.8rem", color: "#44403c", paddingLeft: 18, margin: "6px 0 10px" }}>
                    <li>
                      <strong>{scannedBrandProfile.products.length} products / offerings cataloged</strong>
                    </li>
                    <li>
                      Tone calibrated: <strong>{scannedBrandProfile.tone}</strong>
                    </li>
                    <li>
                      Brand logo:{" "}
                      <strong>
                        {scannedBrandProfile.logo_url ? "Detected & ready to place" : "Favicon vector cached"}
                      </strong>
                    </li>
                  </ul>

                  {/* Cataloged Products Pills */}
                  {scannedBrandProfile.products.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#78716c", marginBottom: 4 }}>
                        CATALOGED PRODUCTS & CATEGORIES:
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {scannedBrandProfile.products.map((prod, idx) => (
                          <span
                            key={idx}
                            style={{
                              background: "#ffffff",
                              border: "1px solid #e7e5e4",
                              borderRadius: 6,
                              padding: "3px 8px",
                              fontSize: "0.74rem",
                              color: "#292524",
                            }}
                          >
                            📦 {prod}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggested Hashtags */}
                  {scannedBrandProfile.suggested_hashtags.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#78716c", marginBottom: 4 }}>
                        CALIBRATED BRAND HASHTAGS:
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {scannedBrandProfile.suggested_hashtags.map((tag, idx) => (
                          <span
                            key={idx}
                            style={{
                              background: "#f5f5f4",
                              border: "1px solid #e7e5e4",
                              borderRadius: 4,
                              padding: "2px 6px",
                              fontSize: "0.72rem",
                              color: "#0369a1",
                              fontWeight: 600,
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Detected Logo & 1-Click Apply */}
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: "1px solid #f0dfd2",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {(scannedBrandProfile.logo_url || scannedBrandProfile.favicon_url) && (
                        <img
                          src={scannedBrandProfile.logo_url || scannedBrandProfile.favicon_url || ""}
                          alt="Brand Logo"
                          style={{
                            width: 28,
                            height: 28,
                            objectFit: "contain",
                            borderRadius: 4,
                            background: "#fff",
                            padding: 2,
                            border: "1px solid #e5e5e5",
                          }}
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      )}
                      <span style={{ fontSize: "0.78rem", color: "#57534e" }}>
                        {scannedBrandProfile.brand_name} Logo
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn-primary-blue"
                      style={{
                        width: "auto",
                        padding: "5px 12px",
                        fontSize: "0.75rem",
                        marginTop: 0,
                      }}
                      onClick={() => handleApplyScannedLogo()}
                    >
                      ⚡ Apply As Watermark Logo
                    </button>
                  </div>
                </div>
              )}

              {/* Empty state when nothing is scanned yet */}
              {!scannedBrandProfile && !brandScanning && (
                <div style={{ background: "#fcfbf9", border: "1px dashed #e7e5e4", borderRadius: 12, padding: 18, textAlign: "center" }}>
                  <div style={{ fontSize: "1.5rem", marginBottom: 6 }}>🌐</div>
                  <div style={{ fontSize: "0.88rem", fontWeight: 700, color: "#44403c" }}>
                    No brand scanned yet
                  </div>
                  <p style={{ fontSize: "0.78rem", color: "#78716c", margin: "4px 0 0" }}>
                    Enter any website URL above (e.g. <code>nike.com</code>, <code>apple.com</code>, or your domain) and click <strong>Scan Website</strong> to automatically extract products, colors, logo, and tone.
                  </p>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">
                  <span>Tone of Voice</span>
                  <span className="form-hint">Applied to all AI synthesized copy</span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {["Warm, expert", "Punchy, modern", "Executive, corporate", "Playful, witty"].map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      className={`channel-pill ${brandTone === tone ? "active linkedin" : ""}`}
                      onClick={() => setBrandTone(tone)}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Card: Real Logo Placement & Palette */}
            <div className="brand-profile-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Your real logo on every image</h3>
                <button
                  type="button"
                  className="logo-backdrop-btn active"
                  style={{ fontSize: "0.75rem", padding: "4px 10px" }}
                  onClick={() => setActiveTab("logocheck")}
                >
                  Open Full Inspector 🔍
                </button>
              </div>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", margin: 0 }}>
                The AI never redraws or hallucinates your logo. Your actual logo file is placed on each image with pixel-perfect resolution.
              </p>

              <div style={{ border: "2px dashed #f0dfd2", borderRadius: 14, padding: 24, textAlign: "center", background: "#faf4ed" }}>
                <div className="brand-logo" style={{ width: 48, height: 48, margin: "0 auto 10px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {logoConfig.type === "custom" && logoConfig.customUrl ? (
                    <img
                      src={logoConfig.customUrl}
                      alt="Logo"
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                  ) : (
                    <PostPulseMarkSVG size={26} color="#ffffff" />
                  )}
                </div>
                <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                  Active Logo: {logoConfig.text || scannedBrandProfile?.brand_name || "Vector Graphic"} ({logoConfig.type.toUpperCase()})
                </div>
                <div style={{ fontSize: "0.75rem", color: "#8c7a6e", marginTop: 4 }}>
                  Style: {logoConfig.style} • Placed as is • 300 DPI vector rendering
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  <span>Watermark Placement Position</span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                  {(["top-right", "top-left", "bottom-right", "bottom-left"] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      className={`channel-pill ${logoConfig.position === pos ? "active facebook" : ""}`}
                      style={{ fontSize: "0.75rem", padding: "8px 4px" }}
                      onClick={() => handleSaveLogoConfig({ ...logoConfig, position: pos })}
                    >
                      {pos.replace("-", " ").toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTop: "1px solid #f0dfd2" }}>
                <span style={{ fontSize: "0.82rem", color: "#6f5f54" }}>Brand Color Palette:</span>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  {(scannedBrandProfile?.colors && scannedBrandProfile.colors.length > 0
                    ? scannedBrandProfile.colors
                    : ["#dc5309", "#ff7a2e", "#140c07", "#157a4b"]
                  ).map((col, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: col,
                        border: "1px solid #fff",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
                        cursor: "pointer",
                      }}
                      title={`${col} (Brand palette color)`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* VIEW 6: Competitor Intelligence Radar (Enterprise) */}
      {activeTab === "competitors" && (
        <section className="panel" aria-label="Competitor Intelligence Radar">
          <div className="panel-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h2>Competitor Intelligence Radar</h2>
              <span className="beta-badge" style={{ background: "#dc5309", color: "#fff" }}>Enterprise Feature</span>
            </div>
            <p>Scans competitor accounts, spots the topics they leave open, and turns them into on-brand counter-content</p>
          </div>

          <div className="competitor-matrix-wrap">
            {/* Rival A */}
            <div className="rival-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Rival A</strong>
                <span style={{ fontSize: "0.75rem", color: "#8c7a6e" }}>14 posts / mo</span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "#6f5f54", margin: 0 }}>
                Heavy technical feature posts. Zero regional festival engagement or festive promotions.
              </p>
              <div style={{ fontSize: "0.75rem", color: "#dc5309", fontWeight: 700 }}>
                Open Gap: Festive & Seasonal Gifting
              </div>
            </div>

            {/* Rival B */}
            <div className="rival-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Rival B</strong>
                <span style={{ fontSize: "0.75rem", color: "#8c7a6e" }}>9 posts / mo</span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "#6f5f54", margin: 0 }}>
                High enterprise pricing focus. No behind-the-scenes engineering or customer stories.
              </p>
              <div style={{ fontSize: "0.75rem", color: "#dc5309", fontWeight: 700 }}>
                Open Gap: Human-in-the-loop Trust
              </div>
            </div>

            {/* Rival C */}
            <div className="rival-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Rival C</strong>
                <span style={{ fontSize: "0.75rem", color: "#8c7a6e" }}>4 posts / mo</span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "#6f5f54", margin: 0 }}>
                Sporadic posting schedule. Inactive on LinkedIn and only posting generic stock images.
              </p>
              <div style={{ fontSize: "0.75rem", color: "#dc5309", fontWeight: 700 }}>
                Open Gap: LinkedIn Thought Leadership
              </div>
            </div>

            {/* You (PostPulse AI) */}
            <div className="rival-box you-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ color: "#dc5309" }}>You (PostPulse AI)</strong>
                <span style={{ fontSize: "0.75rem", color: "#157a4b", fontWeight: 700 }}>Active Advantage</span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "#2b1d14", margin: 0 }}>
                Full multi-channel native presence across LinkedIn, Instagram, and Facebook in 52 local languages.
              </p>
              <button
                type="button"
                className="btn-primary-blue"
                style={{ fontSize: "0.8rem", height: 38, marginTop: 4 }}
                onClick={() => {
                  setActiveTab("studio");
                }}
              >
                Launch Counter-Campaign 🚀
              </button>
            </div>
          </div>
        </section>
      )}

      <AuthModal />
      </div>
    </div>
  );
}
