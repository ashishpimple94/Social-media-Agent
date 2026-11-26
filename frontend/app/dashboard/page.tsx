"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sidebar, ActiveNavTab } from "../../components/Sidebar";
import { PromptStudio } from "../../components/PromptStudio";
import { ImagePreviewCanvas } from "../../components/ImagePreviewCanvas";
import { PromptLibraryView } from "../../components/PromptLibraryView";
import { GalleryView } from "../../components/GalleryView";
import { BrandKitView } from "../../components/BrandKitView";
import { TemplatesView } from "../../components/TemplatesView";
import { SettingsView } from "../../components/SettingsView";
import { EnterpriseAdminSuite } from "../../components/EnterpriseAdminSuite";
import { LogoConfig, DEFAULT_LOGO_CONFIG, sanitizeLogoConfig } from "../../components/BrandLogo";
import { UserNav } from "../../components/UserNav";
import { useAuth } from "../../context/AuthContext";
import { useGeneration } from "../../hooks/useGeneration";
import { useHistory } from "../../hooks/useHistory";
import { loadSavedImages } from "../../lib/favoritesStorage";
import { GenerationRequest, JobResponse } from "../../lib/api";

type ExtendedTab = ActiveNavTab | "admin";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Active view state
  const [activeTab, setActiveTab] = useState<ExtendedTab>("create");

  // Studio initial selection overrides from other views
  const [studioTopicId, setStudioTopicId] = useState<string | undefined>(undefined);
  const [studioSubId, setStudioSubId] = useState<string | undefined>(undefined);
  const [studioPromptText, setStudioPromptText] = useState<string | undefined>(undefined);

  // Saved items count badge
  const [savedCount, setSavedCount] = useState<number>(0);

  // Admin and logo state for enterprise admin suite
  const [logoConfig, setLogoConfig] = useState<LogoConfig>(DEFAULT_LOGO_CONFIG);
  const [strictBrandPolicy, setStrictBrandPolicy] = useState(true);
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);

  // Sync saved count
  const refreshSavedCount = useCallback(() => {
    const items = loadSavedImages();
    setSavedCount(items.length);
  }, []);

  useEffect(() => {
    refreshSavedCount();
    try {
      const saved = window.localStorage.getItem("postpulse_logo_config");
      if (saved) {
        setLogoConfig(sanitizeLogoConfig(JSON.parse(saved)));
      }
    } catch {}
  }, [refreshSavedCount]);

  // Auth gate
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/dashboard");
    }
  }, [user, authLoading, router]);

  // History hook
  const {
    history,
    loading: historyLoading,
    refresh: refreshHistory,
  } = useHistory(user?.id);

  const handleJobCompleted = useCallback(() => {
    refreshHistory();
    refreshSavedCount();
  }, [refreshHistory, refreshSavedCount]);

  // Generation hook
  const { job, error, busy, generate, selectJob } = useGeneration(handleJobCompleted);

  // Handlers for cross-component interactions
  const handleUsePromptInStudio = (catId: string, subId: string) => {
    setStudioTopicId(catId);
    setStudioSubId(subId);
    setStudioPromptText(undefined);
    setActiveTab("create");
  };

  const handleLoadTemplate = (topicId: string, subId: string) => {
    setStudioTopicId(topicId);
    setStudioSubId(subId);
    setStudioPromptText(undefined);
    setActiveTab("create");
  };

  const handleApplyBrandKit = () => {
    setActiveTab("create");
  };

  const handleEditPromptInStudio = (promptText: string) => {
    setStudioPromptText(promptText);
    setActiveTab("create");
  };

  const handleReusePromptInStudio = (promptText: string) => {
    setStudioPromptText(promptText);
    setActiveTab("create");
  };

  const handleRegenerate = () => {
    if (!job) return;
    const req = job.request;
    const newSeed = Math.floor(Math.random() * 900000000) + 100000000;
    generate({
      ...req,
      seed: newSeed,
      enhance_prompt: true,
    });
  };

  if (authLoading) {
    return (
      <div
        style={{
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 16,
          background: "#fdfbf7",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "3px solid #fed7aa",
            borderTopColor: "#ea580c",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <p style={{ color: "#64748b", fontSize: "0.95rem", fontWeight: 600 }}>
          Opening PostPulse AI Creative Studio...
        </p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Titles for top bar header
  const VIEW_TITLES: Record<ExtendedTab, { title: string; badge: string }> = {
    create: { title: "AI Creative Studio", badge: "2-Column Workspace" },
    library: { title: "AI Prompt Library", badge: "70+ Curated Prompts" },
    history: { title: "My Generations", badge: `${history.length} Assets` },
    saved: { title: "Saved Images & Gallery", badge: `${savedCount} Favorites` },
    templates: { title: "Campaign Templates", badge: "Instant Launch" },
    brandkit: { title: "Brand Kit & Identity Studio", badge: "Brand Consistency" },
    settings: { title: "Studio Settings & API Health", badge: "OpenRouter Active" },
    admin: { title: "Enterprise Admin Console", badge: "Live Monitoring" },
  };

  return (
    <div className="app-studio-layout">
      {/* 1. LEFT SIDEBAR */}
      <Sidebar
        activeTab={activeTab === "admin" ? "create" : activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          refreshSavedCount();
        }}
        savedCount={savedCount}
      />

      {/* 2. MAIN CONTENT AREA */}
      <div className="studio-main-content">
        {/* Top Executive App Bar */}
        <header className="studio-top-bar">
          <div className="topbar-left">
            <h1 className="topbar-page-title">{VIEW_TITLES[activeTab].title}</h1>
            <span className="badge-pill">{VIEW_TITLES[activeTab].badge}</span>
          </div>

          <div className="topbar-right">
            {/* Live Engine Indicator */}
            <div className="admin-header-status-pill">
              <span className="status-pulsing-dot" />
              <span>OpenRouter + FLUX.1 Diffusion Active</span>
            </div>

            {/* Admin Console Toggle for privileged users */}
            {(user.role === "admin" || user.email.includes("admin") || user.email.includes("ashish")) && (
              <button
                type="button"
                className={`logo-backdrop-btn ${activeTab === "admin" ? "active" : ""}`}
                onClick={() => setActiveTab(activeTab === "admin" ? "create" : "admin")}
                title="Toggle Enterprise Admin Suite"
              >
                {activeTab === "admin" ? "← Back to Studio" : "🛡️ Admin Console"}
              </button>
            )}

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
        </header>

        {/* Dynamic Content Views */}
        <main style={{ flex: 1, minWidth: 0 }}>
          {/* VIEW 1: 2-COLUMN CREATION WORKSPACE */}
          {activeTab === "create" && (
            <div className="studio-workspace-split">
              {/* Left Panel: Prompt and Generation Controls */}
              <div>
                <PromptStudio
                  onSubmit={generate}
                  busy={busy}
                  initialTopicId={studioTopicId}
                  initialSubId={studioSubId}
                  initialPrompt={studioPromptText}
                />
              </div>

              {/* Right Panel: Image Preview Canvas & Social Mockups */}
              <div>
                <ImagePreviewCanvas
                  job={job}
                  busy={busy}
                  onRegenerate={handleRegenerate}
                  onEditPrompt={handleEditPromptInStudio}
                />
              </div>
            </div>
          )}

          {/* VIEW 2: AI PROMPT LIBRARY */}
          {activeTab === "library" && (
            <PromptLibraryView onUsePromptInStudio={handleUsePromptInStudio} />
          )}

          {/* VIEW 3: MY GENERATIONS */}
          {activeTab === "history" && (
            <GalleryView
              historyJobs={history}
              onReusePrompt={handleReusePromptInStudio}
              favoritesOnly={false}
            />
          )}

          {/* VIEW 4: SAVED IMAGES / FAVORITES */}
          {activeTab === "saved" && (
            <GalleryView
              historyJobs={history}
              onReusePrompt={handleReusePromptInStudio}
              favoritesOnly={true}
            />
          )}

          {/* VIEW 5: CAMPAIGN TEMPLATES */}
          {activeTab === "templates" && (
            <TemplatesView onLoadTemplate={handleLoadTemplate} />
          )}

          {/* VIEW 6: BRAND KIT */}
          {activeTab === "brandkit" && (
            <BrandKitView onApplyToStudio={handleApplyBrandKit} />
          )}

          {/* VIEW 7: SETTINGS & API HEALTH */}
          {activeTab === "settings" && <SettingsView />}

          {/* VIEW 8: ENTERPRISE ADMIN COMMAND CENTER */}
          {activeTab === "admin" && (
            <div style={{ padding: "20px 28px" }}>
              <EnterpriseAdminSuite
                user={user}
                history={history}
                logoConfig={logoConfig}
                strictBrandPolicy={strictBrandPolicy}
                setStrictBrandPolicy={setStrictBrandPolicy}
                watermarkEnabled={watermarkEnabled}
                setWatermarkEnabled={setWatermarkEnabled}
                autopilotPosts={[]}
                togglePostApproval={() => {}}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
