"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import {
  LinkedInIcon,
  InstagramIcon,
  FacebookIcon,
  TelegramIcon,
} from "./SocialIcons";

interface AvirAuthSplitProps {
  initialMode?: "login" | "signup";
}

interface CampaignPreset {
  id: string;
  tagLabel: string;
  command: string;
  prompt: string;
  linkedin: {
    headline: string;
    image: string;
  };
  instagram: {
    overlayTag: string;
    overlayTitle: string;
    image: string;
    author: string;
    caption: string;
    tags: string;
  };
  facebook: {
    network: "Facebook" | "Telegram";
    text: string;
    status: string;
  };
}

const CAMPAIGN_PRESETS: CampaignPreset[] = [
  {
    id: "diwali",
    tagLabel: "Diwali offer, cafe",
    command: "/festive",
    prompt: "Diwali festive offer, artisan cafe 40% discount hampers",
    linkedin: {
      headline:
        "This festive season, celebrate artisan coffee crafted to perfection. Warmest Diwali wishes to our cafe partners and guests across the globe.",
      image: "/images/test_diwali_text.png",
    },
    instagram: {
      overlayTag: "FESTIVE CELEBRATION",
      overlayTitle: "Warm Diwali Vibes",
      image: "/images/test_diwali_text.png",
      author: "yourbrand",
      caption:
        "Light up your festive moments with handcrafted artisan brews & festive confectionery. Special holiday boxes now available. 🪔✨",
      tags: "#DiwaliCelebration #ArtisanCafe #FestiveVibes #PostPulseAI",
    },
    facebook: {
      network: "Facebook",
      text: "Celebrate the Festival of Lights with our special festive blend. Enjoy complimentary tasting boxes all week! 🪔",
      status: "All checks passed",
    },
  },
  {
    id: "thanksgiving",
    tagLabel: "Thanksgiving thank-you",
    command: "/festive",
    prompt: "Thanksgiving, thank our customers",
    linkedin: {
      headline:
        "This Thanksgiving, a simple thank you to the customers who trusted us this year. Here are three things you taught us along the way.",
      image: "/images/thanksgiving_thankyou_card.png",
    },
    instagram: {
      overlayTag: "SEASON'S GREETINGS",
      overlayTitle: "Grateful for you",
      image: "/images/thanksgiving_thankyou_card.png",
      author: "yourbrand",
      caption:
        "This Thanksgiving we are grateful for every one of you. Thank you for being part of our story this year.",
      tags: "#Thanksgiving #Grateful #ThankYou",
    },
    facebook: {
      network: "Facebook",
      text: "Happy Thanksgiving from all of us! Thank you for being part of our story this year.",
      status: "All checks passed",
    },
  },
  {
    id: "hiring",
    tagLabel: "AI Engineer, Bangalore",
    command: "/hiring",
    prompt: "Senior AI Engineer in Bangalore, GenAI & Agent workflows",
    linkedin: {
      headline:
        "We're expanding our AI Core Team in Bangalore! We're hiring a Senior AI Engineer to build cutting-edge autonomous generative models and agent workflows.",
      image: "/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png",
    },
    instagram: {
      overlayTag: "WE ARE HIRING",
      overlayTitle: "AI Engineer • Bangalore",
      image: "/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png",
      author: "metrova.ai",
      caption:
        "Ready to build the future of agentic AI? We are hiring Senior AI Engineers in Bangalore. Work with state-of-the-art LLMs, multi-agent swarms, and high-scale infra.",
      tags: "#AIEngineer #BangaloreTech #GenAI #TechCareers #Bengaluru",
    },
    facebook: {
      network: "Facebook",
      text: "We're hiring Senior AI Engineers for our Bangalore R&D center! Come build next-generation autonomous AI platforms with Metrova.",
      status: "All checks passed",
    },
  },
  {
    id: "billboard",
    tagLabel: "3D Billboard",
    command: "/billboard",
    prompt: "3D anamorphic curved digital screen, Times Square",
    linkedin: {
      headline:
        "Traditional billboards are static. Next-generation 3D anamorphic curved screens achieve 4.8x higher eyeball conversion. Here's our launch.",
      image: "/images/2c7212441a2f48119627f20a2869aaba.png",
    },
    instagram: {
      overlayTag: "IMMERSIVE 3D DISPLAY",
      overlayTitle: "Live in Times Sq",
      image: "/images/2c7212441a2f48119627f20a2869aaba.png",
      author: "metrova.studios",
      caption:
        "Stop the scroll in real life. Our 3D curved digital billboard is now live in Times Square & Shibuya.",
      tags: "#3DBillboard #OOH #DigitalBillboard #TimesSquare",
    },
    facebook: {
      network: "Facebook",
      text: "Witness the future of physical advertising. Our 3D anamorphic digital screen campaign went live today in Times Square!",
      status: "4K Render Verified",
    },
  },
];

