"use client";

import { useRef, useState } from "react";
import { Activity, ArrowRight, BookOpen, Calendar, CheckCircle2, Clock, LayoutTemplate, Plus, Star, Tag, Wand2, X } from "./Icons";
import type { JobResponse, JobStatus } from "../lib/api";
import { DashboardSocialManager } from "./DashboardSocialManager";
import { LiveActivityFeed } from "./LiveActivityFeed";
import { DashboardPromptIdeas } from "./DashboardPromptIdeas";
import { HiringCampaign } from "./HiringCampaign";
import type { DashboardPrompt } from "../lib/dashboardPrompts";
import type { ActiveNavTab } from "./Sidebar";

interface ExecutiveDashboardViewProps {
  accountId: string;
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

export function ExecutiveDashboardView({
  accountId,
  historyJobs,
  historyLoading,
  historyError,
  onNavigateTab,
  onUseSuggestedPrompt,
  onOpenDraft,
  generationBusy,
}: ExecutiveDashboardViewProps) {
  const [status, setStatus] = useState("all");
  const draftFilterRef = useRef<HTMLSelectElement>(null);
  const draftCounts: Record<JobStatus, number> = { done: 0, running: 0, queued: 0, failed: 0 };
  for (const job of historyJobs) draftCounts[job.status]++;
  const recent = historyJobs.filter((job) => status === "all" || job.status === status).slice(0, 6);

  return (
    <div className="overview-dashboard">
      <header className="overview-hero">
        <div>
          <h1>Social workspace</h1>
          <p>Create on-brand posts, review drafts, and manage your publishing schedule.</p>
        </div>
        <div className="overview-actions">
          <button type="button" className="action-btn primary" onClick={() => onNavigateTab("create")}><Plus size={18} /> Create a post</button>
          <button type="button" className="action-btn" onClick={() => onNavigateTab("schedule")}><Calendar size={17} /> View schedule</button>
        </div>
      </header>

      <section className="overview-widget" aria-labelledby="draft-pipeline-title">
        <h2 id="draft-pipeline-title" className="card-title">Recent draft pipeline</h2>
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
                  draftFilterRef.current?.focus();
                }}
              >
                <span className="overview-widget-icon"><Icon size={19} /></span>
                <span><strong>{draftCounts[stage]}</strong><small>{label}</small></span>
                <ArrowRight className="overview-widget-arrow" size={16} />
              </button>
            ))}
          </div>
        )}
      </section>

      <DashboardPromptIdeas onUsePrompt={onUseSuggestedPrompt} />
      <HiringCampaign accountId={accountId} onUsePrompt={onUseSuggestedPrompt} />

      <div className="overview-columns">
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
              <p>{status === "all" ? "Your generated posts will appear here." : "No drafts match this status."}</p>
              <button type="button" className="btn-outline-sm" onClick={() => status === "all" ? onNavigateTab("create") : setStatus("all")}>
                {status === "all" ? "Create your first post" : "Clear filter"}
              </button>
            </div>
          )}
        </section>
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
      </div>

      <DashboardSocialManager onNavigateSchedule={() => onNavigateTab("schedule")} onNavigateCreate={() => onNavigateTab("create")} />
      <LiveActivityFeed onNavigateTab={onNavigateTab} />
    </div>
  );
}
