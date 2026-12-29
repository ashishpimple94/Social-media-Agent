"use client";

import "./dashboard-pro.css";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Sidebar, ActiveNavTab } from "../../components/Sidebar";
import { EnterpriseNavbar } from "../../components/EnterpriseNavbar";
import { ExecutiveDashboardView } from "../../components/ExecutiveDashboardView";
import { QuickCampaign } from "../../components/QuickCampaign";
import { PromptStudio } from "../../components/PromptStudio";
import { DashboardPrompt, PROMPT_PLATFORMS } from "../../lib/dashboardPrompts";
import { LANDING_BRIEF_PROMPTS } from "../../lib/landingBriefs";
import type { HiringBrief } from "../../lib/api";
import { ImagePreviewCanvas } from "../../components/ImagePreviewCanvas";
import { PostSchedulePanel } from "../../components/PostSchedulePanel";
import type { ApprovalSelection } from "../../lib/approvalCaption";
import { PromptLibraryView } from "../../components/PromptLibraryView";
import { GalleryView } from "../../components/GalleryView";
import { BrandKitView } from "../../components/BrandKitView";
import { TemplatesView } from "../../components/TemplatesView";
import { SchedulerCalendarView } from "../../components/SchedulerCalendarView";
import { SettingsView } from "../../components/SettingsView";
import { EnterpriseAdminSuite } from "../../components/EnterpriseAdminSuite";
import { CommandPaletteModal } from "../../components/CommandPaletteModal";
import { CampaignExamples } from "../../components/EnterpriseSlider";
import { useAuth } from "../../context/AuthContext";
import { useGeneration } from "../../hooks/useGeneration";
import { useHistory } from "../../hooks/useHistory";
import { loadSavedImages } from "../../lib/favoritesStorage";

type ExtendedTab = ActiveNavTab | "admin";

