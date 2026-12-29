"use client";

import { useEffect, useState } from "react";
import { apiBrandMemory, apiSaveDraftFeedback, type BrandMemory, type JobResponse } from "../lib/api";
import { Sparkles, RefreshCw, ThumbsUp, Layers } from "./Icons";
import styles from "./BrandKit.module.css";
import { VISUAL_STYLES } from "../lib/platformPresets";

const styleIds = new Set(VISUAL_STYLES.map(style => style.id));

export function DraftMemoryFeedback({ job }: { job: JobResponse }) {
  const [feedback, setFeedback] = useState(job.agent_feedback);
  const [style, setStyle] = useState(job.agent_feedback?.style ||
    (styleIds.has(job.request.creative_style || "") ? job.request.creative_style! : ""));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function rate(rating: "like" | "dislike" | null) {
    setBusy(true);
    setMessage("");
    try {
      const updated = await apiSaveDraftFeedback(job.id, rating, rating ? style || null : null);
      setFeedback(updated.agent_feedback);
      setMessage(rating ? "Feedback saved. Future adaptive drafts can learn from it." : "Feedback removed from memory.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save feedback.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="studio-card" aria-label="AI memory feedback">
      <div className="card-header-row">
        <div>
          <h3 className="card-title">Teach Zorvyn your style</h3>
          <p className="card-desc">Rate this draft to help AI Memory choose better creative styles for this brand.</p>
        </div>
        <span className="badge-pill-outline">AI Memory</span>
      </div>
      {job.learned_style && <p className="card-desc">Memory preference applied: {job.learned_style}</p>}
      <label className="input-label-sm" htmlFor={`memory-style-${job.id}`}>Style to learn from</label>
      <select id={`memory-style-${job.id}`} className="form-input" value={style} onChange={event => setStyle(event.target.value)} disabled={busy}>
        <option value="">Rate draft only (no style preference)</option>
        {VISUAL_STYLES.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button type="button" className={feedback?.rating === "like" ? "action-btn primary" : "btn-outline-sm"}
          disabled={busy} aria-pressed={feedback?.rating === "like"} onClick={() => void rate("like")}>Like this draft</button>
        <button type="button" className={feedback?.rating === "dislike" ? "action-btn primary" : "btn-outline-sm"}
          disabled={busy} aria-pressed={feedback?.rating === "dislike"} onClick={() => void rate("dislike")}>Not for my brand</button>
        {feedback?.rating && <button type="button" className="btn-outline-sm" disabled={busy} onClick={() => void rate(null)}>Forget</button>}
      </div>
      {message && <p role="status" className="card-desc">{message}</p>}
    </section>
  );
}

export function BrandMemoryPanel({ brandName }: { brandName: string }) {
  const [memory, setMemory] = useState<BrandMemory | null>(null);
  const [error, setError] = useState("");
  const [forgetting, setForgetting] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setMemory(null);
    setError("");
    apiBrandMemory(brandName).then(value => { if (active) setMemory(value); })
      .catch(problem => { if (active) setError(problem.message || "Could not load memory."); });
    return () => { active = false; };
  }, [brandName, revision]);
  async function forget(id: string) {
    setForgetting(id);
    setError("");
    try {
      await apiSaveDraftFeedback(id, null, null);
      setRevision(value => value + 1);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not remove feedback.");
    } finally {
      setForgetting(null);
    }
  }
  return (
    <section className={`studio-card ${styles.memoryCard}`} aria-label="Brand AI memory">
      <div className="card-header-row">
        <div className={styles.sectionHeader}><span className={styles.sectionIcon}><Sparkles size={20} aria-hidden="true" /></span><div><h3 className="card-title">AI Memory & Learning</h3><p className="card-desc">{brandName} · Preferences learned from your feedback.</p></div></div>
        <button type="button" className="btn-outline-sm" onClick={() => setRevision(value => value + 1)}><RefreshCw size={15} aria-hidden="true" /> Refresh</button>
      </div>
      {error && <p role="alert" className="card-desc">{error}</p>}
      {!memory && !error && <p role="status" className="card-desc">Loading memory…</p>}
      {memory && <>
        <div className={styles.memoryStats}>
          <div><span><ThumbsUp size={16} aria-hidden="true" /> Recent ratings</span><strong>{memory.feedback_count}</strong></div>
          <div><span><Layers size={16} aria-hidden="true" /> Learned visual style</span><strong>{memory.preferred_style || "No preference yet"}</strong></div>
        </div>
        {memory.scores.length === 0 ? <p className="card-desc">Choose a visual style and rate a generated draft in Image Studio to start learning.</p> :
          <div className={styles.memoryList}>
            {memory.scores.map(score => (
              <div key={score.style} className={styles.memoryRow}>
                <strong>{score.style}</strong><span className="card-desc">{score.likes} liked · {score.dislikes} rejected</span>
              </div>
            ))}
          </div>}
        {memory.feedback.length > 0 && <details style={{ marginTop: 16 }}>
          <summary>Manage saved feedback</summary>
          <div style={{ maxHeight: 250, overflowY: "auto", display: "grid", gap: 8, marginTop: 8 }}>
            {memory.feedback.map(item => <div key={item.job_id} style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
              <span className="card-desc">{item.style || "Draft rating"} · {item.rating === "like" ? "Liked" : "Rejected"}</span>
              <button type="button" className="btn-outline-sm" disabled={forgetting !== null} onClick={() => void forget(item.job_id)}>Forget</button>
            </div>)}
          </div>
        </details>}
        <p className="card-desc" style={{ marginTop: 12 }}>Select AI Memory in Image Studio to use learned preferences. Explicit style choices override memory.</p>
      </>}
    </section>
  );
}
