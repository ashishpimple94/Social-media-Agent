"use client";

import React, { useState } from "react";
import { type BrandKitData, brandKitFromProfile } from "../lib/brandKitStorage";
import { useAuth } from "../context/AuthContext";
import { LogoUploadSection } from "./LogoUploadSection";
import { WebsiteBrandImport } from "./WebsiteBrandImport";
import { BrandKnowledgeEditor } from "./BrandKnowledgeEditor";
import { BrandMemoryPanel } from "./AgentMemory";
import { Tag, Layers, Image, Eye, Check, ArrowRight, Building2 } from "./Icons";
import styles from "./BrandKit.module.css";

interface BrandKitViewProps {
  onApplyToStudio: () => void;
}

export function BrandKitView({ onApplyToStudio }: BrandKitViewProps) {
  const { user, saveBrandProfile } = useAuth();
  const [brandKit, setBrandKit] = useState(() => brandKitFromProfile(user?.brand_profile));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const handleChange = (field: keyof BrandKitData, value: string) => {
    setBrandKit((prev) => ({ ...prev, [field]: value }));
  };

  const save = async () => {
    if (!brandKit.brandName.trim()) {
      setSaveError(true);
      setMessage("Enter your brand name.");
      return false;
    }
    setSaving(true);
    setSaveError(false);
    setMessage("");
    try {
      await saveBrandProfile({ ...brandKit, products: (brandKit.products || []).map(p => p.trim().slice(0, 120)).filter(Boolean) });
      setMessage("Brand Kit saved to your account.");
      return true;
    } catch (error) {
      setSaveError(true);
      setMessage(error instanceof Error ? error.message : "Could not save the Brand Kit.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    void save();
  };

  const handleApplyAndNavigate = async () => {
    if (await save()) onApplyToStudio();
  };

  return (
    <div className={`view-container ${styles.page}`}>
      {/* Header */}
      <header className={styles.header}>
        <div className="banner-left">
          <span className={styles.eyebrow}><Tag size={15} aria-hidden="true" /> Brand identity</span>
          <h1 className="view-page-title">Brand Kit & Identity Studio</h1>
          <p className="view-page-desc">
            Manage your brand identity, creative preferences and knowledge in one place.
          </p>
        </div>

        <div className="banner-actions-right">
          <button type="button" className="action-btn primary" disabled={saving} onClick={handleApplyAndNavigate}>
            <span>Apply to Studio</span><ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </header>

      {message && <p role={saveError ? "alert" : "status"} className={saveError ? styles.error : styles.feedback}>{message}</p>}

      <WebsiteBrandImport brand={brandKit} onImport={setBrandKit} disabled={saving} />
      <form onSubmit={handleSave} className={styles.layout}>
        {/* Left Column: Brand Attributes */}
        <div className={styles.column}>
          <div className="studio-card">
            <div className={styles.sectionHeader}><span className={styles.sectionIcon}><Building2 size={20} aria-hidden="true" /></span><div><h3 className="card-title">Core Brand Identity</h3><p className="card-desc">Set your business details, audience and preferred voice.</p></div></div>

            <div className="form-group-stack">
              <div>
                <label className="input-label-sm" htmlFor="bk-brandName">Brand Name</label>
                <input
                  type="text"
                  className="input-text-sm"
                  id="bk-brandName" value={brandKit.brandName}
                  onChange={(e) => handleChange("brandName", e.target.value)}
                  placeholder="e.g. Zorvyn AI, Lumina, Aura Studio"
                  required
                />
              </div>

              <div>
                <label className="input-label-sm" htmlFor="bk-tagline">Tagline / Mission</label>
                <input
                  type="text"
                  className="input-text-sm"
                  id="bk-tagline" value={brandKit.tagline}
                  onChange={(e) => handleChange("tagline", e.target.value)}
                  placeholder="e.g. Autonomous Creative Intelligence for High-Growth Brands"
                />
              </div>

              <div className="grid-2-col">
                <div>
                  <label className="input-label-sm" htmlFor="bk-industry">Industry</label>
                  <input
                    type="text"
                    className="input-text-sm"
                    id="bk-industry" value={brandKit.industry}
                    onChange={(e) => handleChange("industry", e.target.value)}
                    placeholder="e.g. SaaS, Fashion, Food, Tech"
                  />
                </div>
                <div>
                  <label className="input-label-sm" htmlFor="bk-brandTone">Brand Voice / Tone</label>
                  <input className="input-text-sm" id="bk-brandTone" value={brandKit.brandTone} maxLength={120} onChange={e => handleChange("brandTone", e.target.value)} />
                </div>
              </div>

              <div>
                <label className="input-label-sm" htmlFor="brand-products">Products and services (one per line)</label>
                <textarea id="brand-products" className="form-input" rows={4} value={(brandKit.products || []).join("\n")}
                  onChange={e => setBrandKit(prev => ({ ...prev, products: e.target.value.split("\n").slice(0, 20) }))} />
              </div>
              <div>
                <label className="input-label-sm" htmlFor="bk-targetAudience">Primary Target Audience</label>
                <input
                  type="text"
                  className="input-text-sm"
                  id="bk-targetAudience" value={brandKit.targetAudience}
                  onChange={(e) => handleChange("targetAudience", e.target.value)}
                  placeholder="e.g. Tech Founders, CMOs, Creative Directors"
                />
              </div>
            </div>
          </div>

          {/* Color Palette */}
          <div className="studio-card">
            <div className={styles.sectionHeader}><span className={styles.sectionIcon}><Layers size={20} aria-hidden="true" /></span><div><h3 className="card-title">Brand Color Palette</h3><p className="card-desc">Choose the three colors that guide your visuals.</p></div></div>

            <div className="palette-picker-grid">
              {/* Primary */}
              <div className="color-field-box">
                <label className="input-label-sm" htmlFor="bk-primaryColor">Primary color</label>
                <div className="color-swatch-row">
                  <input
                    type="color"
                    className="input-color-picker"
                    aria-label="Primary color picker" value={brandKit.primaryColor}
                    onChange={(e) => handleChange("primaryColor", e.target.value)}
                  />
                  <input
                    type="text"
                    className="input-text-hex"
                    id="bk-primaryColor" value={brandKit.primaryColor}
                    onChange={(e) => handleChange("primaryColor", e.target.value)}
                  />
                </div>
              </div>

              {/* Secondary */}
              <div className="color-field-box">
                <label className="input-label-sm" htmlFor="bk-secondaryColor">Secondary color</label>
                <div className="color-swatch-row">
                  <input
                    type="color"
                    className="input-color-picker"
                    aria-label="Secondary color picker" value={brandKit.secondaryColor}
                    onChange={(e) => handleChange("secondaryColor", e.target.value)}
                  />
                  <input
                    type="text"
                    className="input-text-hex"
                    id="bk-secondaryColor" value={brandKit.secondaryColor}
                    onChange={(e) => handleChange("secondaryColor", e.target.value)}
                  />
                </div>
              </div>

              {/* Accent */}
              <div className="color-field-box">
                <label className="input-label-sm" htmlFor="bk-accentColor">Accent color</label>
                <div className="color-swatch-row">
                  <input
                    type="color"
                    className="input-color-picker"
                    aria-label="Accent color picker" value={brandKit.accentColor}
                    onChange={(e) => handleChange("accentColor", e.target.value)}
                  />
                  <input
                    type="text"
                    className="input-text-hex"
                    id="bk-accentColor" value={brandKit.accentColor}
                    onChange={(e) => handleChange("accentColor", e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="studio-card brand-preview-card">
            <div className={styles.sectionHeader}><span className={styles.sectionIcon}><Eye size={20} aria-hidden="true" /></span><div><h3 className="card-title">Live brand preview</h3><p className="card-desc">Preview your logo, colors and tagline.</p></div></div>
            <div
              className="brand-live-box"
              style={{
                background: `linear-gradient(135deg, rgba(0,0,0,.35), rgba(0,0,0,.78)), ${brandKit.primaryColor}`,
                borderLeft: `4px solid ${brandKit.accentColor}`,
              }}
            >
              {brandKit.logoUrl ? (
                <img src={brandKit.logoUrl} referrerPolicy="no-referrer" alt="Brand Logo" className="live-box-logo" />
              ) : (
                <div className={styles.initials} style={{ background: brandKit.accentColor }} aria-hidden="true">{(brandKit.brandName.trim().slice(0, 2) || "BR").toUpperCase()}</div>
              )}
              <h4 className="live-box-title" style={{ color: "#ffffff" }}>
                {brandKit.brandName}
              </h4>
              <p className="live-box-tagline" style={{ color: "#ffffff" }}>
                {brandKit.tagline}
              </p>
            </div>

            <div className="save-kit-row">
              <button type="submit" className="action-btn primary full-width" disabled={saving}>
                <Check size={17} aria-hidden="true" /> {saving ? "Saving…" : "Save Brand Kit"}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Logo Upload */}
        <div className={styles.column}>
          <div className="studio-card">
            <div className={styles.sectionHeader}><span className={styles.sectionIcon}><Image size={20} aria-hidden="true" /></span><div><h3 className="card-title">Brand Logo & Watermark</h3><p className="card-desc">Upload a logo and customize how it appears on your artwork.</p></div></div>
            {brandKit.logoUrl && <button type="button" className="btn-outline-sm" onClick={() => setBrandKit(prev => ({ ...prev, logoUrl: null }))}>Remove saved logo</button>}
            <LogoUploadSection
              onConfigChange={(cfg) => {
                if (cfg.customUrl) {
                  handleChange("logoUrl", cfg.customUrl);
                }
              }}
              compact={false}
            />
          </div>


        </div>
      </form>
      <BrandKnowledgeEditor />
      <BrandMemoryPanel key={user?.id} brandName={user?.brand_profile?.brandName || "Your brand"} />
    </div>
  );
}
