"use client";

import { useRef, useState } from "react";
import { apiSendApprovalEmail } from "../lib/api";

export function EmailApprovalButton({ jobIds, recipient, disabled = false, sharedImageIndex }: {
  jobIds: string[]; recipient: string; disabled?: boolean; sharedImageIndex?: number;
}) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function send() {
    if (disabled || lock.current || !jobIds.length) return;
    lock.current = true; setSending(true); setError(""); setMessage("");
    try {
      const result = await apiSendApprovalEmail(jobIds, sharedImageIndex);
      setMessage(`Approval email sent to ${result.recipient} · ${result.draft_count} platform preview${result.draft_count === 1 ? "" : "s"}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send the approval email.");
    } finally {
      lock.current = false; setSending(false);
    }
  }
  return <div style={{ border: "1px solid #e2d8ce", borderRadius: 14, padding: 16, marginTop: 12, background: "#fcf8f4", color: "#202129" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 9, fontWeight: 650 }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>
      Approval by email
    </div>
    <p style={{ fontSize: 13, color: "#75665c", margin: "8px 0 14px" }}>{sharedImageIndex !== undefined ? "Email the selected image and saved generated caption as LinkedIn, Instagram and Facebook previews." : `Send ${jobIds.length} completed platform draft${jobIds.length === 1 ? "" : "s"} with visuals, captions and review links.`} Recipient: {recipient}.</p>
    <button className="action-btn primary full-width" type="button" disabled={disabled || sending || !jobIds.length} onClick={() => void send()}>{sending ? "Sending approval email…" : "Send for approval"}</button>
    {message && <p role="status" style={{ fontSize: 13, marginTop: 10 }}>{message}</p>}
    {error && <p role="alert" style={{ fontSize: 13, color: "#a83223", marginTop: 10 }}>{error}</p>}
  </div>;
}
