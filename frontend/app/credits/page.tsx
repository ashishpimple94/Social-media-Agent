"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { billingRequest } from "../../lib/api";
import styles from "./credits.module.css";
import { PricingSection, FadeUp, imageCount, money, type Pack } from "./PricingSection";

type Entry = { id: string; credits: number; rupees: number | null; kind: string; status: string; created_at: string };
type Summary = { balance: number; enabled: boolean; packs: Record<string, Pack>; entries: Entry[] };
type Gateway = (options: { mode: "sandbox" }) => {
  checkout: (options: { paymentSessionId: string; redirectTarget: "_modal" }) => Promise<unknown>;
};
const labels: Record<string, string> = {
  generation: "Image generation", grant: "Admin grant", refund: "Generation refund", sandbox: "Sandbox purchase",
};

export default function CreditsPage() {
  const { user, loading, refreshUser } = useAuth();
  const [summary, setSummary] = useState<Summary>();
  const [pack, setPack] = useState("starter");
  const [phone, setPhone] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setSummary(undefined);
    if (user?.id) billingRequest<Summary>().then(data => {
      if (active) setSummary(data);
    }).catch(error => { if (active) setNotice(error.message); });
    return () => { active = false; };
  }, [user?.id]);

  async function transact(existingId?: string) {
    if (busy) return;
    setBusy(true);
    setNotice("Checking payment…");
    try {
      let id = existingId;
      if (!id) {
        const gateway = (window as Window & { Cashfree?: Gateway }).Cashfree;
        if (!gateway) throw new Error("Checkout unavailable. Refresh and try again.");
        setNotice("Opening sandbox checkout…");
        if (!selectedPack) throw new Error("Choose an available credit pack.");
        const order = await billingRequest<{ id: string; session_id: string }>("/orders", { pack: selectedPackName, phone });
        id = order.id;
        await gateway({ mode: "sandbox" }).checkout({ paymentSessionId: order.session_id, redirectTarget: "_modal" });
      }
      const result = await billingRequest<{ status: string }>("/orders/" + id + "/verify", {});
      setNotice(result.status === "posted" ? "Payment verified. Your credits are available."
        : result.status === "expired" ? "This order expired." : "Payment unconfirmed. Check again in your history before placing another order.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Check your order in history before trying again.");
    } finally {
      try {
        setSummary(await billingRequest<Summary>());
        await refreshUser();
      } catch {
        setNotice("Could not refresh your balance. Reload this page before trying again.");
      }
      setBusy(false);
    }
  }

  const selectedPackName = summary?.packs[pack] ? pack : Object.keys(summary?.packs ?? {})[0] ?? "";
  const selectedPack = summary?.packs[selectedPackName];

  return <main className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.header}>
        <Link className={styles.back} href="/dashboard"><span aria-hidden="true">←</span> Dashboard</Link>
        <span className={styles.brand}><img src="/zorvyn-logo.svg" width="24" height="24" alt="" /> Zorvyn AI</span>
      </header>
      <FadeUp className={styles.heading}>
        <h1>Image credits</h1>
        <p>Manage your balance and choose how much you want to create.</p>
      </FadeUp>
      {!loading && !user && <Link className={styles.primary} href="/login?redirect=%2Fcredits">Sign in to manage credits</Link>}
      {loading || (user && !summary && !notice) ? <div className={styles.loading} role="status">Loading your credits…</div> : null}
      {summary && user && <>
        <section className={styles.balance} aria-label="Available image credits">
          <div className={styles.balanceMain}>
            <span className={styles.balanceLabel}>Available credits</span>
            <strong className={styles.balanceNumber}>{summary.balance.toLocaleString("en-IN")}</strong>
            <span className={styles.balanceNote}>{imageCount(summary.balance).toLocaleString("en-IN")} images remaining · 10 credits per image</span>
          </div>
          
          <div className={styles.balanceAction}><Link href="/dashboard?tab=create" className={styles.lightButton}>Create a visual <span aria-hidden="true">↗</span></Link></div>
        </section>
        <form onSubmit={event => { event.preventDefault(); if (summary.enabled && ready && selectedPack) void transact(); }}>
            <PricingSection packs={summary.packs} selected={selectedPackName} onSelect={setPack} busy={busy} />
            <div className={styles.checkoutMode}><span className={styles.sandbox}><span /> Cashfree sandbox · Test payments only</span></div>
            {selectedPack && <div className={styles.checkout}>
              <div className={styles.checkoutCopy}><span className={styles.checkoutLabel}>Your selection</span><strong>{selectedPackName} · {money(selectedPack.rupees)}</strong><p>{selectedPack.credits.toLocaleString("en-IN")} credits for {imageCount(selectedPack.credits).toLocaleString("en-IN")} images. Test payments only — no real money is charged.</p></div>
              {summary.enabled ? <>
                <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" onReady={() => setReady(true)} onError={() => setNotice("Cashfree could not load. Refresh this page to retry.")} />
                <div className={styles.actions}>
                  <label>Indian mobile number<input type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10 digits" value={phone} onChange={event => setPhone(event.target.value)} /></label>
                  <button className={styles.primary} disabled={busy || !ready}>{busy ? "Please wait…" : `Test checkout · ${money(selectedPack.rupees)}`}</button>
                </div>
              </> : <div className={styles.actions}><p>Sandbox checkout isn’t configured.</p><a className={styles.primary} href="mailto:hello@metrova.com?subject=Credit%20request">Request credits <span aria-hidden="true">↗</span></a></div>}
            </div>}
          </form>
      </>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {summary && user && <section className={styles.activity} aria-labelledby="activity-heading">
        <div className={styles.sectionHead}><div><h2 id="activity-heading">Recent activity</h2><p>Track your credit usage, top-ups and refunds.</p></div><span className={styles.activityCount}>{summary.entries.length} entries</span></div>
        <div className={styles.ledger}>
          {!summary.entries.length && <div className={styles.empty}>No activity yet. New purchases, grants and image usage will appear here.</div>}
          {summary.entries.map((entry, index) => <div className={styles.row} key={entry.id} style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
            <span className={`${styles.entryIcon} ${entry.credits < 0 ? styles.debit : styles.credit}`} aria-hidden="true">{entry.kind === "generation" ? "✳" : entry.credits < 0 ? "↗" : "+"}</span>
            <div className={styles.entryDetails}><strong>{labels[entry.kind] || entry.kind}{entry.rupees != null ? ` · ${money(entry.rupees)}` : ""}</strong><small>{new Date(entry.created_at).toLocaleString("en-IN")}</small>{entry.rupees != null && <small>Order {entry.id}</small>}</div>
            {entry.status === "posted" ? <b className={entry.credits > 0 ? styles.positive : styles.negative}>{entry.credits > 0 ? "+" : ""}{entry.credits.toLocaleString("en-IN")}</b> : entry.status === "pending" && summary.enabled ? <button className={styles.secondary} disabled={busy} onClick={() => transact(entry.id)}>Check payment</button> : <span className={styles.status}>{entry.status}</span>}
          </div>)}
        </div>
      </section>}
    </div>
  </main>;
}
