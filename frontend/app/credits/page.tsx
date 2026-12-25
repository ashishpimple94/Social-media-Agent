"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { billingRequest } from "../../lib/api";
import styles from "./credits.module.css";

type Pack = { credits: number; rupees: number };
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
        const order = await billingRequest<{ id: string; session_id: string }>("/orders", { pack, phone });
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

  const imageCount = (credits: number) => Math.max(0, Math.floor(credits / 10));
  const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
  const selectedPack = summary?.packs[pack];
  const baseRate = summary?.packs.starter ? summary.packs.starter.rupees / imageCount(summary.packs.starter.credits) : 0;

  return <main className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.header}>
        <Link className={styles.back} href="/dashboard"><span aria-hidden="true">←</span> Dashboard</Link>
        <span className={styles.brand}><img src="/zorvyn-logo.svg" width="24" height="24" alt="" /> Zorvyn AI</span>
      </header>
      <div className={styles.heading}>
        <h1>Image credits<span>.</span></h1>
        <p>Manage your balance and choose how much you want to create.</p>
      </div>
      {!loading && !user && <Link className={styles.primary} href="/login">Sign in to manage credits</Link>}
      {loading || (user && !summary && !notice) ? <div className={styles.loading} role="status">Loading your credits…</div> : null}
      {summary && user && <>
        <section className={styles.balance} aria-label="Available image credits">
          <div className={styles.balanceMain}>
            <span className={styles.balanceLabel}>Available credits</span>
            <strong className={styles.balanceNumber}>{summary.balance.toLocaleString("en-IN")}</strong>
            <span className={styles.balanceNote}>{imageCount(summary.balance).toLocaleString("en-IN")} images remaining · 10 credits per image</span>
          </div>
          <div className={styles.orbit} aria-hidden="true"><span>✳</span><i/><i/><i/></div>
          <div className={styles.balanceAction}><Link href="/dashboard" className={styles.lightButton}>Create a visual <span aria-hidden="true">↗</span></Link></div>
        </section>
        <section className={styles.purchase} aria-labelledby="pack-heading">
          <div className={styles.sectionHead}><div><h2 id="pack-heading">Choose a credit pack</h2><p>One-time credit top-ups for your next campaign.</p></div><span className={styles.sandbox}><span/> Sandbox · test only</span></div>
          <form onSubmit={event => { event.preventDefault(); void transact(); }}>
            <fieldset className={styles.packs} aria-labelledby="pack-heading">
              {Object.entries(summary.packs).map(([name, item], index) => {
                const images = imageCount(item.credits);
                const rate = images ? item.rupees / images : 0;
                const savings = baseRate && rate ? Math.round((1 - rate / baseRate) * 100) : 0;
                return <label key={name} className={`${styles.pack} ${pack === name ? styles.selected : ""}`} style={{ animationDelay: `${index * 90}ms` }}>
                  <input className={styles.radio} type="radio" name="pack" value={name} checked={pack === name} disabled={busy} onChange={() => setPack(name)} />
                  <span className={styles.packTop}><span className={styles.packName}>{name}</span><span className={styles.check} aria-hidden="true"/></span>
                  <strong className={styles.price}>{money(item.rupees)}</strong>
                  <span className={styles.packRate}>₹{rate.toFixed(2)} / image</span>
                  <span className={styles.rule}/>
                  <span className={styles.packMetric}><b>{item.credits.toLocaleString("en-IN")}</b> credits</span>
                  <span className={styles.packMetric}><b>{images.toLocaleString("en-IN")}</b> images</span>
                  {savings > 0 && <span className={styles.savings}>{savings}% less per image vs. Starter</span>}
                  <span className={styles.selectText}>{pack === name ? "Selected" : "Select pack"} <span aria-hidden="true">↗</span></span>
                </label>;
              })}
            </fieldset>
            {selectedPack && <div className={styles.checkout}>
              <div className={styles.checkoutCopy}><span className={styles.checkoutLabel}>Your selection</span><strong>{pack} · {money(selectedPack.rupees)}</strong><p>{selectedPack.credits.toLocaleString("en-IN")} credits for {imageCount(selectedPack.credits).toLocaleString("en-IN")} images. Test payments only — no real money is charged.</p></div>
              {summary.enabled ? <>
                <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" onReady={() => setReady(true)} onError={() => setNotice("Cashfree could not load. Refresh this page to retry.")} />
                <div className={styles.actions}>
                  <label>Indian mobile number<input type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10 digits" value={phone} onChange={event => setPhone(event.target.value)} /></label>
                  <button className={styles.primary} disabled={busy || !ready}>{busy ? "Please wait…" : `Test checkout · ${money(selectedPack.rupees)}`}</button>
                </div>
              </> : <div className={styles.actions}><p>Sandbox checkout isn’t configured.</p><a className={styles.primary} href="mailto:hello@metrova.com?subject=Credit%20request">Request credits <span aria-hidden="true">↗</span></a></div>}
            </div>}
          </form>
        </section>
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
