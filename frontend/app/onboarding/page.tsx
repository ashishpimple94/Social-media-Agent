"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { DEFAULT_BRAND_KIT } from "../../lib/brandKitStorage";

export default function OnboardingPage() {
  const router = useRouter();
  const { user, loading, saveBrandProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [destination, setDestination] = useState("/dashboard");

  useEffect(() => {
    if (loading) return;
    const redirect = new URLSearchParams(window.location.search).get("redirect");
    let next = "/dashboard";
    if (redirect) {
      try {
        const target = new URL(redirect, window.location.origin);
        if (target.origin === window.location.origin && target.pathname === "/dashboard") {
          next = target.pathname + target.search + target.hash;
        }
      } catch {}
    }
    setDestination(next);
    if (!user) router.replace("/login");
    else if (user.brand_profile) router.replace(next);
  }, [loading, router, user]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? "").trim();
    const brandName = read("brandName");
    const industry = read("industry");
    const targetAudience = read("targetAudience");
    if (!brandName || !industry || !targetAudience) {
      setError("Enter your brand name, industry, and audience.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await saveBrandProfile({
        ...DEFAULT_BRAND_KIT,
        brandName,
        industry,
        targetAudience,
        brandTone: read("brandTone"),
      });
      router.replace(destination);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not save your brand profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !user || user.brand_profile) return <main className="workspace-onboarding"><p role="status">Opening your workspace…</p></main>;

  return (
    <main className="workspace-onboarding">
      <section className="studio-card workspace-onboarding-card" aria-labelledby="onboarding-heading">
        <h1 id="onboarding-heading">Set up your brand</h1>
        <p className="card-desc">The dashboard uses these details to tailor post ideas. You can change them later in Brand Kit.</p>
        <form onSubmit={save}>
          <label>Company or brand name<input className="form-input" name="brandName" maxLength={120} autoComplete="organization" required /></label>
          <label>Industry<input className="form-input" name="industry" maxLength={120} placeholder="e.g. B2B software" required /></label>
          <label>Target audience<input className="form-input" name="targetAudience" maxLength={200} placeholder="e.g. IT decision-makers and job candidates" required /></label>
          <label>Brand voice
            <select className="form-input" name="brandTone" defaultValue={DEFAULT_BRAND_KIT.brandTone}>
              {["Warm & Empathetic", "Authoritative & Technical", "Bold & Visionary", "Playful & High-Energy", "Minimalist & Clean", "Luxury & Prestigious"].map((tone) => <option key={tone}>{tone}</option>)}
            </select>
          </label>
          {error && <p role="alert" className="card-desc">{error}</p>}
          <div className="overview-actions">
            <button type="submit" className="action-btn primary" disabled={saving}>{saving ? "Saving…" : "Save and continue"}</button>
            <Link href={destination} className="btn-outline-sm">Set up later</Link>
          </div>
        </form>
      </section>
    </main>
  );
}
