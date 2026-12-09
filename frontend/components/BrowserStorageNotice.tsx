"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const NOTICE_KEY = "zorvyn.storageNotice.v2";
const NOTICE_DURATION_MS = 90 * 24 * 60 * 60 * 1000;

export function BrowserStorageNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const expiresAt = Number(window.localStorage.getItem(NOTICE_KEY));
      setVisible(!(expiresAt > Date.now()));
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(NOTICE_KEY, String(Date.now() + NOTICE_DURATION_MS));
    } catch {
      // The notice can still be dismissed for this visit.
    }
    setVisible(false);
  }

  return (
    <>
      <button type="button" className="footer-back-to-top" aria-expanded={visible} aria-controls={visible ? "browser-storage-notice" : undefined} onClick={() => setVisible(!visible)}>
        Cookie settings
      </button>
      {visible && (
        <aside id="browser-storage-notice" className="browser-storage-notice" aria-labelledby="browser-storage-heading">
          <div>
            <h2 id="browser-storage-heading">Your privacy on Zorvyn AI</h2>
            <p>Zorvyn AI uses cookies and browser storage to keep you signed in, protect Google sign-in, and remember your workspace settings. You can review what we store here or reopen Cookie settings from the footer.</p>
            <p>We remember that you dismissed this notice on this browser for 90 days. <Link href="/privacy">Read our Privacy Policy</Link>.</p>
            <details>
              <summary>Manage cookie settings</summary>
              <p><strong>Essential storage</strong> supports sign-in and workspace settings. There are no optional analytics or advertising categories to enable on this page.</p>
            </details>
          </div>
          <button type="button" className="btn p" onClick={dismiss}>Got it</button>
        </aside>
      )}
    </>
  );
}
