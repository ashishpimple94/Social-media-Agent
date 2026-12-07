"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import { PublishingGuide } from "./PublishingGuide";
import { Calendar, ShieldCheck } from "./Icons";
import { apiGetConnectedPlatforms, apiListSchedules, apiSchedulePost } from "../lib/api";
import type { ConnectedPlatformsResponse, ScheduledPost } from "../lib/api";
import { SocialConnectModal } from "./SocialConnectModal";

interface DashboardSocialManagerProps {
  onNavigateSchedule: () => void;
  onNavigateCreate: () => void;
}

const CHANNELS = [
  { id: "linkedin", name: "LinkedIn", Icon: LinkedInIcon },
  { id: "instagram", name: "Instagram", Icon: InstagramIcon },
  { id: "facebook", name: "Facebook", Icon: FacebookIcon },
] as const;
const TEXT_CHANNELS = CHANNELS.filter(({ id }) => id !== "instagram");

export function DashboardSocialManager({ onNavigateSchedule, onNavigateCreate }: DashboardSocialManagerProps) {
  const [accounts, setAccounts] = useState<ConnectedPlatformsResponse | null>(null);
  const [upcoming, setUpcoming] = useState<ScheduledPost[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectOpen, setConnectOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [timing, setTiming] = useState<"next" | "now">("next");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  const refresh = useCallback(async () => {
    const [nextAccounts, nextPosts] = await Promise.allSettled([apiGetConnectedPlatforms(), apiListSchedules("scheduled")]);
    setAccounts(nextAccounts.status === "fulfilled" ? nextAccounts.value : null);
    setUpcoming(nextPosts.status === "fulfilled" ? nextPosts.value.items.slice(0, 4) : null);
    setLoading(false);
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !caption.trim()) return;
    if (!platforms.length || platforms.some((id) => !accounts?.platforms[id]?.connected)) {
      setFeedback({ error: true, message: "Choose at least one connected account." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const post = await apiSchedulePost({
        caption: caption.trim(),
        hashtags: hashtags.trim(),
        platforms,
        scheduled_at: new Date().toISOString(),
        auto_slot: timing === "next",
      });
      const message = post.status === "scheduled"
        ? `Scheduled for ${new Date(post.scheduled_at).toLocaleString()}.`
        : post.status === "published"
        ? `Published to ${Object.keys(post.platform_post_ids ?? {}).join(", ") || "the selected accounts"}.`
        : post.status === "publishing" ? "Publishing is in progress. Check the scheduler for the result." : `Post status: ${post.status}.`;
      setFeedback({ error: post.status === "failed" || !!post.error_message, message: [message, post.error_message].filter(Boolean).join(" ") });
      if (post.status !== "failed") setCaption("");
      void refresh();
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : "Could not save the post." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="overview-publishing" aria-labelledby="publishing-title">
      <header className="overview-section-heading">
        <h2 className="section-title" id="publishing-title">Publishing</h2>
        <button className="action-btn" type="button" onClick={() => setConnectOpen(true)}><ShieldCheck size={16} /> Manage accounts</button>
      </header>
      <ul className="overview-channels">
        {CHANNELS.map(({ id, name, Icon }) => {
          const account = accounts?.platforms[id];
          return (
            <li className="studio-card overview-channel" key={id}>
              <Icon size={21} />
              <div><strong>{name}</strong><small>{loading ? "Checking connection…" : !accounts ? "Status unavailable" : account?.connected ? account.account_name || account.account_id || "Connected" : "Not connected"}</small></div>
              {account?.connected && <span className="overview-draft-status" data-status="done">Connected</span>}
            </li>
          );
        })}
      </ul>
      <div className="overview-columns">
        <section className="studio-card overview-panel" aria-labelledby="next-posts-title">
          <header className="overview-section-heading">
            <h3 id="next-posts-title" className="card-title"><Calendar size={17} /> Upcoming posts</h3>
            <button type="button" className="btn-outline-sm" onClick={onNavigateSchedule}>Open scheduler</button>
          </header>
          {upcoming?.length ? (
            <ul className="overview-upcoming">
              {upcoming.map((post) => (
                <li key={post.id}>
                  <strong>{post.caption}</strong>
                  <small>{new Date(post.scheduled_at).toLocaleString()} · {post.platforms.join(", ")}</small>
                </li>
              ))}
            </ul>
          ) : (
            <div className="overview-empty">
              <p>{loading ? "Loading scheduled posts…" : upcoming ? "No upcoming posts." : "Could not load the publishing schedule."}</p>
              {!loading && (upcoming
                ? <button type="button" className="btn-outline-sm" onClick={onNavigateCreate}>Create a post</button>
                : <button type="button" className="btn-outline-sm" onClick={() => void refresh()}>Try again</button>)}
            </div>
          )}
        </section>
        <section className="studio-card overview-panel" aria-labelledby="text-post-title">
          <h3 id="text-post-title" className="card-title">Quick text post</h3>
          <form className="overview-composer" onSubmit={submit}>
            <label>Caption<textarea className="form-input" rows={3} value={caption} onChange={(event) => setCaption(event.target.value)} required /></label>
            <label>Hashtags<input className="form-input" value={hashtags} onChange={(event) => setHashtags(event.target.value)} /></label>
            <fieldset>
              <legend>Destinations</legend>
              {TEXT_CHANNELS.map(({ id, name }) => (
                <label key={id}>
                  <input type="checkbox" checked={platforms.includes(id)} disabled={!accounts?.platforms[id]?.connected && !platforms.includes(id)} onChange={(event) => {
                    setPlatforms((current) => event.target.checked ? [...current, id] : current.filter((platform) => platform !== id));
                  }} />
                  {name}
                </label>
              ))}
            </fieldset>
            <button type="button" className="overview-text-action" onClick={onNavigateCreate}>Create a visual for Instagram</button>
            <label>Publish time
              <select className="form-input" value={timing} onChange={(event) => setTiming(event.target.value === "now" ? "now" : "next")}>
                <option value="next">Next suggested time</option>
                <option value="now">Publish immediately</option>
              </select>
            </label>
            {feedback && <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
            <button className="action-btn primary" type="submit" disabled={submitting || !platforms.length || !caption.trim()}>
              {submitting ? "Saving…" : timing === "now" ? "Publish now" : "Schedule text post"}
            </button>
          </form>
        </section>
      </div>
      <PublishingGuide onConnect={() => setConnectOpen(true)} onNavigateSchedule={onNavigateSchedule} />
      <SocialConnectModal isOpen={connectOpen} onClose={() => { setConnectOpen(false); void refresh(); }} onUpdate={refresh} />
    </section>
  );
}
