"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, BookOpen, Calendar, CheckCircle2, Clock, LayoutTemplate, Plus, Star, Tag, Wand2, X, Zap, Settings, Image as ImageIcon } from "./Icons";
import type { JobResponse, JobStatus } from "../lib/api";
import { DashboardSocialManager } from "./DashboardSocialManager";
import { LiveActivityFeed } from "./LiveActivityFeed";
import { DashboardPromptIdeas } from "./DashboardPromptIdeas";
import { HiringCampaign } from "./HiringCampaign";
import { WorkflowMotion } from "./WorkflowMotion";
import type { DashboardPrompt } from "../lib/dashboardPrompts";
import type { ActiveNavTab } from "./Sidebar";

interface ExecutiveDashboardViewProps {
  accountId: string;
  firstName?: string;
  credits?: number;
  historyJobs: JobResponse[];
  historyLoading: boolean;
  historyError: string | null;
  onNavigateTab: (tab: ActiveNavTab) => void;
  onUseSuggestedPrompt: (idea: DashboardPrompt) => void;
  onOpenDraft: (job: JobResponse) => void;
  generationBusy: boolean;
}

const WORKFLOWS = [
  { tab: "library", title: "Prompt library", description: "Find a starting point for your next post.", icon: BookOpen },
  { tab: "templates", title: "Campaign templates", description: "Start with a campaign layout.", icon: LayoutTemplate },
  { tab: "brandkit", title: "Brand Kit", description: "Manage your identity and approved facts.", icon: Tag },
  { tab: "saved", title: "Saved visuals", description: "Return to visuals you’ve bookmarked.", icon: Star },
] as const;

const DRAFT_STAGES = [
  { status: "done", label: "Ready", icon: CheckCircle2 },
  { status: "running", label: "Generating", icon: Activity },
  { status: "queued", label: "Queued", icon: Clock },
  { status: "failed", label: "Failed", icon: X },
] as const;

const WIDGETS = [
  { id: "drafts", label: "Draft pipeline and recent drafts" },
  { id: "tools", label: "Workspace tools" },
  { id: "ideas", label: "Post ideas" },
  { id: "publishing", label: "Publishing" },
  { id: "hiring", label: "Hiring campaign" },
  { id: "activity", label: "Live activity" },
] as const;

type WidgetId = (typeof WIDGETS)[number]["id"];

function DraftCount({ count }: { count: number }) {
  const [displayed, setDisplayed] = useState(count);
  const previous = useRef(0);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;

    function showCount() {
      cancelAnimationFrame(frame);
      previous.current = count;
      setDisplayed(count);
    }

    if (!motion.matches || previous.current === count) {
      showCount();
      return;
    }

    const from = previous.current;
    const started = performance.now();
    function tick(now: number) {
      const progress = Math.min(Math.max((now - started) / 460, 0), 1);
      previous.current = Math.round(from + (count - from) * (1 - (1 - progress) ** 3));
      setDisplayed(previous.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    motion.addEventListener("change", showCount);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", showCount);
    };
  }, [count]);

  return <strong aria-hidden="true">{displayed}</strong>;
}

