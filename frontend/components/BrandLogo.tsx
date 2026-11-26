"use client";

import React from "react";

export interface LogoConfig {
  type: "metrova" | "monogram" | "badge" | "custom";
  text: string;
  position: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  style: "terracotta" | "obsidian" | "minimal" | "white";
  size: "sm" | "md" | "lg";
  opacity: number;
  customUrl?: string;
  onlyLogo?: boolean; // When true (default), renders strictly the pure logo graphic with no text
}

export const DEFAULT_LOGO_CONFIG: LogoConfig = {
  type: "metrova",
  text: "",
  position: "top-right",
  style: "minimal",
  size: "md",
  opacity: 100,
  onlyLogo: true,
};

/**
 * Sanitizes and normalizes any loaded LogoConfig from localStorage or props.
 * Guarantees that "Only Logo" is respected by default without any legacy pill boxes or text.
 */
export function sanitizeLogoConfig(raw?: any): LogoConfig {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_LOGO_CONFIG };
  return {
    type: raw.type === "custom" && raw.customUrl ? "custom" : (raw.type || "metrova"),
    text: raw.onlyLogo === false && raw.text ? raw.text : "",
    position: ["top-right", "top-left", "bottom-right", "bottom-left"].includes(raw.position)
      ? raw.position
      : "top-right",
    style: raw.onlyLogo === false && raw.style ? raw.style : "minimal",
    size: ["sm", "md", "lg"].includes(raw.size) ? raw.size : "md",
    opacity: typeof raw.opacity === "number" ? Math.min(100, Math.max(20, raw.opacity)) : 100,
    customUrl: raw.customUrl || undefined,
    onlyLogo: raw.onlyLogo !== false, // Always defaults to true: ONLY LOGO
  };
}

interface BrandLogoProps {
  config?: LogoConfig;
  className?: string;
  style?: React.CSSProperties;
}

export function PostPulseMarkSVG({
  size = 20,
  color = "#ffffff",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: "inline-block", verticalAlign: "middle" }}
    >
      <path d="M2 12h5l3-8 4 16 3-8h5" />
    </svg>
  );
}

export function MetrovaMarkSVG({ size = 20, color = "#ffffff" }: { size?: number; color?: string }) {
  return <PostPulseMarkSVG size={size} color={color} />;
}

export function BrandLogoWatermark({
  config = DEFAULT_LOGO_CONFIG,
  className = "",
  style = {},
}: BrandLogoProps) {
  const isLogoOnly = config.onlyLogo !== false; // Default to true: "only logo i want"

  const positionStyles: Record<LogoConfig["position"], React.CSSProperties> = {
    "top-right": { top: 14, right: 14 },
    "top-left": { top: 14, left: 14 },
    "bottom-right": { bottom: 14, right: 14 },
    "bottom-left": { bottom: 14, left: 14 },
  };

  const styleThemes: Record<
    LogoConfig["style"],
    { bg: string; color: string; border: string; shadow: string }
  > = {
    terracotta: {
      bg: "linear-gradient(135deg, rgba(255, 122, 46, 0.95), rgba(220, 83, 9, 0.95))",
      color: "#ffffff",
      border: "1px solid rgba(255, 255, 255, 0.4)",
      shadow: "0 4px 14px rgba(220, 83, 9, 0.35)",
    },
    obsidian: {
      bg: "rgba(20, 12, 7, 0.85)",
      color: "#ffffff",
      border: "1px solid rgba(255, 255, 255, 0.2)",
      shadow: "0 4px 14px rgba(0, 0, 0, 0.4)",
    },
    minimal: {
      bg: "transparent",
      color: "#ffffff",
      border: "none",
      shadow: "none",
    },
    white: {
      bg: "rgba(255, 255, 255, 0.95)",
      color: "#1d140e",
      border: "1px solid rgba(0, 0, 0, 0.08)",
      shadow: "0 4px 14px rgba(0, 0, 0, 0.15)",
    },
  };

  const theme = styleThemes[config.style] || styleThemes.minimal;
  const pos = positionStyles[config.position] || positionStyles["top-right"];

  // Size metrics for Logo-Only vs Badge
  const logoDimensions = {
    sm: { imgMaxHeight: 28, imgMaxWidth: 80, iconSize: 20, boxPadding: "4px 8px" },
    md: { imgMaxHeight: 38, imgMaxWidth: 110, iconSize: 28, boxPadding: "6px 12px" },
    lg: { imgMaxHeight: 52, imgMaxWidth: 150, iconSize: 38, boxPadding: "8px 16px" },
  }[config.size];

  // When isLogoOnly is true (Default: "only logo i want"):
  // Renders 100% borderless, transparent, zero-pill container with pure graphic icon/image only.
  const isMinimalPure = isLogoOnly || config.style === "minimal";

  return (
    <div
      className={`brand-watermark-overlay ${className}`}
      style={{
        position: "absolute",
        ...pos,
        background: isMinimalPure ? "transparent" : theme.bg,
        color: theme.color,
        border: isMinimalPure ? "none" : theme.border,
        boxShadow: isMinimalPure ? "none" : theme.shadow,
        borderRadius: isMinimalPure ? 0 : 8,
        padding: isMinimalPure ? 0 : logoDimensions.boxPadding,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: isLogoOnly ? 0 : 8,
        fontSize: config.size === "lg" ? "13px" : config.size === "md" ? "11px" : "10px",
        fontWeight: 800,
        letterSpacing: "0.08em",
        backdropFilter: isMinimalPure ? "none" : "blur(8px)",
        WebkitBackdropFilter: isMinimalPure ? "none" : "blur(8px)",
        opacity: config.opacity / 100,
        pointerEvents: "none",
        zIndex: 10,
        transition: "all 0.2s ease",
        ...style,
      }}
    >
      {/* 1. Custom Uploaded Logo File */}
      {config.customUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.customUrl}
          alt="Brand Logo"
          style={{
            maxHeight: logoDimensions.imgMaxHeight,
            maxWidth: logoDimensions.imgMaxWidth,
            width: "auto",
            height: "auto",
            objectFit: "contain",
            display: "block",
            filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.65))",
          }}
        />
      ) : config.type === "metrova" ? (
        /* 2. Metrova Vector Mark */
        <div style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.85))" }}>
          <MetrovaMarkSVG size={logoDimensions.iconSize} color={isMinimalPure ? "#ff7a2e" : theme.color} />
        </div>
      ) : config.type === "monogram" ? (
        /* 3. Monogram */
        <div
          style={{
            width: logoDimensions.iconSize,
            height: logoDimensions.iconSize,
            borderRadius: "50%",
            background: isMinimalPure ? "rgba(255,122,46,0.9)" : theme.color,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "12px",
            fontWeight: 900,
            boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
          }}
        >
          {config.text ? config.text.charAt(0).toUpperCase() : "M"}
        </div>
      ) : null}

      {/* Text is rendered ONLY when isLogoOnly is false AND text is explicitly provided */}
      {!isLogoOnly && config.text ? (
        <span style={{ textShadow: "0 1px 4px rgba(0,0,0,0.4)" }}>{config.text}</span>
      ) : null}
    </div>
  );
}