export function AvirAuthSplit({ initialMode = "login" }: AvirAuthSplitProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, signup } = useAuth();

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Typewriter Animation & Showcase Presets
  const [activePresetIndex, setActivePresetIndex] = useState(1); // Defaults to Thanksgiving thank-you
  const [displayedPrompt, setDisplayedPrompt] = useState("");
  const [, setIsTyping] = useState(true);

  const currentPreset = CAMPAIGN_PRESETS[activePresetIndex];

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let charIndex = 0;
    const fullText = currentPreset.prompt;
    setDisplayedPrompt("");
    setIsTyping(true);

    const typeNextChar = () => {
      if (charIndex < fullText.length) {
        charIndex += 1;
        setDisplayedPrompt(fullText.slice(0, charIndex));
        timeoutId = setTimeout(typeNextChar, 42);
      } else {
        setIsTyping(false);
        // Pause for 4 seconds so user can read, then advance to next preset
        timeoutId = setTimeout(() => {
          setActivePresetIndex((prev) => (prev + 1) % CAMPAIGN_PRESETS.length);
        }, 4000);
      }
    };

    timeoutId = setTimeout(typeNextChar, 180);

    return () => clearTimeout(timeoutId);
  }, [activePresetIndex]);

  // Password strength calculation
  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "#E5E7EB" };
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { score: 1, label: "Weak", color: "#dc2626" };
    if (score <= 3) return { score: 2, label: "Medium", color: "#d97706" };
    return { score: 3, label: "Strong", color: "#16a34a" };
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    if (mode === "signup") {
      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }
      if (!agreedTerms) {
        setErrorMessage("Please accept the Terms of Service to continue.");
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === "login") {
        await login({ email: trimmedEmail, password });
      } else {
        await signup({
          email: trimmedEmail,
          password,
          full_name: fullName.trim() || undefined,
        });
      }
      const redirectTarget = searchParams.get("redirect") || "/dashboard";
      router.push(redirectTarget);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Authentication failed. Please check your credentials.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="auth-split-layout"
      style={{
        display: "flex",
        height: "100vh",
        maxHeight: "100vh",
        overflow: "hidden",
        fontFamily: "var(--font-family, system-ui, sans-serif)",
        background: "#0d1117",
      }}
    >
      {/* Left Pane: Auth Form Card (Centered, Strict Zero Scroll) */}
      <div
        className="auth-left-pane"
        style={{
          flex: "0 0 440px",
          maxWidth: "440px",
          height: "100vh",
          maxHeight: "100vh",
          overflow: "hidden",
          padding: "16px 28px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "#fff7f2",
          backgroundImage: "radial-gradient(rgba(220, 83, 9, 0.08) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
          boxSizing: "border-box",
        }}
      >
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 12,
            alignSelf: "flex-start",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "linear-gradient(135deg, #ea580c, #dc2626)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 12px rgba(234, 88, 12, 0.3)",
              flexShrink: 0,
            }}
          >
            <span style={{ color: "#fff", fontWeight: 900, fontSize: "1rem" }}>⚡</span>
          </div>
          <div>
            <span style={{ display: "block", fontFamily: "var(--font-heading)", fontSize: "1.1rem", fontWeight: 800, color: "#1d140e", lineHeight: 1.2 }}>
              PostPulse AI <span style={{ fontSize: "0.65rem", background: "rgba(245, 166, 35, 0.2)", color: "#b45309", padding: "1px 6px", borderRadius: 999, fontWeight: 700, marginLeft: 4 }}>v2.4</span>
            </span>
            <span style={{ display: "block", fontSize: "0.66rem", fontWeight: 600, color: "#8c7a6e", letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Autonomous Social Media Agent by Metrova
            </span>
          </div>
        </Link>

        {/* Form Card */}
        <div
          style={{
            width: "100%",
            maxWidth: 384,
            background: "#ffffff",
            border: "1px solid #f0dfd2",
            borderRadius: 16,
            boxShadow: "0 16px 40px rgba(120, 60, 20, 0.08)",
            padding: "1.2rem 1.4rem 1rem",
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "0.75rem" }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                background: "#fff1e6",
                border: "1px solid #f0dfd2",
                color: "#dc5309",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                flexShrink: 0,
              }}
            >
              {mode === "login" ? "🔑" : "✨"}
            </div>
            <div>
              <h1 style={{ fontFamily: "var(--font-heading)", fontSize: "1.25rem", fontWeight: 800, color: "#1d140e", margin: 0, lineHeight: 1.15 }}>
                {mode === "login" ? "Sign in to Studio" : "Create account"}
              </h1>
              <p style={{ fontSize: "0.74rem", color: "#8c7a6e", margin: "2px 0 0" }}>
                {mode === "login"
                  ? "Welcome back to your autonomous creative studio"
                  : "Start orchestrating social media with Metrova"}
              </p>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div
            style={{
              display: "flex",
              gap: 4,
              background: "#faf4ed",
              border: "1px solid #f0dfd2",
              borderRadius: 9999,
              padding: 3,
              marginBottom: "0.75rem",
            }}
          >
            <button
              type="button"
              style={{
                flex: 1,
                padding: "5px 10px",
                borderRadius: 9999,
                border: "none",
                background: mode === "login" ? "#ffffff" : "transparent",
                color: mode === "login" ? "#dc5309" : "#8c7a6e",
                fontWeight: 700,
                fontSize: "0.78rem",
                cursor: "pointer",
                boxShadow: mode === "login" ? "0 2px 6px rgba(120,60,20,0.08)" : "none",
                transition: "all 0.15s ease",
              }}
              onClick={() => {
                setErrorMessage(null);
                setMode("login");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              style={{
                flex: 1,
                padding: "5px 10px",
                borderRadius: 9999,
                border: "none",
                background: mode === "signup" ? "#ffffff" : "transparent",
                color: mode === "signup" ? "#dc5309" : "#8c7a6e",
                fontWeight: 700,
                fontSize: "0.78rem",
                cursor: "pointer",
                boxShadow: mode === "signup" ? "0 2px 6px rgba(120,60,20,0.08)" : "none",
                transition: "all 0.15s ease",
              }}
              onClick={() => {
                setErrorMessage(null);
                setMode("signup");
              }}
            >
              Create Account
            </button>
          </div>

          {errorMessage && (
            <div
              style={{
                background: "#fef2f2",
                borderLeft: "3px solid #dc2626",
                color: "#991b1b",
                borderRadius: 6,
                padding: "6px 10px",
                fontSize: "0.76rem",
                marginBottom: 8,
              }}
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {mode === "signup" && (
              <div style={{ marginBottom: "0.5rem" }}>
                <label style={{ display: "block", fontSize: "0.74rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={busy}
                  style={{
                    width: "100%",
                    height: 36,
                    padding: "0 10px",
                    background: "#faf4ed",
                    border: "1px solid #f0dfd2",
                    borderRadius: 8,
                    fontSize: "0.82rem",
                    color: "#1d140e",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
              </div>
            )}

            <div style={{ marginBottom: "0.5rem" }}>
              <label style={{ display: "block", fontSize: "0.74rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                Email Address
              </label>
              <input
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                style={{
                  width: "100%",
                  height: 36,
                  padding: "0 10px",
                  background: "#faf4ed",
                  border: "1px solid #f0dfd2",
                  borderRadius: 8,
                  fontSize: "0.82rem",
                  color: "#1d140e",
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
            </div>

            <div style={{ marginBottom: "0.5rem" }}>
              <label style={{ display: "block", fontSize: "0.74rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={mode === "login" ? "••••••••" : "At least 6 characters"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                  style={{
                    width: "100%",
                    height: 36,
                    padding: "0 36px 0 10px",
                    background: "#faf4ed",
                    border: "1px solid #f0dfd2",
                    borderRadius: 8,
                    fontSize: "0.82rem",
                    color: "#1d140e",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: 4,
                    top: "50%",
                    transform: "translateY(-50%)",
                    border: "none",
                    background: "transparent",
                    color: "#8c7a6e",
                    cursor: "pointer",
                    fontSize: "0.78rem",
                    padding: 4,
                  }}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {mode === "signup" && (
              <>
                <div style={{ marginBottom: "0.5rem" }}>
                  <label style={{ display: "block", fontSize: "0.74rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                    Confirm Password
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={busy}
                      style={{
                        width: "100%",
                        height: 36,
                        padding: "0 36px 0 10px",
                        background: "#faf4ed",
                        border: "1px solid #f0dfd2",
                        borderRadius: 8,
                        fontSize: "0.82rem",
                        color: "#1d140e",
                        boxSizing: "border-box",
                        outline: "none",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={{
                        position: "absolute",
                        right: 4,
                        top: "50%",
                        transform: "translateY(-50%)",
                        border: "none",
                        background: "transparent",
                        color: "#8c7a6e",
                        cursor: "pointer",
                        fontSize: "0.78rem",
                        padding: 4,
                      }}
                    >
                      {showConfirmPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: "0.5rem" }}>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 6, fontSize: "0.72rem", color: "#6f5f54", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      style={{ marginTop: 2 }}
                    />
                    <span>
                      I agree to the <strong>Terms of Service</strong> & <strong>Privacy Policy</strong>.
                    </span>
                  </label>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={busy || !email || !password || (mode === "signup" && (!confirmPassword || !agreedTerms))}
              style={{
                width: "100%",
                height: 38,
                border: "none",
                borderRadius: 9999,
                background: "linear-gradient(135deg, #ea580c, #dc2626)",
                color: "#ffffff",
                fontFamily: "inherit",
                fontSize: "0.86rem",
                fontWeight: 700,
                cursor: busy ? "wait" : "pointer",
                boxShadow: "0 4px 14px rgba(234, 88, 12, 0.3)",
                marginTop: 4,
                transition: "all 0.15s ease",
              }}
            >
              {busy ? "Authenticating..." : mode === "login" ? "Log In to Studio" : "Create Free Account"}
            </button>
          </form>

          {/* Footer links */}
          <div style={{ marginTop: "0.75rem", paddingTop: "0.65rem", borderTop: "1px solid #f0dfd2", display: "flex", flexDirection: "column", gap: 4, fontSize: "0.74rem" }}>
            {mode === "login" ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => alert("Password reset instructions will be sent to your email.")}
                  style={{ background: "none", border: "none", color: "#dc5309", cursor: "pointer", fontSize: "0.74rem", padding: 0, textDecoration: "underline" }}
                >
                  Forgot password?
                </button>
                <span style={{ color: "#8c7a6e" }}>
                  New here?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setMode("signup");
                    }}
                    style={{ background: "none", border: "none", color: "#dc5309", cursor: "pointer", fontWeight: 700, fontSize: "0.74rem", padding: 0, textDecoration: "underline" }}
                  >
                    Sign up free
                  </button>
                </span>
              </div>
            ) : (
              <div style={{ textAlign: "center", color: "#8c7a6e" }}>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setMode("login");
                  }}
                  style={{ background: "none", border: "none", color: "#dc5309", cursor: "pointer", fontWeight: 700, fontSize: "0.74rem", padding: 0, textDecoration: "underline" }}
                >
                  Log in
                </button>
              </div>
            )}

            <div style={{ textAlign: "center", marginTop: 2, fontSize: "0.68rem", color: "#a8998e" }}>
              A product of <strong style={{ color: "#1d140e" }}>METROVA</strong> • Autonomous Social Intelligence
            </div>
          </div>
        </div>
      </div>

      {/* Right Pane: Typewriter Search Bar & Tri-Card Stage (Strict Zero Scroll) */}
      <aside
        className="auth-right-pane"
        style={{
          flex: 1,
          position: "relative",
          height: "100vh",
          maxHeight: "100vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: "16px clamp(16px, 3vw, 36px)",
          color: "#fff2e8",
          background: "radial-gradient(circle at 75% 15%, rgba(234, 88, 12, 0.2) 0%, transparent 50%), #0d1117",
          borderLeft: "1px solid #1e293b",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 690,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          {/* Top Search Pill with Orange Offset Shadow & Typewriter */}
          <div className="auth-search-pill">
            <div className="auth-search-text">
              <span className="auth-search-cmd">{currentPreset.command}</span>
              <span>{displayedPrompt}</span>
              <span className="auth-cursor">|</span>
            </div>
            <button
              type="button"
              className="auth-search-generate-btn"
              onClick={() => {
                setActivePresetIndex((prev) => (prev + 1) % CAMPAIGN_PRESETS.length);
              }}
              title="Click to cycle next campaign showcase"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22 2L11 13" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M22 2L15 22L11 13L2 9L22 2Z" fill="#ffffff" />
              </svg>
              <span>Generate</span>
            </button>
          </div>

          {/* Sub Checklist with Green Checks */}
          <div className="auth-checkmarks-row">
            <div className="auth-checkmark-item">
              <span className="auth-checkmark-icon">✓</span>
              <span>Caption</span>
            </div>
            <div className="auth-checkmark-item">
              <span className="auth-checkmark-icon">✓</span>
              <span>Hashtags</span>
            </div>
            <div className="auth-checkmark-item">
              <span className="auth-checkmark-icon">✓</span>
              <span>Image</span>
            </div>
            <div className="auth-checkmark-item">
              <span className="auth-checkmark-icon">✓</span>
              <span>Your logo</span>
            </div>
          </div>

          {/* Try Pills Row */}
          <div className="auth-try-row">
            <span className="auth-try-label">Try:</span>
            {CAMPAIGN_PRESETS.map((preset, idx) => (
              <button
                key={preset.id}
                type="button"
                className={`auth-try-pill-btn ${activePresetIndex === idx ? "active" : ""}`}
                onClick={() => setActivePresetIndex(idx)}
              >
                {preset.tagLabel}
              </button>
            ))}
          </div>

          {/* The Tri-Card Showcase Stage */}
          <div className="auth-tri-stage" key={activePresetIndex}>
            {/* Left Card: LinkedIn (Tilted) */}
            <div className="auth-showcase-card auth-card-linkedin">
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px 4px" }}>
                <LinkedInIcon size={14} />
                <span style={{ fontWeight: 800, fontSize: "0.74rem", color: "#0A66C2" }}>LinkedIn</span>
              </div>
              <p
                style={{
                  margin: "0 10px 8px",
                  fontSize: "0.68rem",
                  lineHeight: 1.35,
                  color: "#334155",
                  minHeight: 46,
                }}
              >
                {currentPreset.linkedin.headline}
              </p>
              <div style={{ position: "relative", width: "100%", height: 110, background: "#1e293b", overflow: "hidden" }}>
                <img
                  src={currentPreset.linkedin.image}
                  alt="LinkedIn visual"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png";
                  }}
                />
                <div className="auth-logo-badge">YOUR LOGO</div>
              </div>
            </div>

            {/* Center Card: Instagram (Elevated & Straight) */}
            <div className="auth-showcase-card auth-card-instagram">
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px 6px" }}>
                <InstagramIcon size={16} />
                <span style={{ fontWeight: 800, fontSize: "0.78rem", color: "#d6249f" }}>Instagram</span>
              </div>
              <div style={{ position: "relative", width: "100%", height: 155, background: "#0f172a", overflow: "hidden" }}>
                <img
                  src={currentPreset.instagram.image}
                  alt="Instagram visual"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/images/festive_user_ref.jpg";
                  }}
                />
                <div className="auth-logo-badge">YOUR LOGO</div>
                <div
                  style={{
                    position: "absolute",
                    bottom: 8,
                    left: 10,
                    right: 10,
                    color: "#ffffff",
                    textShadow: "0 2px 8px rgba(0,0,0,0.85)",
                  }}
                >
                  <div style={{ fontSize: "0.55rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.9)" }}>
                    {currentPreset.instagram.overlayTag}
                  </div>
                  <div style={{ fontSize: "0.95rem", fontWeight: 800, lineHeight: 1.15 }}>
                    {currentPreset.instagram.overlayTitle}
                  </div>
                </div>
              </div>
              <div style={{ padding: "8px 12px 10px" }}>
                <p style={{ margin: 0, fontSize: "0.68rem", color: "#334155", lineHeight: 1.35 }}>
                  <strong style={{ color: "#0f172a", marginRight: 4 }}>{currentPreset.instagram.author}</strong>
                  {currentPreset.instagram.caption}
                </p>
                <div style={{ fontSize: "0.64rem", fontWeight: 600, color: "#0284c7", marginTop: 4 }}>
                  {currentPreset.instagram.tags}
                </div>
              </div>
            </div>

            {/* Right Card: Facebook / Telegram (Tilted) */}
            <div className="auth-showcase-card auth-card-facebook">
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px 4px" }}>
                {currentPreset.facebook.network === "Facebook" ? (
                  <FacebookIcon size={14} />
                ) : (
                  <TelegramIcon size={14} />
                )}
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: "0.74rem",
                    color: currentPreset.facebook.network === "Facebook" ? "#1877F2" : "#24A1DE",
                  }}
                >
                  {currentPreset.facebook.network}
                </span>
              </div>
              <p
                style={{
                  margin: "0 10px 10px",
                  fontSize: "0.68rem",
                  lineHeight: 1.35,
                  color: "#334155",
                  minHeight: 46,
                }}
              >
                {currentPreset.facebook.text}
              </p>
              <div style={{ padding: "0 10px 10px" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    color: "#047857",
                    borderRadius: 9999,
                    padding: "3px 8px",
                    fontSize: "0.62rem",
                    fontWeight: 700,
                  }}
                >
                  <span>🛡️</span>
                  <span>{currentPreset.facebook.status}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Platform Logos Bar with Official Icons */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              marginTop: 6,
              background: "rgba(15, 23, 42, 0.6)",
              border: "1px solid #1e293b",
              borderRadius: 9999,
              padding: "4px 14px",
            }}
          >
            <span style={{ fontSize: "0.68rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Native Formats:
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <LinkedInIcon size={14} />
              <span style={{ fontSize: "0.72rem", color: "#cbd5e1", fontWeight: 700 }}>LinkedIn</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <InstagramIcon size={14} />
              <span style={{ fontSize: "0.72rem", color: "#cbd5e1", fontWeight: 700 }}>Instagram</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <FacebookIcon size={14} />
              <span style={{ fontSize: "0.72rem", color: "#cbd5e1", fontWeight: 700 }}>Facebook</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <TelegramIcon size={14} />
              <span style={{ fontSize: "0.72rem", color: "#cbd5e1", fontWeight: 700 }}>Telegram</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
