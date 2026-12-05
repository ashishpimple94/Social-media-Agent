"use client";

import React, { useState, useEffect, useRef } from "react";
import { DEFAULT_LOGO_CONFIG, LogoConfig, BrandLogoWatermark, MetrovaMarkSVG, sanitizeLogoConfig } from "./BrandLogo";
import { uploadLogoApi } from "../lib/api";

interface LogoUploadSectionProps {
  onConfigChange?: (config: LogoConfig) => void;
  compact?: boolean;
}

export function LogoUploadSection({ onConfigChange, compact = false }: LogoUploadSectionProps) {
  const [logoConfig, setLogoConfig] = useState<LogoConfig>(DEFAULT_LOGO_CONFIG);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved config on mount with strict sanitization
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("postpulse_logo_config");
      if (saved) {
        const parsed = sanitizeLogoConfig(JSON.parse(saved));
        setLogoConfig(parsed);
        window.localStorage.setItem("postpulse_logo_config", JSON.stringify(parsed));
      }
    } catch {}

    const handleExternalUpdate = () => {
      try {
        const saved = window.localStorage.getItem("postpulse_logo_config");
        if (saved) setLogoConfig(sanitizeLogoConfig(JSON.parse(saved)));
      } catch {}
    };
    window.addEventListener("postpulse_logo_updated", handleExternalUpdate);
    return () => window.removeEventListener("postpulse_logo_updated", handleExternalUpdate);
  }, []);

  const updateConfig = (newConfig: LogoConfig) => {
    setLogoConfig(newConfig);
    try {
      window.localStorage.setItem("postpulse_logo_config", JSON.stringify(newConfig));
      window.dispatchEvent(new Event("postpulse_logo_updated"));
    } catch {}
    if (onConfigChange) onConfigChange(newConfig);
  };

  const handleFile = async (file: File) => {
    if (!file) return;
    setUploadError(null);
    setUploadSuccess(null);

    // Validate type
    const validTypes = ["image/png", "image/svg+xml", "image/jpeg", "image/webp"];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(png|svg|jpg|jpeg|webp)$/i)) {
      setUploadError("Please upload a PNG, SVG, JPG, or WebP file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Logo file must be smaller than 10MB.");
      return;
    }

    setUploading(true);

    // 1. Instant local Data URL preview (Zero latency)
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      const updated: LogoConfig = {
        ...logoConfig,
        type: "custom",
        customUrl: dataUrl,
        onlyLogo: true,
        style: "minimal",
      };
      updateConfig(updated);

      // 2. Upload to server in background for persistent public URL
      try {
        const res = await uploadLogoApi(file);
        if (res && res.url) {
          const finalConfig: LogoConfig = {
            ...updated,
            customUrl: res.url,
            onlyLogo: true,
          };
          updateConfig(finalConfig);
          setUploadSuccess(`✓ "${file.name}" uploaded (Only Logo mode active)!`);
        }
      } catch {
        // Fallback to local Data URL (still works seamlessly)
        setUploadSuccess(`✓ "${file.name}" applied locally (Only Logo mode)!`);
      } finally {
        setUploading(false);
        setTimeout(() => setUploadSuccess(null), 3500);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveCustomLogo = () => {
    const updated: LogoConfig = {
      ...logoConfig,
      type: "metrova",
      customUrl: undefined,
      text: "",
      onlyLogo: true,
      style: "minimal",
    };
    updateConfig(updated);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setUploadSuccess("Reset to standard Metrova SVG brandmark (Only Logo mode).");
    setTimeout(() => setUploadSuccess(null), 2500);
  };

  return (
    <div
      className="logo-upload-card"
      style={{
        background: "#ffffff",
        border: "1.5px solid #fed7aa",
        borderRadius: 12,
        padding: compact ? "12px 14px" : "18px 20px",
        boxShadow: "0 2px 10px rgba(220, 83, 9, 0.05)",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: "1.1rem" }}>🏷️</span>
          <div>
            <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#140c07", margin: 0 }}>
              Brand Logo & Watermark Upload
            </h4>
            <span style={{ fontSize: "0.74rem", color: "#6f5f54" }}>
              Upload your official company logo file (SVG vector or transparent PNG)
            </span>
          </div>
        </div>
        <span
          style={{
            fontSize: "0.7rem",
            background: logoConfig.type === "custom" && logoConfig.customUrl ? "rgba(21, 122, 75, 0.12)" : "rgba(220, 83, 9, 0.12)",
            color: logoConfig.type === "custom" && logoConfig.customUrl ? "#157a4b" : "#dc5309",
            padding: "2px 8px",
            borderRadius: 999,
            fontWeight: 700,
          }}
        >
          {logoConfig.type === "custom" && logoConfig.customUrl ? "● Custom Logo Active" : "● Zorvyn Z-Badge Active"}
        </span>
      </div>

      {/* Notifications */}
      {uploadError && (
        <div style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca", padding: "8px 12px", borderRadius: 8, fontSize: "0.78rem", marginBottom: 10 }}>
          ⚠️ {uploadError}
        </div>
      )}
      {uploadSuccess && (
        <div style={{ background: "#f0fdf4", color: "#157a4b", border: "1px solid #bbf7d0", padding: "8px 12px", borderRadius: 8, fontSize: "0.78rem", marginBottom: 10, fontWeight: 600 }}>
          {uploadSuccess}
        </div>
      )}

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: isDragging ? "2px dashed #dc5309" : "2px dashed #fed7aa",
          background: isDragging ? "#fff7f0" : "#faf4ed",
          borderRadius: 10,
          padding: compact ? "16px 14px" : "22px 18px",
          textAlign: "center",
          cursor: "pointer",
          transition: "all 0.2s ease",
          marginBottom: 14,
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png, image/svg+xml, image/jpeg, image/webp"
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFile(e.target.files[0]);
            }
          }}
        />

        {logoConfig.type === "custom" && logoConfig.customUrl ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div
              style={{
                width: 72,
                height: 48,
                background: "repeating-conic-gradient(#f0f0f0 0% 25%, #ffffff 0% 50%) 50% / 12px 12px",
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 4,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoConfig.customUrl}
                alt="Active Brand Logo"
                style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
              />
            </div>
            <div>
              <strong style={{ fontSize: "0.82rem", color: "#140c07", display: "block" }}>
                ✓ Custom Brand Logo Loaded
              </strong>
              <span style={{ fontSize: "0.72rem", color: "#6f5f54" }}>
                Click or drag another file to replace • PNG, SVG, JPG, WebP (Max 10MB)
              </span>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{ fontSize: "1.8rem" }}>📁</div>
            <strong style={{ fontSize: "0.85rem", color: "#140c07" }}>
              {uploading ? "⏳ Uploading logo..." : "Drag & drop your logo here, or click to browse"}
            </strong>
            <span style={{ fontSize: "0.74rem", color: "#8c7a6e" }}>
              Recommended: Transparent PNG or Vector SVG for pristine 300+ DPI placement
            </span>
          </div>
        )}
      </div>

      {/* Watermark Display Mode: Only Logo vs Logo + Text */}
      <div style={{ marginBottom: 12, background: "#faf4ed", padding: "10px 12px", borderRadius: 8, border: "1.5px solid #fbd2be" }}>
        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#1d140e", marginBottom: 6 }}>
          Watermark Format:
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button
            type="button"
            className={`topic-pill-btn ${logoConfig.onlyLogo !== false ? "active" : ""}`}
            style={{
              padding: "7px 10px",
              fontSize: "0.78rem",
              background: logoConfig.onlyLogo !== false ? "linear-gradient(135deg, #ff7a2e 0%, #dc5309 100%)" : "#ffffff",
              color: logoConfig.onlyLogo !== false ? "#ffffff" : "#2b1d14",
              borderColor: logoConfig.onlyLogo !== false ? "#dc5309" : "#e5e7eb",
              fontWeight: 800,
              boxShadow: logoConfig.onlyLogo !== false ? "0 2px 6px rgba(220, 83, 9, 0.3)" : "none",
            }}
            onClick={() => updateConfig({ ...logoConfig, onlyLogo: true, text: "", style: "minimal" })}
          >
            ✨ ONLY LOGO (Pure Graphic)
          </button>
          <button
            type="button"
            className={`topic-pill-btn ${logoConfig.onlyLogo === false ? "active" : ""}`}
            style={{
              padding: "7px 10px",
              fontSize: "0.78rem",
              background: logoConfig.onlyLogo === false ? "#dc5309" : "#ffffff",
              color: logoConfig.onlyLogo === false ? "#ffffff" : "#2b1d14",
              borderColor: logoConfig.onlyLogo === false ? "#dc5309" : "#e5e7eb",
              fontWeight: 700,
            }}
            onClick={() => updateConfig({ ...logoConfig, onlyLogo: false, text: logoConfig.text || "ZORVYN", style: logoConfig.style === "minimal" ? "terracotta" : logoConfig.style })}
          >
            🏷️ Logo + Brand Name Text
          </button>
        </div>
        <div style={{ fontSize: "0.72rem", color: "#157a4b", marginTop: 6, fontWeight: 600 }}>
          {logoConfig.onlyLogo !== false ? "✓ Clean mode: Only the logo graphic will be placed (no brand name text, no box)" : "● Badge mode: Displays logo graphic alongside your brand name text"}
        </div>
      </div>

      {/* Preset / Custom Mark Switcher */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#8c7a6e", marginBottom: 6 }}>
          Watermark Type:
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 110px), 1fr))", gap: 6 }}>
          <button
            type="button"
            className={`topic-pill-btn ${logoConfig.type === "custom" ? "active" : ""}`}
            style={{
              padding: "5px 8px",
              fontSize: "0.75rem",
              background: logoConfig.type === "custom" ? "#dc5309" : "#ffffff",
              color: logoConfig.type === "custom" ? "#ffffff" : "#2b1d14",
              fontWeight: 700,
            }}
            disabled={!logoConfig.customUrl}
            onClick={() => updateConfig({ ...logoConfig, type: "custom" })}
          >
            🖼️ Uploaded File
          </button>
          <button
            type="button"
            className={`topic-pill-btn ${logoConfig.type === "metrova" ? "active" : ""}`}
            style={{
              padding: "5px 8px",
              fontSize: "0.75rem",
              background: logoConfig.type === "metrova" ? "#dc5309" : "#ffffff",
              color: logoConfig.type === "metrova" ? "#ffffff" : "#2b1d14",
              fontWeight: 700,
            }}
            onClick={() => updateConfig({ ...logoConfig, type: "metrova", text: logoConfig.text || "ZORVYN" })}
          >
            Zorvyn Z-Badge
          </button>
          <button
            type="button"
            className={`topic-pill-btn ${logoConfig.type === "monogram" ? "active" : ""}`}
            style={{
              padding: "5px 8px",
              fontSize: "0.75rem",
              background: logoConfig.type === "monogram" ? "#dc5309" : "#ffffff",
              color: logoConfig.type === "monogram" ? "#ffffff" : "#2b1d14",
              fontWeight: 700,
            }}
            onClick={() => updateConfig({ ...logoConfig, type: "monogram" })}
          >
            🔤 Monogram
          </button>
          <button
            type="button"
            className={`topic-pill-btn ${logoConfig.type === "badge" ? "active" : ""}`}
            style={{
              padding: "5px 8px",
              fontSize: "0.75rem",
              background: logoConfig.type === "badge" ? "#dc5309" : "#ffffff",
              color: logoConfig.type === "badge" ? "#ffffff" : "#2b1d14",
              fontWeight: 700,
            }}
            onClick={() => updateConfig({ ...logoConfig, type: "badge" })}
          >
            🏷️ Text Badge
          </button>
        </div>
      </div>

      {/* Brand Text Input */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", fontWeight: 700, color: "#8c7a6e", marginBottom: 4 }}>
          <span>Brand / Company Text:</span>
          <span style={{ fontWeight: 400, color: "#6f5f54" }}>Leave blank for logo icon only</span>
        </div>
        <input
          type="text"
          className="form-input"
          style={{ padding: "6px 10px", fontSize: "0.82rem", background: "#ffffff" }}
          placeholder="e.g. METROVA, ACME CORP"
          value={logoConfig.text}
          onChange={(e) => updateConfig({ ...logoConfig, text: e.target.value })}
        />
      </div>

      {/* Corner Position & Style Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#8c7a6e", marginBottom: 4 }}>
            Placement:
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
            {[
              { id: "top-right", label: "Top-R" },
              { id: "top-left", label: "Top-L" },
              { id: "bottom-right", label: "Btm-R" },
              { id: "bottom-left", label: "Btm-L" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                className={`topic-pill-btn ${logoConfig.position === p.id ? "active" : ""}`}
                style={{
                  padding: "4px",
                  fontSize: "0.72rem",
                  background: logoConfig.position === p.id ? "#dc5309" : "#ffffff",
                  color: logoConfig.position === p.id ? "#ffffff" : "#4b5563",
                  fontWeight: logoConfig.position === p.id ? 700 : 500,
                }}
                onClick={() => updateConfig({ ...logoConfig, position: p.id as any })}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#8c7a6e", marginBottom: 4 }}>
            Badge Theme:
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
            {[
              { id: "terracotta", label: "Terracotta" },
              { id: "obsidian", label: "Obsidian" },
              { id: "white", label: "White" },
              { id: "minimal", label: "Minimal (No box)" },
            ].map((th) => (
              <button
                key={th.id}
                type="button"
                className={`topic-pill-btn ${logoConfig.style === th.id ? "active" : ""}`}
                style={{
                  padding: "4px",
                  fontSize: "0.72rem",
                  background: logoConfig.style === th.id ? "#dc5309" : "#ffffff",
                  color: logoConfig.style === th.id ? "#ffffff" : "#4b5563",
                  fontWeight: logoConfig.style === th.id ? 700 : 500,
                }}
                onClick={() => updateConfig({ ...logoConfig, style: th.id as any })}
              >
                {th.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scale & Opacity */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.74rem" }}>
          <span style={{ fontWeight: 700, color: "#8c7a6e" }}>Scale:</span>
          {(["sm", "md", "lg"] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              className="topic-pill-btn"
              style={{
                padding: "2px 8px",
                fontSize: "0.72rem",
                background: logoConfig.size === sz ? "#dc5309" : "#ffffff",
                color: logoConfig.size === sz ? "#ffffff" : "#4b5563",
                fontWeight: logoConfig.size === sz ? 700 : 500,
              }}
              onClick={() => updateConfig({ ...logoConfig, size: sz })}
            >
              {sz.toUpperCase()}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.74rem" }}>
          <span style={{ fontWeight: 700, color: "#8c7a6e" }}>Opacity: {logoConfig.opacity}%</span>
          <input
            type="range"
            min="50"
            max="100"
            step="5"
            value={logoConfig.opacity}
            onChange={(e) => updateConfig({ ...logoConfig, opacity: Number(e.target.value) })}
            style={{ width: 80, accentColor: "#dc5309", cursor: "pointer" }}
          />
        </div>
      </div>

      {/* Live Preview Mini Simulator */}
      <div
        style={{
          position: "relative",
          height: 70,
          background: "linear-gradient(135deg, #1d140e 0%, #3a2215 100%)",
          borderRadius: 8,
          overflow: "hidden",
          border: "1px solid #fed7aa",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Watermark Preview on Canvas
        </span>
        <BrandLogoWatermark config={logoConfig} />
      </div>

      {/* Footer Reset & Apply */}
      {logoConfig.type === "custom" && logoConfig.customUrl && (
        <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            className="btn-ghost"
            style={{ fontSize: "0.72rem", padding: "3px 10px", color: "#991b1b" }}
            onClick={handleRemoveCustomLogo}
          >
            ✕ Remove Custom Logo & Reset to Metrova
          </button>
        </div>
      )}
    </div>
  );
}
