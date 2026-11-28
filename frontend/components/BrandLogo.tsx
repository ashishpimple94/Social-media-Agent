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

export function ZorvynMarkSVG({
  size = 28,
  className = "",
  style = {},
}: {
  size?: number;
  color?: string;
  strokeColor?: string;
  dotColor?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label="Zorvyn AI Round Z badge logo mark"
      className={className}
      style={{ display: "inline-block", verticalAlign: "middle", ...style }}
    >
      <circle cx="48" cy="48" r="48" fill="#F97316" />
      <path
        d="M26 36 H60 L26 70 H64"
        fill="none"
        stroke="#FFF7ED"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M72 14 C73 21 75 23 82 24 C75 25 73 27 72 34 C71 27 69 25 62 24 C69 23 71 21 72 14Z"
        fill="#14141A"
      />
    </svg>
  );
}

export function ZorvynFullLogoSVG({
  height = 36,
  className = "",
  style = {},
  variant = "light",
  showSubtitle = false,
}: {
  height?: number;
  width?: number;
  postColor?: string;
  pulseColor?: string;
  dotColor?: string;
  className?: string;
  style?: React.CSSProperties;
  variant?: "light" | "dark";
  showSubtitle?: boolean;
}) {
  const textColor = variant === "light" ? "#FFFFFF" : "#14141A";
  const subColor = variant === "light" ? "rgba(255, 255, 255, 0.65)" : "#5B5B66";
  return (
    <div
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        verticalAlign: "middle",
        userSelect: "none",
        ...style,
      }}
    >
      <ZorvynMarkSVG size={height} />
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, lineHeight: 1 }}>
          <span
            style={{
              fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              fontWeight: 700,
              fontSize: Math.round(height * 0.76),
              color: textColor,
              letterSpacing: "-0.5px",
            }}
          >
            Zorvyn
          </span>
          <span
            style={{
              fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              fontWeight: 700,
              fontSize: Math.round(height * 0.44),
              color: "#14141A",
              background: "#F97316",
              padding: "2px 7px",
              borderRadius: 6,
              lineHeight: 1.1,
            }}
          >
            AI
          </span>
        </div>
        {showSubtitle && (
          <span
            style={{
              fontSize: "10px",
              letterSpacing: "2.5px",
              color: subColor,
              fontWeight: 600,
              marginTop: 3,
              textTransform: "uppercase",
            }}
          >
            SOCIAL MEDIA AGENT
          </span>
        )}
      </div>
    </div>
  );
}

// Seamless aliases so existing imports work immediately
export const PostPulseMarkSVG = ZorvynMarkSVG;
export const PostPulseFullLogoSVG = ZorvynFullLogoSVG;
export const MetrovaMarkSVG = ZorvynMarkSVG;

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
      ) : config.type === "metrova" || (config as any).type === "zorvyn" ? (
        /* 2. Zorvyn AI Vector Mark */
        <div style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.85))" }}>
          <ZorvynMarkSVG size={logoDimensions.iconSize} />
        </div>
      ) : config.type === "monogram" ? (
        /* 3. Monogram */
        <div
          style={{
            width: logoDimensions.iconSize,
            height: logoDimensions.iconSize,
            borderRadius: "50%",
            background: isMinimalPure ? "#F97316" : theme.color,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "12px",
            fontWeight: 900,
            boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
          }}
        >
          {config.text ? config.text.charAt(0).toUpperCase() : "Z"}
        </div>
      ) : null}

      {/* Text is rendered ONLY when isLogoOnly is false AND text is explicitly provided */}
      {!isLogoOnly && config.text ? (
        <span style={{ textShadow: "0 1px 4px rgba(0,0,0,0.4)" }}>{config.text}</span>
      ) : null}
    </div>
  );
}
