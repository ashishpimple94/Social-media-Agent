"use client";

import React, { useState, useEffect } from "react";
import { BrandKitData, loadBrandKit, saveBrandKit } from "../lib/brandKitStorage";
import { LogoUploadSection } from "./LogoUploadSection";
import { BrandKnowledgeEditor } from "./BrandKnowledgeEditor";

interface BrandKitViewProps {
  onApplyToStudio: () => void;
}

export function BrandKitView({ onApplyToStudio }: BrandKitViewProps) {
  const [brandKit, setBrandKit] = useState<BrandKitData>(loadBrandKit());
  const [savedNotification, setSavedNotification] = useState<boolean>(false);

  const handleChange = (field: keyof BrandKitData, value: string) => {
    setBrandKit((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveBrandKit(brandKit);
    setSavedNotification(true);
    setTimeout(() => setSavedNotification(false), 3000);
  };

  const handleApplyAndNavigate = () => {
    saveBrandKit(brandKit);
    onApplyToStudio();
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
          <button type="button" className="action-btn primary" onClick={handleApplyAndNavigate}>
            <span>✨ Apply to Studio →</span>
          </button>
        </div>
      </div>

      {savedNotification && (
        <div className="toast-success-banner">
          ✓ Brand Kit configuration saved successfully and synced with the Creative Studio!
        </div>
      )}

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
                  <select
                    className="select-custom"
                    value={brandKit.brandTone}
                    onChange={(e) => handleChange("brandTone", e.target.value)}
                  >
                    <option value="Bold & Visionary">Bold & Visionary</option>
                    <option value="Luxury & Prestigious">Luxury & Prestigious</option>
                    <option value="Warm & Empathetic">Warm & Empathetic</option>
                    <option value="Authoritative & Technical">Authoritative & Technical</option>
                    <option value="Playful & High-Energy">Playful & High-Energy</option>
                    <option value="Minimalist & Clean">Minimalist & Clean</option>
                  </select>
                </div>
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
                <img src={brandKit.logoUrl} alt="Brand Logo" className="live-box-logo" />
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
              <button type="submit" className="action-btn primary full-width">
                💾 Save Brand Kit Settings
              </button>
            </div>
          </div>
        </div>
      </form>
      <BrandKnowledgeEditor />
    </div>
  );
}
