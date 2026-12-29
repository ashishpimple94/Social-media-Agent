"use client";

import { useEffect, useRef, useState } from "react";
import { createGeneration, getGeneration, type JobResponse } from "../lib/api";
import { brandKitFromProfile } from "../lib/brandKitStorage";
import { useAuth } from "../context/AuthContext";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import { EmailApprovalButton } from "./EmailApprovalButton";

const channels = [
  { id: "linkedin", label: "LinkedIn", tone: "Thoughtful, professional", width: 1024, height: 576, format: "landscape" },
  { id: "instagram", label: "Instagram", tone: "Punchy, visual-first", width: 832, height: 1024, format: "portrait" },
  { id: "facebook", label: "Facebook", tone: "Friendly, conversational", width: 1024, height: 1024, format: "square" },
] as const;
type Channel = typeof channels[number]["id"];
type Result = { job?: JobResponse; error?: string };
const languages = ["English", "Hindi", "Marathi", "Tamil", "Telugu", "Kannada", "Malayalam", "Gujarati", "Bengali", "Punjabi", "Urdu", "Odia", "Assamese", "Sanskrit", "Nepali", "Spanish", "French", "German", "Italian", "Portuguese", "Dutch", "Polish", "Romanian", "Greek", "Turkish", "Russian", "Ukrainian", "Arabic", "Hebrew", "Persian", "Chinese", "Japanese", "Korean", "Thai", "Vietnamese", "Indonesian", "Malay", "Filipino", "Swahili", "Afrikaans", "Czech", "Slovak", "Hungarian", "Swedish", "Norwegian", "Danish", "Finnish", "Bulgarian", "Croatian", "Serbian", "Sinhala", "Burmese"];

