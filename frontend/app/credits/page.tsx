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

  return <main className={styles.page}>
    <div className={styles.wrap}>
      <Link href="/dashboard">← Dashboard</Link>
      <h1>Image credits</h1>
      {!loading && !user && <Link href="/login">Sign in to manage credits</Link>}
      {user && !summary && !notice && <p>Loading balance…</p>}
      {summary && user && <>
        <section className={styles.balance}>
          <div>Available credits<strong>{summary.balance.toLocaleString("en-IN")}</strong></div>
          <span>{Math.floor(summary.balance / 10)} images left · 10 credits each</span>
        </section>
        <h2>Choose a credit pack</h2>
        <p>Cashfree sandbox · Test payments only. No real money is charged.</p>
        <form onSubmit={event => { event.preventDefault(); void transact(); }}>
          <div className={styles.packs}>
            {Object.entries(summary.packs).map(([name, item]) =>
              <label key={name} className={pack === name ? styles.selected : ""}>
                <input type="radio" name="pack" checked={pack === name} disabled={busy} onChange={() => setPack(name)} />
                {name}<strong>₹{item.rupees}</strong>
                {item.credits.toLocaleString("en-IN")} credits · {item.credits / 10} images
              </label>)}
          </div>
          {summary.enabled ? <>
            <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" onReady={() => setReady(true)}
              onError={() => setNotice("Cashfree could not load. Refresh this page to retry.")} />
            <div className={styles.actions}>
              <label>Indian mobile number
                <input type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10}
                  placeholder="10 digits" value={phone} onChange={event => setPhone(event.target.value)} />
              </label>
              <button disabled={busy || !ready}>Test checkout · ₹{summary.packs[pack].rupees}</button>
            </div>
          </> : <p>Sandbox checkout isn’t configured. <a href="mailto:hello@metrova.com?subject=Credit%20request">Request credits by email</a></p>}
        </form>
      </>}
      <p role="status">{notice}</p>
      {summary && user && <section>
        <h2>Recent activity</h2>
        {!summary.entries.length && <p>New purchases, grants and image usage will appear here.</p>}
        {summary.entries.map(entry => <div className={styles.row} key={entry.id}>
          <div>{labels[entry.kind]} {entry.rupees && "· ₹" + entry.rupees}
            <small>{new Date(entry.created_at).toLocaleString()}</small>
            {entry.rupees && <small>Order {entry.id}</small>}
          </div>
          {entry.status === "posted" ? <b>{entry.credits > 0 ? "+" : ""}{entry.credits}</b>
            : entry.status === "pending" && summary.enabled ?
              <button disabled={busy} onClick={() => transact(entry.id)}>Check payment</button> : entry.status}
        </div>)}
      </section>}
    </div>
  </main>;
}
