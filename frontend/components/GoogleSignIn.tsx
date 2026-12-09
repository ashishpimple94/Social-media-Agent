"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getGoogleAuthConfig } from "../lib/api";

type GoogleIdentity = {
  initialize(options: {
    client_id: string;
    nonce: string;
    callback: (result: { credential: string }) => void;
  }): void;
  renderButton(container: HTMLElement, options: {
    theme: "outline";
    size: "large";
    text: "continue_with";
  }): void;
};

export function GoogleSignIn({ destination = "/dashboard" }: { destination?: string }) {
  const { signInWithGoogle } = useAuth();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!scriptReady) return;
    const target = buttonRef.current;
    const identity = (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google?.accounts.id;
    if (!target || !identity) return;
    const controller = new AbortController();
    let signingIn = false;

    getGoogleAuthConfig(controller.signal).then(({ client_id, nonce }) => {
      if (controller.signal.aborted) return;
      identity.initialize({
        client_id,
        nonce,
        callback: async ({ credential }) => {
          if (controller.signal.aborted || signingIn) return;
          signingIn = true;
          setBusy(true);
          setError("");
          try {
            const result = await signInWithGoogle(credential);
            let next = "/dashboard";
            try {
              const target = new URL(destination, window.location.origin);
              if (target.origin === window.location.origin) next = target.pathname + target.search + target.hash;
            } catch {
              // Keep the dashboard as the fallback for malformed redirect parameters.
            }
            window.location.assign(result.is_new_user ? `/onboarding?redirect=${encodeURIComponent(next)}` : next);
          } catch (err) {
            if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Google sign-in failed.");
          } finally {
            signingIn = false;
            if (!controller.signal.aborted) setBusy(false);
          }
        },
      });
      target.replaceChildren();
      identity.renderButton(target, { theme: "outline", size: "large", text: "continue_with" });
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Google sign-in is unavailable.");
    });

    return () => {
      controller.abort();
      target.replaceChildren();
    };
  }, [destination, scriptReady, signInWithGoogle]);

  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 8, marginBlock: 12 }}>
      <Script
        src="https://accounts.google.com/gsi/client"
        onReady={() => setScriptReady(true)}
        onError={() => setError("Google sign-in could not load. Reload and try again.")}
      />
      <div ref={buttonRef} />
      {busy && <span role="status">Signing in…</span>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
