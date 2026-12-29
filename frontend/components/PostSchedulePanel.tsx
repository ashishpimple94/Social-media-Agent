"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  apiGetConnectedPlatforms,
  apiSchedulePost,
  ConnectedPlatformsResponse,
  JobResponse,
  ScheduledPost,
} from "../lib/api";
import { SocialConnectModal } from "./SocialConnectModal";
import { DraftMemoryFeedback } from "./AgentMemory";
import { EmailApprovalButton } from "./EmailApprovalButton";
import { useAuth } from "../context/AuthContext";
import { generatedCaption, type ApprovalSelection } from "../lib/approvalCaption";

interface PostSchedulePanelProps {
  job: JobResponse | null;
  approvalSelection?: ApprovalSelection;
  onNavigateSchedule?: () => void;
}

const PLATFORMS = [
  { id: "instagram", name: "Instagram" },
  { id: "linkedin", name: "LinkedIn" },
  { id: "facebook", name: "Facebook" },
];

function nextLocalTime() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  return new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function DraftReview({ job, onNavigateSchedule, initialImageIndex = 0, initialCaption, initialHashtags, emailReview = false }: { job: JobResponse; onNavigateSchedule?: () => void; initialImageIndex?: number; initialCaption?: string; initialHashtags?: string; emailReview?: boolean }) {
  const channel = job.channels?.[0] ?? "";
  const suggested = PLATFORMS.some(({ id }) => id === channel) ? [channel] : [];
  const [platforms, setPlatforms] = useState<string[]>(suggested);
  const [imageUrl, setImageUrl] = useState(job.image_urls[initialImageIndex] || job.image_urls[0]);
  const [caption, setCaption] = useState(initialCaption ?? (job.platform_captions?.[channel] || job.caption || ""));
  const [hashtags, setHashtags] = useState(initialHashtags ?? job.platform_hashtags?.[channel] ?? job.hashtags ?? "");
  const [dateTime, setDateTime] = useState(nextLocalTime);
  const [timing, setTiming] = useState<"scheduled" | "now">("scheduled");
  const [accounts, setAccounts] = useState<ConnectedPlatformsResponse | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [schedule, setSchedule] = useState<ScheduledPost | null>(null);
  const refreshAccounts = useCallback(async () => {
    try {
      setAccounts(await apiGetConnectedPlatforms());
    } catch {
      setAccounts(null);
    }
  }, []);
  useEffect(() => { void refreshAccounts(); }, [refreshAccounts]);

  async function approve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || schedule) return;
    if (!platforms.length || platforms.some((id) => !accounts?.platforms[id]?.connected)) {
      setError("Choose at least one connected account.");
      return;
    }
    const time = timing === "now" ? new Date() : new Date(dateTime);
    if (timing === "scheduled" && (!Number.isFinite(time.getTime()) || time.getTime() <= Date.now())) {
      setError("Choose a future publish time.");
      return;
    }
    if (!caption.trim()) {
      setError("Enter a caption before approving.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      setSchedule(await apiSchedulePost({
        job_id: job.id,
        image_url: imageUrl,
        caption: caption.trim(),
        hashtags: hashtags.trim(),
        platforms,
        scheduled_at: time.toISOString(),
      }));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not approve the draft.");
    } finally {
      setSubmitting(false);
    }
  }

  if (schedule) {
    const status = schedule.status === "scheduled"
      ? `Scheduled for ${new Date(schedule.scheduled_at).toLocaleString()}.`
      : `Publish status: ${schedule.status}.`;
    return (
      <section className="studio-card draft-review" aria-labelledby="draft-review-title">
        <h2 id="draft-review-title" className="card-title">Approved post</h2>
        <p role="status">{status} {schedule.error_message}</p>
        <p className="card-desc">Destinations: {schedule.platforms.join(", ")}</p>
        {onNavigateSchedule && <button className="btn-outline-sm" type="button" onClick={onNavigateSchedule}>View scheduler</button>}
      </section>
    );
  }

  return (
    <section className="studio-card draft-review" aria-labelledby="draft-review-title">
      <h2 id="draft-review-title" className="card-title">{emailReview ? "Approve email draft" : "Review draft"}</h2>
      {!!job.knowledge_sources?.length && <p className="card-desc">Draft sources · {job.knowledge_sources.join(" · ")}</p>}
      <form onSubmit={approve}>
        <fieldset disabled={submitting}>
          <legend>Image</legend>
          <div className="draft-review-images">
            {job.image_urls.map((url, index) => (
              <button type="button" key={url} aria-pressed={imageUrl === url} onClick={() => setImageUrl(url)}>
                <img src={url} alt={`Generated image ${index + 1}`} />
              </button>
            ))}
          </div>
          <label>
            Caption
            <textarea className="form-input" rows={5} value={caption} onChange={(e) => setCaption(e.target.value)} required />
          </label>
          <label>
            Hashtags
            <input className="form-input" value={hashtags} onChange={(e) => setHashtags(e.target.value)} />
          </label>
          <fieldset className="draft-review-accounts">
            <legend>Publish to</legend>
            {PLATFORMS.map(({ id, name }) => {
              const account = accounts?.platforms[id];
              return (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={platforms.includes(id)}
                    disabled={!account?.connected && !platforms.includes(id)}
                    onChange={(event) => {
                      setPlatforms((current) => event.target.checked ? [...current, id] : current.filter((item) => item !== id));
                    }}
                  />
                  <span>{name} · {account?.connected ? account.account_name || account.account_id || "Connected" : "Not connected"}</span>
                </label>
              );
            })}
            <button type="button" className="btn-outline-sm" onClick={() => setConnectOpen(true)}>Manage connected accounts</button>
          </fieldset>
          <label>
            When to publish
            <select className="form-input" value={timing} onChange={(e) => setTiming(e.target.value === "now" ? "now" : "scheduled")}>
              <option value="scheduled">Choose a date and time</option>
              <option value="now">Immediately after approval</option>
            </select>
          </label>
          {timing === "scheduled" && (
            <label>
              Publish time ({Intl.DateTimeFormat().resolvedOptions().timeZone})
              <input className="form-input" type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} required />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="action-btn primary" type="submit">
            {submitting ? "Saving approval…" : timing === "now" ? "Approve & publish now" : "Approve & schedule"}
          </button>
        </fieldset>
      </form>
      <SocialConnectModal isOpen={connectOpen} onClose={() => { setConnectOpen(false); void refreshAccounts(); }} onUpdate={refreshAccounts} />
    </section>
  );
}

export function PostSchedulePanel({ job, onNavigateSchedule, approvalSelection }: PostSchedulePanelProps) {
  const { user } = useAuth();
  if (job?.status !== "done" || !job.image_urls.length) return null;
  const selection = approvalSelection?.jobId === job.id ? approvalSelection : { jobId: job.id, imageIndex: 0, tone: "engaging" as const };
  const imageIndex = job.image_urls[selection.imageIndex] ? selection.imageIndex : 0;
  return <>
    <DraftMemoryFeedback key={`memory-${job.id}`} job={job} />
    {user && <EmailApprovalButton key={`email-${job.id}-${imageIndex}-${selection.tone}`} jobIds={[job.id]} recipient={user.email} sharedImageIndex={imageIndex} sharedCaptionTone={selection.tone} disabled={!generatedCaption(job, selection.tone)} standalone />}
    <DraftReview key={job.id} job={job} onNavigateSchedule={onNavigateSchedule} />
  </>;
}
