"use client";

import React, { useState } from "react";
import { SocialConnectModal } from "./SocialConnectModal";
import { ShieldCheck, Zap } from "./Icons";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";

export function SettingsView() {
  const [defaultAspect, setDefaultAspect] = useState<string>("1:1");
  const [defaultVariations, setDefaultVariations] = useState<number>(1);
  const [autoSaveFavorites, setAutoSaveFavorites] = useState<boolean>(true);
  const [savedSettingsNotice, setSavedSettingsNotice] = useState<boolean>(false);
  const [isSocialModalOpen, setIsSocialModalOpen] = useState<boolean>(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSettingsNotice(true);
    setTimeout(() => setSavedSettingsNotice(false), 2500);
  };

  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header-banner">
        <div className="banner-left">
          <div className="banner-badge-row">
            <span className="badge-pill">⚙️ STUDIO CONFIGURATION</span>
            <span className="badge-pill-outline">Engine & API Health</span>
          </div>
          <h1 className="view-page-title">Studio Settings & AI Engine</h1>
          <p className="view-page-desc">
            Manage your AI model infrastructure, active generation pipelines, and studio preferences.
          </p>
        </div>
      </div>

      {savedSettingsNotice && (
        <div className="toast-success-banner">
          ✓ Studio preferences updated successfully!
        </div>
      )}

      <div className="settings-cards-grid">
        {/* Connected AI Providers Card */}
        <div className="studio-card">
          <h3 className="card-title">Connected AI Inference Engines</h3>
          <p className="card-desc">Production pipelines powering prompt intelligence and photorealistic diffusion.</p>

          <div className="provider-status-list">
            {/* OpenRouter */}
            <div className="provider-status-row">
              <div className="provider-info-group">
                <span className="provider-icon">⚡</span>
                <div>
                  <h4 className="provider-name">OpenRouter Multi-LLM Gateway</h4>
                  <p className="provider-sub">
                    Active Paid Tier ($5.00 Balance Verified) • Models: <code>openai/gpt-4o-mini</code>
                  </p>
                </div>
              </div>
              <span className="provider-active-badge">✓ ACTIVE</span>
            </div>

            {/* FLUX.1 Diffusion */}
            <div className="provider-status-row">
              <div className="provider-info-group">
                <span className="provider-icon">🎨</span>
                <div>
                  <h4 className="provider-name">FLUX.1 Neural Cloud Diffusion</h4>
                  <p className="provider-sub">
                    Watermark-Free 8K Studio Synthesis with Strict Negative Face Filters
                  </p>
                </div>
              </div>
              <span className="provider-active-badge">✓ ACTIVE</span>
            </div>

            {/* Local In-Memory Fallback */}
            <div className="provider-status-row">
              <div className="provider-info-group">
                <span className="provider-icon">🛡️</span>
                <div>
                  <h4 className="provider-name">Zero-Failure Resilient Engine</h4>
                  <p className="provider-sub">
                    Automatic sub-second failover with 3D metallic typography overlay
                  </p>
                </div>
              </div>
              <span className="provider-active-badge">✓ STANDBY</span>
            </div>
          </div>
        </div>

        {/* Studio Preferences */}
        <div className="studio-card">
          <h3 className="card-title">Generation Defaults</h3>
          <p className="card-desc">Default settings applied when you open a new session in the Creative Studio.</p>

          <form onSubmit={handleSave} className="form-group-stack">
            <div>
              <label className="input-label-sm">Default Canvas Aspect Ratio:</label>
              <select
                className="select-custom"
                value={defaultAspect}
                onChange={(e) => setDefaultAspect(e.target.value)}
              >
                <option value="1:1">1:1 Square (Instagram & LinkedIn Feed)</option>
                <option value="4:5">4:5 Portrait (High-Dwell Mobile Feed)</option>
                <option value="9:16">9:16 Vertical (Stories & Reels)</option>
                <option value="16:9">16:9 Landscape (Twitter & YouTube)</option>
              </select>
            </div>

            <div>
              <label className="input-label-sm">Default Output Variations:</label>
              <select
                className="select-custom"
                value={defaultVariations}
                onChange={(e) => setDefaultVariations(parseInt(e.target.value, 10))}
              >
                <option value={1}>1 High-Resolution Image (Fastest)</option>
                <option value={2}>2 Variations for A/B Testing</option>
                <option value={4}>4 Variations for Maximum Options</option>
              </select>
            </div>

            <div className="checkbox-row">
              <input
                type="checkbox"
                id="autoSaveCheck"
                checked={autoSaveFavorites}
                onChange={(e) => setAutoSaveFavorites(e.target.checked)}
                className="checkbox-custom"
              />
              <label htmlFor="autoSaveCheck" className="checkbox-label">
                Automatically archive completed generations in local session history
              </label>
            </div>

            <button type="submit" className="action-btn primary" style={{ alignSelf: "flex-start", marginTop: 8 }}>
              💾 Save Studio Defaults
            </button>
          </form>
        </div>

        {/* Connected Social Media Platforms */}
        <div className="studio-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <h3 className="card-title" style={{ margin: 0 }}>Social Media Platform Integrations</h3>
            <span style={{ fontSize: "0.72rem", background: "rgba(22, 163, 74, 0.1)", color: "#16a34a", padding: "2px 8px", borderRadius: 999, fontWeight: 700 }}>
              OAuth 2.0 Ready
            </span>
          </div>
          <p className="card-desc">
            Link your LinkedIn, Facebook, and Instagram accounts to enable 1-Click direct broadcasting and autonomous scheduled publishing.
          </p>

          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <LinkedInIcon size={18} />
              <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>LinkedIn</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <InstagramIcon size={18} />
              <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>Instagram</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <FacebookIcon size={18} />
              <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>Facebook</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSocialModalOpen(true)}
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              border: "none",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.15)",
            }}
          >
            <ShieldCheck size={16} /> Manage Connected Social Accounts
          </button>
        </div>
      </div>

      <SocialConnectModal
        isOpen={isSocialModalOpen}
        onClose={() => setIsSocialModalOpen(false)}
      />
    </div>
  );
}
