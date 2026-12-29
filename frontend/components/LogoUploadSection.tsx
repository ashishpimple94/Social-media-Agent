"use client";

import React, { useState, useEffect, useRef } from "react";
import { DEFAULT_LOGO_CONFIG, LogoConfig, BrandLogoWatermark, sanitizeLogoConfig } from "./BrandLogo";
import { uploadLogoApi } from "../lib/api";
import { Image, Upload, Tag, Check, X, Layers, LayoutTemplate, Command } from "./Icons";
import styles from "./BrandKit.module.css";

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
          setUploadSuccess(`"${file.name}" uploaded. Logo only mode is active.`);
        }
      } catch {
        // Fallback to local Data URL (still works seamlessly)
        setUploadSuccess(`"${file.name}" applied locally. Logo only mode is active.`);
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
    setUploadSuccess("Reset to the Zorvyn brandmark.");
    setTimeout(() => setUploadSuccess(null), 2500);
  };


  const types = [
    { id: "custom", label: "Uploaded logo", icon: Image },
    { id: "metrova", label: "Zorvyn badge", icon: Tag },
    { id: "monogram", label: "Monogram", icon: Command },
    { id: "badge", label: "Text badge", icon: LayoutTemplate },
  ] as const;
  const positions = [
    { id: "top-left", label: "Top left", x: 4, y: 4 },
    { id: "top-right", label: "Top right", x: 15, y: 4 },
    { id: "bottom-left", label: "Bottom left", x: 4, y: 15 },
    { id: "bottom-right", label: "Bottom right", x: 15, y: 15 },
  ] as const;
  const themes = [
    { id: "terracotta", label: "Terracotta", color: "#dc5309" },
    { id: "obsidian", label: "Obsidian", color: "#1d140e" },
    { id: "white", label: "White", color: "#ffffff" },
    { id: "minimal", label: "No box", color: "transparent" },
  ] as const;
  const activeType = types.find(type => type.id === logoConfig.type)?.label || "Zorvyn badge";
  const hasLogo = logoConfig.type === "custom" && Boolean(logoConfig.customUrl);
  return (
    <div className={`logo-upload-card ${styles.logoCard} ${compact ? styles.compact : ""}`}>
      <div className={styles.logoHeader}>
        <div className={styles.logoHeading}><Image size={19} aria-hidden="true" /><strong>Logo asset</strong></div>
        <span className={styles.activeLabel}><span />{activeType}</span>
      </div>
      {uploadError && <p className={styles.error} role="alert">{uploadError}</p>}
      {uploadSuccess && <p className={styles.success} role="status"><Check size={15} aria-hidden="true" /> {uploadSuccess}</p>}
      <div className={styles.dropWrapper}
        data-dragging={isDragging}
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={e => { if (!uploading) handleDrop(e); else e.preventDefault(); }}>
        <input ref={fileInputRef} type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" hidden
          onChange={e => { const file = e.target.files?.[0]; if (file) void handleFile(file); }} />
        <button className={styles.dropButton} type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          {hasLogo ? <span className={styles.logoThumb}><img src={logoConfig.customUrl} alt="Current brand logo" /></span> : <span className={styles.dropIcon}><Upload size={23} aria-hidden="true" /></span>}
          <strong>{uploading ? "Uploading logo…" : hasLogo ? "Replace logo" : "Click to upload or drag and drop"}</strong>
          <small>PNG, SVG, JPG or WebP · Maximum 10 MB</small>
        </button>
      </div>

      <fieldset className={styles.controlGroup}>
        <legend>Watermark format</legend>
        <div className={styles.optionGrid}>
          <button type="button" aria-pressed={logoConfig.onlyLogo !== false} className={styles.option}
            onClick={() => updateConfig({ ...logoConfig, onlyLogo: true, text: "", style: "minimal" })}><Image size={16} aria-hidden="true" /> Logo only</button>
          <button type="button" aria-pressed={logoConfig.onlyLogo === false} className={styles.option}
            onClick={() => updateConfig({ ...logoConfig, onlyLogo: false, text: logoConfig.text || "ZORVYN", style: logoConfig.style === "minimal" ? "terracotta" : logoConfig.style })}><Tag size={16} aria-hidden="true" /> Logo + name</button>
        </div>
        <p className={styles.hint}>{logoConfig.onlyLogo !== false ? "Only the graphic is displayed, without text or a box." : "Displays the graphic alongside your brand name."}</p>
      </fieldset>

      <fieldset className={styles.controlGroup}>
        <legend>Watermark type</legend>
        <div className={styles.optionGrid}>
          {types.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={styles.option}
            aria-pressed={logoConfig.type === id} disabled={id === "custom" && !logoConfig.customUrl}
            onClick={() => updateConfig({ ...logoConfig, type: id, ...(id === "metrova" ? { text: logoConfig.text || "ZORVYN" } : {}) })}><Icon size={16} aria-hidden="true" />{label}</button>)}
        </div>
      </fieldset>

      <label className={styles.controlLabel}>Brand / company text
        <input className="form-input" placeholder="Your brand name" value={logoConfig.text}
          onChange={e => updateConfig({ ...logoConfig, text: e.target.value })} />
        <span className={styles.hint}>Leave blank for a graphic-only logo.</span>
      </label>

      <div className={styles.controlPair}>
        <fieldset className={styles.controlGroup}>
          <legend>Placement</legend>
          <div className={styles.optionGrid}>
            {positions.map(pos => <button key={pos.id} type="button" className={styles.positionOption}
              aria-pressed={logoConfig.position === pos.id} onClick={() => updateConfig({ ...logoConfig, position: pos.id })}>
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="3"/><rect x={pos.x} y={pos.y} width="5" height="5" rx="1" fill="currentColor" stroke="none"/></svg>{pos.label}
            </button>)}
          </div>
        </fieldset>
        <fieldset className={styles.controlGroup}>
          <legend>Badge theme</legend>
          <div className={styles.optionGrid}>
            {themes.map(theme => <button key={theme.id} type="button" className={styles.positionOption}
              aria-pressed={logoConfig.style === theme.id} onClick={() => updateConfig({ ...logoConfig, style: theme.id })}>
              <span className={styles.themeSwatch} style={{ background: theme.color }} aria-hidden="true" />{theme.label}
            </button>)}
          </div>
        </fieldset>
      </div>

      <div className={styles.controlPair}>
        <fieldset className={styles.controlGroup}>
          <legend>Scale</legend>
          <div className={styles.scaleGrid}>
            {(["sm","md","lg"] as const).map(size => <button type="button" key={size} className={styles.option} aria-pressed={logoConfig.size === size}
              onClick={() => updateConfig({ ...logoConfig, size })}>{size.toUpperCase()}</button>)}
          </div>
        </fieldset>
        <label className={styles.controlLabel}>Opacity <span className={styles.opacityValue}>{logoConfig.opacity}%</span>
          <input type="range" min="50" max="100" step="5" value={logoConfig.opacity} onChange={e => updateConfig({ ...logoConfig, opacity: Number(e.target.value) })} />
        </label>
      </div>
      <div className={styles.previewLabel}><Layers size={15} aria-hidden="true" /> Watermark preview</div>
      <div className={styles.watermarkCanvas}><BrandLogoWatermark config={logoConfig} /></div>
      {hasLogo && <button type="button" className={styles.removeButton} onClick={handleRemoveCustomLogo}><X size={15} aria-hidden="true" /> Remove logo and reset</button>}
    </div>
  );
}
