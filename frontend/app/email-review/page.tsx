"use client";

import { useEffect, useRef, useState } from "react";
import { apiGuestEmailReview, type GuestEmailReview } from "../../lib/api";

const platformNames: Record<string, string> = { linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" };
const decisions = { pending: "Awaiting your review", approved: "Approved", changes_requested: "Changes requested" };

function safeImage(url: string): string | undefined {
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.origin === window.location.origin && /^\/images\/[a-f0-9]{32}\.(png|jpe?g|webp)$/i.test(parsed.pathname)) return parsed.pathname;
  } catch {}
  return undefined;
}
export default function EmailReviewPage() {
  const [review, setReview] = useState<GuestEmailReview | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const token = useRef("");
  const locked = useRef(false);
  useEffect(() => {
    token.current = window.location.hash.slice(1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(token.current)) { setError("Invalid or expired review link."); return; }
    let active = true;
    apiGuestEmailReview(token.current).then(r => { if (active) setReview(r); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);
  async function decide(decision: "approved" | "changes_requested") {
    if (locked.current || review?.decision !== "pending") return;
    locked.current = true; setBusy(true); setError("");
    try {
      const result = await apiGuestEmailReview(token.current, decision);
      setReview(old => old ? { ...old, decision: result.decision } : old);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not record your response."); }
    finally { locked.current = false; setBusy(false); }
  }
  return <main style={{ minHeight: "100vh", background: "#f5f1ed", color: "#202129", padding: "28px 16px 56px" }}>
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: 18 }}>
        <img src="/zorvyn-logo.svg" alt="" width={36} height={36} /> Zorvyn AI
      </div>
      <h1 style={{ fontSize: "clamp(28px, 5vw, 42px)", margin: "30px 0 8px", letterSpacing: "-.04em" }}>Campaign review</h1>
      <p style={{ color: "#695d55", lineHeight: 1.6 }}>Review the creative, caption and hashtags. Your response will be visible to the creator. Nothing is published automatically.</p>
      {error && <p role="alert" style={{ color: "#a83223", margin: "20px 0" }}>{error}</p>}
      {!review && !error && <p role="status">Loading campaign…</p>}
      {review && <>
        <p role="status" style={{ fontWeight: 600, margin: "22px 0 14px" }}>{decisions[review.decision]}</p>
        {review.drafts.map((draft, i) => <article key={draft.platform + i} style={{ background: "white", border: "1px solid #e7ddd4", borderRadius: 16, overflow: "hidden", marginBottom: 16, padding: 18 }}>
          <h2 style={{ fontSize: 17, margin: "0 0 14px" }}>{platformNames[draft.platform] || draft.platform}</h2>
          {safeImage(draft.image_url) && <img src={safeImage(draft.image_url)} alt={platformNames[draft.platform] + " campaign artwork"} style={{ display: "block", width: "100%", borderRadius: 10 }} />}
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.65, margin: "16px 0 10px" }}>{draft.caption}</p>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#a14d23", lineHeight: 1.6 }}>{draft.hashtags}</p>
        </article>)}
        {review.decision === "pending" ? <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
          <button type="button" disabled={busy} onClick={() => void decide("approved")} style={{ background: "#202129", color: "white", padding: "13px 22px", border: 0, borderRadius: 26, fontWeight: 600, cursor: "pointer" }}>Approve posts</button>
          <button type="button" disabled={busy} onClick={() => void decide("changes_requested")} style={{ background: "#fff", color: "#202129", padding: "13px 22px", border: "1px solid #ded4cb", borderRadius: 26, fontWeight: 600, cursor: "pointer" }}>Request changes</button>
        </div> : <p style={{ fontWeight: 600, marginTop: 22 }}>Thank you. Your response has been recorded.</p>}
      </>}
    </div>
  </main>;
}