function DashboardContent() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();

  const searchParams = useSearchParams();

  // Active view state (supports ?tab=create or ?tab=dashboard, defaults to dashboard)
  const initialTab = (searchParams?.get("tab") as ExtendedTab) || "dashboard";
  const sampleBrief = initialTab === "create" ? searchParams.get("brief") : null;
  const samplePlatform = searchParams.get("platform");
  const samplePrompt = sampleBrief && Object.hasOwn(LANDING_BRIEF_PROMPTS, sampleBrief)
    ? LANDING_BRIEF_PROMPTS[sampleBrief as keyof typeof LANDING_BRIEF_PROMPTS]
    : undefined;
  const samplePreset = samplePrompt && samplePlatform && Object.hasOwn(PROMPT_PLATFORMS, samplePlatform)
    ? PROMPT_PLATFORMS[samplePlatform as keyof typeof PROMPT_PLATFORMS].presetId
    : undefined;
  const [activeTab, setActiveTab] = useState<ExtendedTab>(
    ["dashboard", "create", "schedule", "library", "history", "saved", "templates", "brandkit", "settings", "admin"].includes(initialTab)
      ? initialTab
      : "dashboard"
  );

  // Left Drawer collapsible state
  const [desktopDrawerCollapsed, setDesktopDrawerCollapsed] = useState(false);
  const [mobileLayout, setMobileLayout] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const isDrawerCollapsed = mobileLayout ? !mobileDrawerOpen : desktopDrawerCollapsed;
  const closeMobileDrawer = useCallback(() => setMobileDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => {
    if (window.matchMedia("(max-width: 768px)").matches) {
      setMobileDrawerOpen(open => !open);
    } else {
      setDesktopDrawerCollapsed(collapsed => !collapsed);
    }
  }, []);

  // Command palette modal state
  const [isCommandModalOpen, setIsCommandModalOpen] = useState<boolean>(false);
  const mainViewport = useRef<HTMLElement>(null);

  useEffect(() => {
    const viewport = mainViewport.current;
    viewport?.scrollTo({ top: 0, behavior: "instant" });
    window.scrollTo({ top: 0, behavior: "instant" });

    if (!viewport || activeTab === "dashboard" || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const entrance = viewport.animate([{ opacity: 0.55 }, { opacity: 1 }], {
      duration: 180,
      easing: "ease-out",
    });
    return () => entrance.cancel();
  }, [activeTab]);

  // Studio initial selection overrides from other views
  const [studioTopicId, setStudioTopicId] = useState<string | undefined>(undefined);
  const [studioSubId, setStudioSubId] = useState<string | undefined>(undefined);
  const [studioPromptText, setStudioPromptText] = useState<string | undefined>(samplePrompt);
  const [studioPresetId, setStudioPresetId] = useState<string | undefined>(samplePreset);
  const [studioHiring, setStudioHiring] = useState<HiringBrief | undefined>(undefined);

  // Saved items count badge
  const [savedCount, setSavedCount] = useState<number>(0);

  // Admin policy controls
  const [strictBrandPolicy, setStrictBrandPolicy] = useState(true);
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);

  // Sync saved count
  const refreshSavedCount = useCallback(() => {
    const items = loadSavedImages();
    setSavedCount(items.length);
  }, []);

  useEffect(() => {
    refreshSavedCount();
  }, [refreshSavedCount]);

  // Auth gate
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
  }, [user, authLoading, router]);

  // Global Ctrl+K (Command search) and Ctrl+B (Toggle Sidebar) listeners
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        closeMobileDrawer();
        setIsCommandModalOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleDrawer();
      }
      if (e.key === "Escape" && !e.defaultPrevented && window.matchMedia("(max-width: 768px)").matches) {
        closeMobileDrawer();
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [toggleDrawer, closeMobileDrawer]);

  // Collapse off-canvas navigation when entering the mobile layout.
  useEffect(() => {
    const mobileLayout = window.matchMedia("(max-width: 768px)");
    const syncLayout = () => {
      setMobileLayout(mobileLayout.matches);
      setMobileDrawerOpen(false);
    };
    syncLayout();
    mobileLayout.addEventListener("change", syncLayout);
    return () => mobileLayout.removeEventListener("change", syncLayout);
  }, []);

  // Modal-like keyboard navigation and focus restoration on small screens.
  useEffect(() => {
    if (!mobileLayout || !mobileDrawerOpen || !user) return;
    const sidebar = document.getElementById("workspace-sidebar");
    if (!sidebar) return;
    const trigger = document.querySelector<HTMLButtonElement>(".btn-nav-drawer-toggle");
    const scroller = document.documentElement;
    const previousOverflow = scroller.style.overflow;
    scroller.style.overflow = "hidden";
    sidebar.querySelector<HTMLButtonElement>(".sidebar-mobile-close")?.focus({ preventScroll: true });
    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = Array.from(sidebar.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]'))
        .filter(item => item.getClientRects().length > 0);
      const first = items[0], last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !sidebar.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !sidebar.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    };
    document.addEventListener("keydown", handleTab);
    return () => {
      scroller.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleTab);
      if (window.matchMedia("(max-width: 768px)").matches) requestAnimationFrame(() => trigger?.focus({ preventScroll: true }));
    };
  }, [mobileLayout, mobileDrawerOpen, user?.id]);

  // History hook
  const {
    history,
    loading: historyLoading,
    error: historyError,
    refresh: refreshHistory,
  } = useHistory(user?.id);

  const handleJobCompleted = useCallback(() => {
    refreshHistory();
    refreshSavedCount();
    refreshUser();
  }, [refreshHistory, refreshSavedCount, refreshUser]);

  // Generation hook
  const { job, error, busy, generate, selectJob } = useGeneration(handleJobCompleted);
  const [approvalSelection, setApprovalSelection] = useState<ApprovalSelection | undefined>();

  // Handlers for cross-component interactions
  const handleUsePromptInStudio = (catId: string, subId: string) => {
    setStudioHiring(undefined);
    setStudioTopicId(catId);
    setStudioSubId(subId);
    setStudioPromptText(undefined);
    setStudioPresetId(undefined);
    setActiveTab("create");
  };

  const handleLoadTemplate = (topicId: string, subId: string) => {
    setStudioHiring(undefined);
    setStudioTopicId(topicId);
    setStudioSubId(subId);
    setStudioPromptText(undefined);
    setStudioPresetId(undefined);
    setActiveTab("create");
  };

  const handleApplyBrandKit = () => {
    setStudioHiring(undefined);
    setActiveTab("create");
  };

  const handleEditPromptInStudio = (promptText: string) => {
    setStudioPromptText(promptText);
    setActiveTab("create");
  };

  const handleReusePromptInStudio = (promptText: string) => {
    setStudioHiring(undefined);
    setStudioPresetId(undefined);
    setStudioPromptText(promptText);
    setActiveTab("create");
  };

  const handleUseSuggestedPrompt = (idea: DashboardPrompt) => {
    setStudioHiring(idea.hiring);
    setStudioTopicId(idea.topicId ?? "business");
    setStudioSubId(idea.subId ?? "brand_awareness");
    setStudioPromptText(idea.prompt);
    setStudioPresetId(PROMPT_PLATFORMS[idea.platform].presetId);
    setActiveTab("create");
  };

  const navigateDashboard = (tab: ActiveNavTab) => {
    if (tab === "create") {
      setStudioHiring(undefined);
      setStudioTopicId(undefined);
      setStudioSubId(undefined);
      setStudioPromptText(undefined);
      setStudioPresetId(undefined);
    }
    setActiveTab(tab);
  };

  const handleOpenDraft = (draft: Parameters<typeof selectJob>[0]) => {
    navigateDashboard("create");
    setStudioHiring(draft.request.hiring ?? undefined);
    setStudioPromptText(draft.request.prompt);
    const platform = draft.channels?.[0];
    if (platform && platform in PROMPT_PLATFORMS) {
      setStudioPresetId(PROMPT_PLATFORMS[platform as keyof typeof PROMPT_PLATFORMS].presetId);
    }
    selectJob(draft);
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
          Opening Zorvyn Enterprise Studio...
        </p>
      </div>
    );
  }

  if (!user) {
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
          Connecting Zorvyn Enterprise Studio...
        </p>
      </div>
    );
  }

  // Titles for top navbar
  const VIEW_TITLES: Record<ExtendedTab, { title: string; badge: string }> = {
    dashboard: { title: "Overview", badge: "" },
    create: { title: "Image Studio", badge: "" },
    schedule: { title: "Post Scheduler", badge: "" },
    library: { title: "Prompt Library", badge: "" },
    history: { title: "My Generations", badge: `${history.length} Assets` },
    saved: { title: "Saved Images & Gallery", badge: `${savedCount} Favorites` },
    templates: { title: "Campaign Templates", badge: "Instant Blueprints" },
    brandkit: { title: "Brand Kit", badge: "" },
    settings: { title: "Studio Settings & API Health", badge: "Engine Active" },
    admin: { title: "Enterprise Admin Console", badge: "Live Monitoring" },
  };

  return (
    <div className={`app-studio-root zorvyn-pro-shell ${activeTab === "create" ? "studio-locked-view" : ""}`}>
      {/* 1. Full-Width Unified Enterprise Top Navbar */}
      <EnterpriseNavbar
        activeTabTitle={VIEW_TITLES[activeTab].title}
        activeTabBadge={VIEW_TITLES[activeTab].badge}
        isDrawerCollapsed={isDrawerCollapsed}
        isMobileLayout={mobileLayout}
        drawerModalOpen={mobileLayout && mobileDrawerOpen}
        onToggleDrawer={toggleDrawer}
        onOpenCommandSearch={() => setIsCommandModalOpen(true)}
        onToggleAdmin={() => setActiveTab(activeTab === "admin" ? "dashboard" : "admin")}
        isAdminActive={activeTab === "admin"}
        onSelectTab={(tab) => {
          navigateDashboard(tab as ExtendedTab);
          refreshSavedCount();
        }}
      />

      {/* 2. Workspace Body: Collapsible Drawer + Main Viewport */}
      <div className={`app-studio-body ${isDrawerCollapsed ? "drawer-collapsed" : ""} ${mobileDrawerOpen ? "mobile-drawer-open" : ""} ${activeTab === "create" ? "studio-locked-view" : ""}`}>
        {/* Mobile Drawer Backdrop Overlay */}
        <button
          type="button"
          className="sidebar-backdrop-mobile"
          onClick={closeMobileDrawer}
          aria-label="Close navigation overlay"
          aria-hidden={!(mobileLayout && mobileDrawerOpen)}
          tabIndex={-1}
        />

        {/* Left Collapsible Navigation Drawer */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            navigateDashboard(tab);
            refreshSavedCount();
            closeMobileDrawer();
          }}
          savedCount={savedCount}
          isCollapsed={isDrawerCollapsed}
          isMobileLayout={mobileLayout}
          onToggleCollapse={toggleDrawer}
        />

        {/* Dynamic Content Views */}
        <main ref={mainViewport} inert={mobileLayout && mobileDrawerOpen} className={`studio-main-viewport ${activeTab === "create" ? "studio-locked-view" : ""}`}>
          {/* VIEW 0: EXECUTIVE COMMAND DASHBOARD */}
          {activeTab === "dashboard" && (
            <ExecutiveDashboardView
              key={user.id}
              accountId={user.id}
              firstName={user.full_name?.trim().split(/\s+/)[0]}
              credits={user.tokens_remaining}
              historyJobs={history}
              historyLoading={historyLoading}
              historyError={historyError}
              onUseSuggestedPrompt={handleUseSuggestedPrompt}
              onNavigateTab={navigateDashboard}
              onOpenDraft={handleOpenDraft}
              generationBusy={busy}
            />
          )}

          {/* VIEW 1: 2-COLUMN CREATION WORKSPACE (100% Full Viewport Canvas) */}
          {activeTab === "create" && (
            <div className="studio-workspace-split">
              {/* Left Panel: Prompt and Generation Controls */}
              <div className="studio-col-left">
                <QuickCampaign key={user.id} busy={busy} onReview={handleOpenDraft} onJobsChanged={handleJobCompleted} />
                <PromptStudio
                  onSubmit={generate}
                  busy={busy}
                  initialTopicId={studioTopicId}
                  initialSubId={studioSubId}
                  initialPrompt={studioPromptText}
                  initialPresetId={studioPresetId}
                  initialHiring={studioHiring}
                />
              </div>

              {/* Right Panel: Image Preview + Inline Post Scheduling */}
              <div className="studio-col-right">
                <ImagePreviewCanvas
                  job={job}
                  busy={busy}
                  onRegenerate={handleRegenerate}
                  onEditPrompt={handleEditPromptInStudio}
                  onApprovalSelectionChange={setApprovalSelection}
                />
                <PostSchedulePanel
                  job={job}
                  approvalSelection={approvalSelection}
                  onNavigateSchedule={() => setActiveTab("schedule")}
                />
              </div>
            </div>
          )}

          {/* VIEW: AUTONOMOUS POST SCHEDULER & QUEUE */}
          {activeTab === "schedule" && (
            <SchedulerCalendarView />
          )}

          {/* VIEW 2: AI PROMPT LIBRARY */}
          {activeTab === "library" && (
            <>
              <CampaignExamples brandName={user.brand_profile?.brandName} onUsePrompt={handleUseSuggestedPrompt} />
              <PromptLibraryView onUsePromptInStudio={handleUsePromptInStudio} />
            </>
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

      {/* Global Command Palette Modal (Ctrl+K) */}
      <CommandPaletteModal
        isOpen={isCommandModalOpen}
        onClose={() => setIsCommandModalOpen(false)}
        onSelectTopic={handleUsePromptInStudio}
        onNavigateTab={(tab) => navigateDashboard(tab as ExtendedTab)}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense
      fallback={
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
            Loading Zorvyn Enterprise Studio...
          </p>
        </div>
      }
    >
      <DashboardContent />
    </React.Suspense>
  );
}
