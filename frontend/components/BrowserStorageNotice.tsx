"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const NOTICE_KEY = "zorvyn.storageNotice.v1";

export function BrowserStorageNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(window.localStorage.getItem(NOTICE_KEY) !== "dismissed");
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(NOTICE_KEY, "dismissed");
    } catch {
      // The notice can still be dismissed for this visit.
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <aside className="browser-storage-notice" aria-labelledby="browser-storage-heading">
      <div>
        <h2 id="browser-storage-heading">Cookies and browser storage</h2>
        <p>We use browser storage to keep you signed in and remember your settings. Google sign-in uses a temporary cookie for security.</p>
        <Link href="/privacy">Privacy policy</Link>
      </div>
      <button type="button" className="btn p" onClick={dismiss}>Got it</button>
    </aside>
  );
}