export function ExecutiveDashboardView({
  accountId,
  firstName,
  credits,
  historyJobs,
  historyLoading,
  historyError,
  onNavigateTab,
  onUseSuggestedPrompt,
  onOpenDraft,
  generationBusy,
}: ExecutiveDashboardViewProps) {
  const storageKey = `zorvyn.dashboard.hiddenWidgets.${accountId}`;
  const [hidden, setHidden] = useState<WidgetId[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
      setHidden(WIDGETS.filter(({ id }) => Array.isArray(saved) && saved.includes(id)).map(({ id }) => id));
    } catch {
      setHidden([]);
    }
  }, [storageKey]);

  function updateWidgets(next: WidgetId[]) {
    setHidden(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Preferences still apply for the current view when storage is unavailable.
    }
  }

  const [status, setStatus] = useState("all");
  const draftFilterRef = useRef<HTMLSelectElement>(null);
  const draftCounts: Record<JobStatus, number> = { done: 0, running: 0, queued: 0, failed: 0 };
  for (const job of historyJobs) draftCounts[job.status]++;
  const recent = historyJobs.filter((job) => status === "all" || job.status === status).slice(0, 6);

  return (
    <div className="overview-dashboard pro-overview">
      <div className="pro-overview-top">
        <div>
          <h1>{firstName ? `Welcome, ${firstName}` : "Your creative workspace"}</h1>
          <p>Create, review and publish — all from one place.</p>
        </div>
        <Link href="/credits" className="pro-credit-link">
          <span className="pro-credit-icon"><Zap size={18} /></span>
          <span><small>Available credits</small><strong>{typeof credits === "number" ? credits.toLocaleString("en-IN") : "—"}</strong></span>
          <ArrowRight size={17} />
        </Link>
      </div>
      <section className="overview-hero pro-hero" aria-labelledby="pro-hero-title">
        <WorkflowMotion />
        <div className="pro-hero-copy">
          <span className="pro-hero-kicker"><Wand2 size={16} /> Image Studio</span>
          <h2 id="pro-hero-title">Your next great post<br />starts <em>with an idea.</em></h2>
          <p>Turn a simple brief into brand-ready visuals and captions, then schedule across your channels.</p>
          <div className="overview-actions">
            <button type="button" className="action-btn primary" onClick={() => onNavigateTab("create")}><Plus size={18} /> Create a post <ArrowRight size={16} /></button>
            <button type="button" className="action-btn" onClick={() => onNavigateTab("schedule")}><Calendar size={17} /> View schedule</button>
          </div>
        </div>
        <div className="pro-hero-art" aria-hidden="true">
          <div className="pro-art-orbit" />
          <div className="pro-art-card pro-art-back"><img src="/zorvyn-landing/assets/gallery-billboard.webp" alt="" decoding="async" /></div>
          <div className="pro-art-card pro-art-front"><img src="/zorvyn-landing/assets/gallery-green-perfume.webp" alt="" decoding="async" /></div>
          <div className="pro-art-tag"><ImageIcon size={15} /> Creative examples</div>
        </div>
      </section>

      <div className="pro-overview-toolbar">
        <h2>Workspace overview</h2>
        <details className="studio-card overview-widget-settings">
          <summary><Settings size={16} /> Customize widgets</summary>
        <fieldset>
          <legend>Visible widgets</legend>
          {WIDGETS.map(({ id, label }) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={!hidden.includes(id)}
                onChange={(event) => updateWidgets(event.target.checked ? hidden.filter((item) => item !== id) : [...hidden, id])}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <button type="button" className="btn-outline-sm" onClick={() => updateWidgets([])} disabled={!hidden.length}>
          Reset to default
        </button>
        </details>
      </div>

      {!hidden.includes("drafts") && (
            <section className="overview-widget" aria-labelledby="draft-pipeline-title">
              <h2 id="draft-pipeline-title" className="pro-metric-title">Draft pipeline</h2>
              {historyLoading ? <p role="status">Loading draft counts…</p> : historyError ? <p role="status">Draft counts are unavailable.</p> : (
                <div className="overview-widget-grid">
                  {DRAFT_STAGES.map(({ status: stage, label, icon: Icon }) => (
                    <button
                      key={stage}
                      type="button"
                      data-stage={stage}
                      className="overview-widget-card"
                      aria-label={`Filter recent drafts: ${draftCounts[stage]} ${label.toLowerCase()}`}
                      aria-controls="recent-drafts"
                      aria-pressed={status === stage}
                      onClick={() => {
                        setStatus(stage);
                        const filter = draftFilterRef.current;
                        if (!filter) return;
                        filter.focus({ preventScroll: true });
                        filter.scrollIntoView({ block: "center", inline: "nearest" });
                      }}
                    >
                      <span className="overview-widget-icon"><Icon size={19} /></span>
                      <span className="pro-metric-value"><small>{label}</small><DraftCount count={draftCounts[stage]} /></span>
                      <ArrowRight className="overview-widget-arrow" size={16} />
                    </button>
                  ))}
                </div>
              )}
            </section>
      )}
      <div className="overview-widget-layout">
        {!hidden.includes("drafts") && (
          <div className="overview-widget-stack">
            <section id="recent-drafts" className="studio-card overview-panel" aria-labelledby="recent-drafts-title">
              <header className="overview-section-heading">
                <h2 id="recent-drafts-title" className="card-title"><Activity size={18} /> Recent drafts</h2>
                <div className="overview-actions">
                  <select ref={draftFilterRef} aria-label="Filter recent drafts by status" className="form-input" value={status} onChange={(event) => setStatus(event.target.value)}>
                    <option value="all">All statuses</option>
                    {DRAFT_STAGES.map(({ status: stage, label }) => <option key={stage} value={stage}>{label}</option>)}
                  </select>
                  <button type="button" className="btn-outline-sm" onClick={() => onNavigateTab("history")}>View all</button>
                </div>
              </header>
              {recent.length ? (
                <ul className="overview-drafts">
                  {recent.map((job) => (
                    <li key={job.id}>
                      <button type="button" className="overview-draft" disabled={generationBusy || job.status === "queued" || job.status === "running"} onClick={() => onOpenDraft(job)}>
                        <span className="overview-draft-thumb">
                          {job.image_urls?.[0] ? <img src={job.image_urls[0]} alt="" loading="lazy" /> : <Clock size={18} />}
                        </span>
                        <span className="overview-draft-copy">
                          <strong>{job.campaign_name || "Social post"}</strong>
                          <span>{job.request?.prompt}</span>
                        </span>
                        <span className="overview-draft-status" data-status={job.status}>{job.status === "done" ? "Ready" : job.status === "running" ? "Generating" : job.status}</span>
                        <ArrowRight size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="overview-empty">
                  <span className="pro-empty-icon"><ImageIcon size={25} /></span>
                  <strong>{historyLoading ? "Loading drafts…" : historyError ? "Unable to load drafts" : status === "all" ? "Start your next creative" : "No matching drafts"}</strong>
                  <p>{historyLoading ? "Your recent activity is loading." : historyError ? "Open generation history to try again." : status === "all" ? "Your generated posts will appear here." : "Choose another status to see your work."}</p>
                  {!historyLoading && (
                    <button type="button" className="btn-outline-sm" onClick={() => historyError ? onNavigateTab("history") : status === "all" ? onNavigateTab("create") : setStatus("all")}>
                      {historyError ? "Open history" : status === "all" ? "Create your first post" : "Clear filter"}
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
        {!hidden.includes("tools") && (
          <section className="studio-card overview-panel" aria-labelledby="workspace-tools-title">
            <h2 id="workspace-tools-title" className="card-title"><Wand2 size={18} /> Workspace tools</h2>
            <ul className="overview-workflows">
              {WORKFLOWS.map(({ tab, title, description, icon: Icon }) => (
                <li key={tab}>
                  <button className="overview-workflow" type="button" onClick={() => onNavigateTab(tab)}>
                    <span className="overview-tool-icon"><Icon size={18} /></span>
                    <span><strong>{title}</strong><small>{description}</small></span>
                    <ArrowRight size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!hidden.includes("ideas") && (
          <div className="studio-card overview-panel overview-widget-wide">
            <DashboardPromptIdeas onUsePrompt={onUseSuggestedPrompt} />
          </div>
        )}
        {!hidden.includes("publishing") && (
          <div className="overview-widget-wide">
            <DashboardSocialManager onNavigateSchedule={() => onNavigateTab("schedule")} onNavigateCreate={() => onNavigateTab("create")} />
          </div>
        )}
        {!hidden.includes("hiring") && (
          <div className="overview-widget-wide">
            <HiringCampaign accountId={accountId} onUsePrompt={onUseSuggestedPrompt} />
          </div>
        )}
        {!hidden.includes("activity") && (
          <div className="overview-widget-wide">
            <LiveActivityFeed onNavigateTab={onNavigateTab} />
          </div>
        )}
      </div>
      {hidden.length === WIDGETS.length && <p>All widgets are hidden. Open Customize widgets to bring them back.</p>}
    </div>
  );
}