export function QuickCampaign({ busy, onReview, onJobsChanged }: {
  busy: boolean; onReview: (job: JobResponse) => void; onJobsChanged: () => void;
}) {
  const { user } = useAuth();
  const brand = brandKitFromProfile(user?.brand_profile);
  const [brief, setBrief] = useState("");
  const [language, setLanguage] = useState("English");
  const [selected, setSelected] = useState<Channel[]>(["linkedin", "instagram", "facebook"]);
  const [results, setResults] = useState<Partial<Record<Channel, Result>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [pollWarning, setPollWarning] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const creditBalance = user?.tokens_remaining ?? Math.max(0, (user?.tokens_total ?? 0) - (user?.tokens_used ?? 0));
  const total = selected.length * 10;
  const source = Object.entries(results).filter(([, r]) => r.job && ["queued", "running"].includes(r.job.status))
    .map(([id, r]) => [id, r.job!.id] as [Channel, string]);
  const pendingKey = JSON.stringify(source);
  const pending = source.length > 0;
  const active = busy || submitting || pending;
  const readyIds = channels.flatMap(c => { const job = results[c.id]?.job; return job?.status === "done" && job.image_urls.length && (job.platform_captions?.[c.id] || job.caption)?.trim() ? [job.id] : []; });

  useEffect(() => {
    const jobs = JSON.parse(pendingKey) as [Channel, string][];
    if (!jobs.length) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      let failed = false;
      let completed = false;
      for (const [channel, id] of jobs) {
        try {
          const job = await getGeneration(id);
          if (stopped) return;
          setResults(prev => prev[channel]?.job?.id === id ? { ...prev, [channel]: { job } } : prev);
          if (job.status === "done" || job.status === "failed") completed = true;
        } catch { failed = true; }
      }
      if (stopped) return;
      setPollWarning(failed ? "Status check interrupted. Retrying; your submitted drafts remain in My Generations." : "");
      if (completed) onJobsChanged();
      timer = setTimeout(poll, 3000);
    }
    timer = setTimeout(poll, 1500);
    return () => { stopped = true; clearTimeout(timer); };
  }, [pendingKey, onJobsChanged]);

  async function generate() {
    if (lock.current || active || brief.trim().length < 3 || !selected.length || total > creditBalance) return;
    if (!brand.brandName) { setError("Save a Brand Kit first, or use the standard Image Studio below."); return; }
    lock.current = true; setSubmitting(true); setError(""); setResults({}); setPollWarning("");
    try {
      for (const channel of channels.filter(c => selected.includes(c.id))) {
        try {
          const job = await createGeneration({
            prompt: brief.trim(),
            width: channel.width, height: channel.height, steps: 20, guidance_scale: 7.5,
            num_images: 1, enhance_prompt: true, channels: [channel.id], social_format: channel.format,
            language: language === "English" ? "en" : language,
            brand_name: brand.brandName, creative_style: "AI Memory", product_service: (brand.products || []).join("; ").slice(0, 800) || undefined,
            industry: brand.industry, target_audience: brand.targetAudience,
            tone_of_voice: brand.brandTone + "; " + channel.tone,
            brand_colors: [brand.primaryColor, brand.secondaryColor, brand.accentColor],
          });
          setResults(prev => ({ ...prev, [channel.id]: { job } }));
        } catch (problem) {
          setResults(prev => ({ ...prev, [channel.id]: { error: problem instanceof Error ? problem.message : "Unable to submit draft." } }));
        }
      }
    } finally { lock.current = false; setSubmitting(false); onJobsChanged(); }
  }

  return <section className="studio-card quick-campaign-card" aria-label="Quick campaign composer">
    <h3 className="card-title">From inspiration to impact.</h3>
    <p className="card-desc">Generate separate drafts in each platform's feed format. Review before scheduling.</p>
    <p className="quick-campaign-brand">Brand: <strong>{brand.brandName || "No brand selected"}</strong> {!brand.brandName && <a href="/dashboard?tab=brandkit">Set up your brand</a>}</p>
    <label htmlFor="quick-campaign-brief" className="input-label-sm">Campaign brief</label>
    <textarea id="quick-campaign-brief" className="form-input" rows={3} maxLength={1800} value={brief} onChange={e => setBrief(e.target.value)} placeholder="/festival Diwali offer, 20% off all week" disabled={active} />
    <div className="quick-campaign-commands">
      {["/festival", "/metaad", "/catalog", "/3dbillboard", "/lifestyle"].map(command => <button key={command} type="button" className="sub-chip-btn" disabled={active} onClick={() => setBrief(p => command + " " + p.replace(/^\/\S+\s*/, ""))}>{command}</button>)}
    </div>
    <label htmlFor="quick-campaign-language" className="input-label-sm">Caption language</label>
    <select id="quick-campaign-language" className="form-input" value={language} onChange={e => setLanguage(e.target.value)} disabled={active}>{languages.map(l => <option key={l}>{l}</option>)}</select>
    <p className="card-desc">Language quality depends on the configured AI model. Review the resulting text.</p>
    <div className="quick-campaign-platforms">
      {channels.map(c => <label key={c.id} className="quick-campaign-platform" data-selected={selected.includes(c.id)}>
        <input type="checkbox" checked={selected.includes(c.id)} disabled={active} onChange={e => setSelected(prev => e.target.checked ? [...prev, c.id] : prev.filter(id => id !== c.id))} />
        <span className="quick-campaign-platform-icon">{c.id === "linkedin" ? <LinkedInIcon size={20} /> : c.id === "instagram" ? <InstagramIcon size={20} /> : <FacebookIcon size={20} />}</span><span><strong>{c.label}</strong><small>{c.tone} · {c.width} × {c.height}</small></span>
      </label>)}
    </div>
    <button type="button" className="action-btn primary full-width" disabled={active || !selected.length || brief.trim().length < 3 || creditBalance < total} onClick={() => void generate()}>{submitting ? "Submitting drafts…" : pending ? "Generating drafts…" : `Generate ${selected.length} draft${selected.length === 1 ? "" : "s"} · ${total} credits`}</button>
    {creditBalance < total && <p className="card-desc" role="status">You have {creditBalance} credits. Select fewer channels or <a href="/credits">top up</a>.</p>}
    {error && <p role="alert">{error}</p>}
    {pollWarning && <p role="status">{pollWarning}</p>}
    {!submitting && !pending && readyIds.length > 0 && user && <EmailApprovalButton key={readyIds.join(",")} jobIds={readyIds} recipient={user.email} disabled={busy} />}
    <div className="quick-campaign-results">
      {channels.map(c => {
        const result = results[c.id];
        if (!result) return null;
        const job = result.job;
        return <article key={c.id} className="studio-card">
          <h4>{c.label}</h4>
          {result.error ? <p role="alert">{result.error}</p> : <p role="status">{job?.status === "done" ? "Ready for review" : job?.status === "failed" ? "Generation failed" : "Working on your draft…"}</p>}
          {job?.error && <p className="card-desc">{job.error}</p>}
          {job?.status === "done" && <>
            {job.image_urls[0] && <img src={job.image_urls[0]} alt={c.label + " draft"} style={{ width: "100%", maxHeight: 240, objectFit: "contain", borderRadius: 10 }} />}
            <p>{job.platform_captions?.[c.id] || job.caption}</p>
            <p className="card-desc">{job.platform_hashtags?.[c.id] || job.hashtags}</p>
            <button type="button" className="btn-outline-sm" onClick={() => onReview(job)}>Review and schedule →</button>
          </>}
        </article>;
      })}
    </div>
  </section>;
}
