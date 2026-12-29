"use client";

import { useEffect, useRef, useState } from "react";
import { apiSendApprovalEmail, apiEmailReviewStatus, type EmailReviewStatus } from "../lib/api";
import type { CaptionTone } from "../lib/approvalCaption";

const decisionLabels = { pending: "Awaiting review", approved: "Approved", changes_requested: "Changes requested" };

export function EmailApprovalButton({ jobIds, recipient, disabled = false, sharedImageIndex, sharedCaptionTone, standalone = false }: {
  jobIds: string[]; recipient: string; disabled?: boolean; sharedImageIndex?: number; sharedCaptionTone?: CaptionTone; standalone?: boolean;
}) {
  const [addresses, setAddresses] = useState(recipient);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState<EmailReviewStatus[]>([]);
  const lock = useRef(false);
  const jobId = jobIds[0];
  useEffect(() => {
    let active = true;
    setReviews([]);
    if (!jobId) return;
    const refresh = () => apiEmailReviewStatus(jobId).then(items => { if (active) setReviews(items); }).catch(() => {});
    void refresh();
    const timer = setInterval(() => { if (!document.hidden) void refresh(); }, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [jobId]);
  async function send() {
    if (disabled || lock.current || !jobIds.length) return;
    const emails = Array.from(new Map(addresses.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean).map(s => [s.toLowerCase(), s])).values());
    if (emails.length < 1 || emails.length > 3 || emails.some(s => !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(s))) {
      setError("Enter one to three valid email addresses.");
      return;
    }
    lock.current = true; setSending(true); setError(""); setMessage("");
    try {
      const result = await apiSendApprovalEmail(jobIds, sharedImageIndex, sharedCaptionTone, emails);
      const sent = result.recipients || [result.recipient];
      setMessage("Approval email sent to " + sent.join(", ") + ".");
      if (result.failed?.length) setError(result.failed.map(f => f.recipient + ": " + f.message).join(" · "));
      try { setReviews(await apiEmailReviewStatus(jobId)); } catch {}
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send the approval email.");
    } finally {
      lock.current = false; setSending(false);
    }
  }
  return <section className={standalone ? "studio-card" : undefined} aria-label="Email approval" style={standalone ? { marginTop: 12, marginBottom: 12 } : { border: "1px solid #e2d8ce", borderRadius: 14, padding: 16, marginTop: 12, background: "#fcf8f4", color: "#202129" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 9, fontWeight: 650 }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>
      <h3 className="card-title" style={{ margin: 0 }}>Email approval</h3>
    </div>
    <p className="card-desc" style={{ fontSize: 13, margin: "8px 0 12px" }}>Send artwork, captions and hashtags to any reviewer. No Zorvyn account required.</p>
    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Reviewer emails
      <input type="text" inputMode="email" autoCapitalize="none" spellCheck={false}
        value={addresses} onChange={e => { setAddresses(e.target.value); setError(""); setMessage(""); }}
        disabled={sending} placeholder="client@example.com, manager@example.com"
        style={{ display: "block", width: "100%", border: "1px solid #d9d3ce", borderRadius: 9, padding: "11px 12px", background: "#fff", color: "#202129", font: "inherit", fontWeight: 400, marginTop: 6, boxSizing: "border-box" }} />
    </label>
    <p className="card-desc" style={{ fontSize: 12, margin: "4px 0 12px" }}>Up to 3 addresses, separated by commas. Each receives a private review link.</p>
    <button className="action-btn primary full-width" type="button" disabled={disabled || sending || !jobIds.length || !addresses.trim()} onClick={() => void send()}>{sending ? "Sending approval email…" : "Send approval email"}</button>
    {message && <p role="status" style={{ fontSize: 13, marginTop: 10, overflowWrap: "anywhere" }}>{message}</p>}
    {error && <p role="alert" style={{ fontSize: 13, color: "#a83223", marginTop: 10 }}>{error}</p>}
    {reviews.length > 0 && <div style={{ marginTop: 16, borderTop: "1px solid #e2d8ce", paddingTop: 10 }}>
      <strong style={{ fontSize: 13 }}>Reviewer responses</strong>
      {reviews.map((review, i) => <div key={review.recipient + review.created_at + i} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, padding: "7px 0", fontSize: 12 }}>
        <span style={{ overflowWrap: "anywhere" }}>{review.recipient}</span><span style={{ fontWeight: 600, color: review.decision === "approved" ? "#18714b" : review.decision === "changes_requested" ? "#a83223" : undefined }}>{decisionLabels[review.decision]}</span>
      </div>)}
    </div>}
  </section>;
}
