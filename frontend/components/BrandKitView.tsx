"use client";

import React, { useState } from "react";
import { type BrandKitData, brandKitFromProfile } from "../lib/brandKitStorage";
import { useAuth } from "../context/AuthContext";
import { LogoUploadSection } from "./LogoUploadSection";
import { WebsiteBrandImport } from "./WebsiteBrandImport";
import { BrandKnowledgeEditor } from "./BrandKnowledgeEditor";
import { BrandMemoryPanel } from "./AgentMemory";

interface BrandKitViewProps {
  onApplyToStudio: () => void;
}

export function BrandKitView({ onApplyToStudio }: BrandKitViewProps) {
  const { user, saveBrandProfile } = useAuth();
  const [brandKit, setBrandKit] = useState(() => brandKitFromProfile(user?.brand_profile));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (field: keyof BrandKitData, value: string) => {
    setBrandKit((prev) => ({ ...prev, [field]: value }));
  };

  const save = async () => {
    if (!brandKit.brandName.trim()) {
      setMessage("Enter your brand name.");
      return false;
    }
    setSaving(true);
    setMessage("");
    try {
      await saveBrandProfile({ ...brandKit, products: (brandKit.products || []).map(p => p.trim().slice(0, 120)).filter(Boolean) });
      setMessage("Brand Kit saved to your account.");
      return true;
    } catch (error) {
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
    <div className="view-container">
      {/* Header */}
      <div className="view-header-banner">
        <div className="banner-left">
          <div className="banner-badge-row">
            <span className="badge-pill">🏷️ BRAND IDENTITY</span>
            <span className="badge-pill-outline">Enterprise Consistency</span>
          </div>
          <h1 className="view-page-title">Brand Kit & Identity Studio</h1>
          <p className="view-page-desc">
            Define your brand voice, colors, typography, and logos. Applied automatically to every AI-synthesized asset.
          </p>
        </div>

        <div className="banner-actions-right">
          <button type="button" className="action-btn primary" disabled={saving} onClick={handleApplyAndNavigate}>
            <span>✨ Apply to Studio →</span>
          </button>
        </div>
      </div>

      {message && <p role="status" className="card-desc">{message}</p>}

      <WebsiteBrandImport brand={brandKit} onImport={setBrandKit} disabled={saving} />
      <form onSubmit={handleSave} className="brand-kit-form-grid">
        {/* Left Column: Brand Attributes */}
        <div className="brand-kit-left-col">
          <div className="studio-card">
            <h3 className="card-title">Core Brand Identity</h3>
            <p className="card-desc">Your brand's public presence and tone across all generated assets.</p>

            <div className="form-group-stack">
              <div>
                <label className="input-label-sm">Brand Name:</label>
                <input
                  type="text"
                  className="input-text-sm"
                  value={brandKit.brandName}
                  onChange={(e) => handleChange("brandName", e.target.value)}
                  placeholder="e.g. Zorvyn AI, Lumina, Aura Studio"
                  required
                />
              </div>

              <div>
                <label className="input-label-sm">Tagline / Mission:</label>
                <input
                  type="text"
                  className="input-text-sm"
                  value={brandKit.tagline}
                  onChange={(e) => handleChange("tagline", e.target.value)}
                  placeholder="e.g. Autonomous Creative Intelligence for High-Growth Brands"
                />
              </div>

              <div className="grid-2-col">
                <div>
                  <label className="input-label-sm">Industry:</label>
                  <input
                    type="text"
                    className="input-text-sm"
                    value={brandKit.industry}
                    onChange={(e) => handleChange("industry", e.target.value)}
                    placeholder="e.g. SaaS, Fashion, Food, Tech"
                  />
                </div>
                <div>
                  <label className="input-label-sm">Brand Voice / Tone:</label>
                  <input className="input-text-sm" value={brandKit.brandTone} maxLength={120} onChange={e => handleChange("brandTone", e.target.value)} />
                </div>
              </div>

              <div>
                <label className="input-label-sm" htmlFor="brand-products">Products and services (one per line)</label>
                <textarea id="brand-products" className="form-input" rows={4} value={(brandKit.products || []).join("\n")}
                  onChange={e => setBrandKit(prev => ({ ...prev, products: e.target.value.split("\n").slice(0, 20) }))} />
              </div>
              <div>
                <label className="input-label-sm">Primary Target Audience:</label>
                <input
                  type="text"
                  className="input-text-sm"
                  value={brandKit.targetAudience}
                  onChange={(e) => handleChange("targetAudience", e.target.value)}
                  placeholder="e.g. Tech Founders, CMOs, Creative Directors"
                />
              </div>
            </div>
          </div>

          {/* Color Palette */}
          <div className="studio-card">
            <h3 className="card-title">Brand Color Palette</h3>
            <p className="card-desc">Calibrated RGB/HEX values embedded into lighting and gradient backgrounds.</p>

            <div className="palette-picker-grid">
              {/* Primary */}
              <div className="color-field-box">
                <label className="input-label-sm">Primary Color</label>
                <div className="color-swatch-row">
                  <input
                    type="color"
                    className="input-color-picker"
                    value={brandKit.primaryColor}
                    onChange={(e) => handleChange("primaryColor", e.target.value)}
                  />
                  <input
                    type="text"
                    className="input-text-hex"
                    value={brandKit.primaryColor}
                    onChange={(e) => handleChange("primaryColor", e.target.value)}
                  />
                </div>
              </div>

              {/* Secondary */}
              <div className="color-field-box">
                <label className="input-label-sm">Secondary Color</label>
                <div className="color-swatch-row">
                  <input
                    type="color"
                    className="input-color-picker"
                    value={brandKit.secondaryColor}
                    onChange={(e) => handleChange("secondaryColor", e.target.value)}
                  />
                  <input
                    type="text"
                    className="input-text-hex"
                    value={brandKit.secondaryColor}
                    onChange={(e) => handleChange("secondaryColor", e.target.value)}
                  />
                </div>
              </div>

              {/* Accent */}
              <div className="color-field-box">
                <label className="input-label-sm">Accent Color</label>
                <div className="color-swatch-row">
                  <input
                    type="color"
                    className="input-color-picker"
                    value={brandKit.accentColor}
                    onChange={(e) => handleChange("accentColor", e.target.value)}
                  />
                  <input
                    type="text"
                    className="input-text-hex"
                    value={brandKit.accentColor}
                    onChange={(e) => handleChange("accentColor", e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Logo Upload & Live Preview */}
        <div className="brand-kit-right-col">
          <div className="studio-card">
            <h3 className="card-title">Brand Logo & Watermark</h3>
            <p className="card-desc">Upload PNG or SVG assets for automatic watermarking on generated social images.</p>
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

          <div className="studio-card brand-preview-card">
            <h3 className="card-title">Live Brand Signature Preview</h3>
            <div
              className="brand-live-box"
              style={{
                background: `linear-gradient(135deg, ${brandKit.primaryColor} 0%, #020617 100%)`,
                borderLeft: `4px solid ${brandKit.accentColor}`,
              }}
            >
              {brandKit.logoUrl ? (
                <img src={brandKit.logoUrl} referrerPolicy="no-referrer" alt="Brand Logo" className="live-box-logo" />
              ) : (
                <div className="live-box-placeholder-logo" style={{ color: brandKit.secondaryColor }}>
                  ⚡ {brandKit.brandName}
                </div>
              )}
              <h4 className="live-box-title" style={{ color: "#ffffff" }}>
                {brandKit.brandName}
              </h4>
              <p className="live-box-tagline" style={{ color: brandKit.secondaryColor }}>
                {brandKit.tagline}
              </p>
            </div>

            <div className="save-kit-row">
              <button type="submit" className="action-btn primary full-width" disabled={saving}>
                💾 Save Brand Kit Settings
              </button>
            </div>
          </div>
        </div>
      </form>
      <BrandKnowledgeEditor />
      <BrandMemoryPanel key={user?.id} brandName={user?.brand_profile?.brandName || "Your brand"} />
    </div>
  );
}
