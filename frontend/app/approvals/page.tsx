"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { apiGetConnectedPlatforms, apiListSchedules, apiSchedulePost, getGeneration, type ConnectedPlatformsResponse, type JobResponse, type ScheduledPost } from "../../lib/api";
import { SocialConnectModal } from "../../components/SocialConnectModal";
import { DraftReview } from "../../components/PostSchedulePanel";
import { generatedCaption, type CaptionTone } from "../../lib/approvalCaption";
import styles from "./approval.module.css";

const names: Record<string, string> = { linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function nextTime() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  now.setHours(10, 0, 0, 0);
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function Review() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("drafts") || "";
  const ids = raw.split(",");
  const imageParam = params.get("image");
  const shared = imageParam !== null;
  const imageIndex = shared ? Number(imageParam) : 0;
  const toneParam = params.get("tone");
  const tone = toneParam && ["engaging", "short", "professional", "emotional"].includes(toneParam) ? toneParam as CaptionTone : null;
  const valid = ids.length >= 1 && ids.length <= 3 && ids.every(id => uuid.test(id)) && new Set(ids).size === ids.length
    && (!shared || (ids.length === 1 && /^\d{1,2}$/.test(imageParam!) && Number.isInteger(imageIndex) && imageIndex >= 0 && imageIndex <= 20));
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [accounts, setAccounts] = useState<ConnectedPlatformsResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [dateTime, setDateTime] = useState(nextTime);
  const [approved, setApproved] = useState<Record<string, ScheduledPost>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const lock = useRef(false);
  const refreshAccounts = useCallback(async () => {
    try { setAccounts(await apiGetConnectedPlatforms()); }
    catch { setAccounts(null); }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login?redirect=" + encodeURIComponent(window.location.pathname + window.location.search));
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || !valid) return;
    let cancelled = false;
    setLoaded(false); setError(""); setJobs([]); setApproved({}); setErrors({});
    Promise.all(raw.split(",").map(getGeneration)).then(items => {
      if (cancelled) return;
      if (items.some(j => j.user_id !== user.id || j.status !== "done" || !j.image_urls[imageIndex] || (!shared && (j.channels?.length !== 1 || !names[j.channels[0]])))) throw new Error("These drafts are unavailable for this account.");
      setJobs(items);
      setLoaded(true);
    }).catch(() => {
      if (!cancelled) { setError("These drafts are unavailable. Sign in with the account that generated the campaign."); setLoaded(true); }
    });
    apiListSchedules().then(result => {
      if (!cancelled) setApproved(previous => ({ ...previous, ...Object.fromEntries(result.items.filter(post => post.job_id && raw.split(",").includes(post.job_id) && post.status !== "cancelled").map(post => [post.job_id!, post])) }));
    }).catch(() => { /* the existing scheduler also deduplicates approvals on the server */ });
    void refreshAccounts();
    return () => { cancelled = true; };
  }, [user?.id, raw, valid, shared, imageIndex, refreshAccounts]);

  async function approve(selected: JobResponse[]) {
    if (!user || lock.current || !selected.length || selected.some(j => j.user_id !== user.id || approved[j.id] || !accounts?.platforms[j.channels![0]]?.connected)) return;
    const time = new Date(dateTime);
    if (!Number.isFinite(time.getTime()) || time.getTime() <= Date.now()) { setError("Select a future publication time."); return; }
    setError(""); lock.current = true; setBusy(true);
    try {
      for (const job of selected) {
        const platform = job.channels![0];
        const caption = job.platform_captions?.[platform] || job.caption || "";
        if (!caption.trim()) {
          setErrors(prev => ({ ...prev, [job.id]: "Caption unavailable. Review this draft in Studio." }));
          continue;
        }
        try {
          const post = await apiSchedulePost({ job_id: job.id, image_url: job.image_urls[0], platforms: [platform], caption, hashtags: job.platform_hashtags?.[platform] || job.hashtags || "", scheduled_at: time.toISOString() });
          setApproved(prev => ({ ...prev, [job.id]: post }));
          setErrors(prev => ({ ...prev, [job.id]: "" }));
        } catch (e) {
          setErrors(prev => ({ ...prev, [job.id]: e instanceof Error ? e.message : "Could not schedule this draft." }));
        }
      }
    } finally { lock.current = false; setBusy(false); }
  }

  if (loading || !user) return <main className={styles.page}><p>Loading your secure review…</p></main>;
  const pending = jobs.filter(j => !approved[j.id]);
  const connected = (job: JobResponse) => Boolean(accounts?.platforms[job.channels![0]]?.connected);
  return <main className={styles.page}>
    <div className={styles.shell}>
      <header className={styles.header}><a href="/dashboard" className={styles.brand}><img src="/zorvyn-logo.svg" alt="" width="34" height="34" /> Zorvyn AI</a><a className={styles.link} href="/dashboard?tab=schedule">Open scheduler →</a></header>
      <section className={styles.intro}>
        <span className={styles.kicker}>Campaign approval</span>
        <h1>Your posts are ready.</h1>
        <p>{shared ? "Review the same generated artwork and caption in three platform previews, then select which connected channels to publish to." : "Confirm the generated visual and platform-specific caption."} Nothing is published simply by opening this link.</p>
      </section>
      {!valid && <p role="alert">This review link is invalid. Open your campaign from the original email.</p>}
      {valid && !loaded && <p role="status">Loading drafts…</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {loaded && shared && jobs.length === 1 && (() => {
        const job = jobs[0];
        const channel = job.channels?.[0] || "";
        const caption = tone ? generatedCaption(job, tone) : (job.platform_captions?.[channel] || job.caption || "");
        const hashtags = tone ? job.hashtags || "" : (job.platform_hashtags?.[channel] ?? job.hashtags ?? "");
        const existing = approved[job.id];
        return <>
          <div className={styles.grid}>
            {Object.entries(names).map(([platform, name]) => <article key={platform} className={styles.card}>
              <div className={styles.cardHead}><strong>{name}</strong><span className={styles.status}>Preview</span></div>
              <div className={styles.creative}><img src={job.image_urls[imageIndex]} alt={name + " shared campaign creative"} /></div>
              <div className={styles.content}><p className={styles.caption}>{caption}</p><p className={styles.tags}>{hashtags}</p></div>
            </article>)}
          </div>
          <div style={{ marginTop: 24 }}>
            {existing ? <p className={styles.confirmed}>Already approved · {existing.platforms.map(platform => names[platform] || platform).join(", ")} · {existing.status}. <a href="/dashboard?tab=schedule">Open scheduler</a></p> : <DraftReview key={job.id + "-" + imageIndex + "-" + (tone || "saved")} job={job} initialImageIndex={imageIndex} initialCaption={caption} initialHashtags={hashtags} emailReview onNavigateSchedule={() => router.push("/dashboard?tab=schedule")} />}
          </div>
        </>;
      })()}
      {loaded && !shared && jobs.length > 0 && <>
        <section className={styles.schedule} aria-label="Publishing settings">
          <label>Publication time <span>({Intl.DateTimeFormat().resolvedOptions().timeZone})</span>
            <input type="datetime-local" value={dateTime} onChange={e => setDateTime(e.target.value)} disabled={busy || !pending.length} />
          </label>
          <button type="button" className={styles.secondary} onClick={() => setConnectOpen(true)} disabled={busy}>Connected accounts</button>
          <button type="button" className={styles.primary} disabled={busy || !pending.length || !pending.every(connected)} onClick={() => void approve(pending)}>{busy ? "Saving approval…" : pending.length ? `Approve & schedule ${pending.length} post${pending.length === 1 ? "" : "s"}` : "All drafts approved"}</button>
        </section>
        <div className={styles.grid}>
          {jobs.map(job => {
            const platform = job.channels![0];
            const post = approved[job.id];
            const account = accounts?.platforms[platform];
            return <article key={job.id} className={styles.card}>
              <div className={styles.cardHead}><strong>{names[platform]}</strong><span className={styles.status}>{post ? post.status : "Draft"}</span></div>
              <div className={styles.creative}><img src={job.image_urls[0]} alt={`${names[platform]} generated creative`} /></div>
              <div className={styles.content}>
                <p className={styles.caption}>{job.platform_captions?.[platform] || job.caption}</p>
                <p className={styles.tags}>{job.platform_hashtags?.[platform] || job.hashtags}</p>
                <p className={styles.account}>{account?.connected ? `Connected · ${account.account_name || names[platform]}` : "Account not connected"}</p>
                {post ? <p role="status" className={styles.confirmed}>{post.status === "scheduled" ? `Scheduled for ${new Date(post.scheduled_at).toLocaleString()}` : `Status: ${post.status}`}</p> : <button className={styles.primary} disabled={busy || !connected(job)} onClick={() => void approve([job])}>Approve & schedule</button>}
                {errors[job.id] && <p className={styles.error} role="alert">{errors[job.id]}</p>}
              </div>
            </article>;
          })}
        </div>
        <p className={styles.note}>Approval uses your existing Zorvyn scheduler. To change a draft, return to <a href="/dashboard?tab=history">My Generations</a> before approving.</p>
      </>}
      <SocialConnectModal isOpen={connectOpen} onClose={() => { setConnectOpen(false); void refreshAccounts(); }} onUpdate={refreshAccounts} />
    </div>
  </main>;
}

export default function ApprovalsPage() {
  return <Suspense fallback={<main className={styles.page}>Loading review…</main>}><Review /></Suspense>;
}
