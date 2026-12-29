"use client";

import { useState } from "react";
import { scanBrandWebsiteApi } from "../lib/api";
import { Globe, Search } from "./Icons";
import styles from "./BrandKit.module.css";
import type { BrandKitData } from "../lib/brandKitStorage";

export function WebsiteBrandImport({ brand, onImport, disabled = false }: {
  brand: BrandKitData;
  onImport: (brand: BrandKitData) => void;
  disabled?: boolean;
}) {
  const [url, setUrl] = useState(brand.website ?? "");
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function scan() {
    if (!url.trim() || scanning || disabled) return;
    setScanning(true); setMessage(""); setError(false);
    try {
      const result = await scanBrandWebsiteApi(url.trim());
      if (!result.scanned_live) throw new Error("Website could not be read. Enter your brand details manually.");
      const colors = result.colors.filter(c => /^#[0-9a-f]{6}$/i.test(c));
      onImport({
        ...brand,
        website: result.website,
        brandName: result.brand_name.slice(0, 120),
        tagline: (result.description || result.tagline || brand.tagline).slice(0, 200),
        brandTone: result.tone.slice(0, 120),
        primaryColor: colors[0] || brand.primaryColor,
        secondaryColor: colors[1] || brand.secondaryColor,
        accentColor: colors[2] || brand.accentColor,
        products: result.products.slice(0, 20),
        logoUrl: result.logo_url?.length && result.logo_url.length <= 500 && /^https?:\/\//i.test(result.logo_url) ? result.logo_url : brand.logoUrl,
      });
      setMessage("Website read. Review the suggested details, edit anything inaccurate, then save.");
    } catch (problem) {
      setError(true); setMessage(problem instanceof Error ? problem.message : "Could not scan website.");
    } finally { setScanning(false); }
  }

  return <section className="studio-card" style={{ marginBottom: 18 }} aria-label="Import brand from website">
    <div className={styles.sectionHeader}><span className={styles.sectionIcon}><Globe size={20} aria-hidden="true" /></span><div><h3 className="card-title">Add your website</h3><p className="card-desc">Import your name, products, tone, colors and logo from a public website.</p></div></div>
    <label className="input-label-sm" htmlFor="brand-website-url">Website URL</label>
    <div className={styles.websiteInput}>
      <input id="brand-website-url" className="form-input" value={url} onChange={e => setUrl(e.target.value)} placeholder="yourbrand.com" maxLength={2048} disabled={scanning || disabled} />
      <button type="button" className="action-btn primary" onClick={() => void scan()} disabled={!url.trim() || scanning || disabled}><Search size={16} aria-hidden="true" />{scanning ? "Reading website…" : "Scan website"}</button>
    </div>
    {message && <p className={error ? styles.error : styles.success} role={error ? "alert" : "status"}>{message}</p>}
  </section>;
}
