"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import { ZorvynMarkSVG } from "./BrandLogo";
import {
  LinkedInGlyph,
  InstagramGlyph,
  FacebookGlyph,
  TwitterXGlyph,
  Heart,
  MessageCircle,
  Send,
  Repeat,
  ThumbsUp,
  Bookmark,
  MoreHorizontal,
  Globe,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  Activity,
  Clock,
  TrendingUp,
  Wand2,
} from "./Icons";

interface AvirAuthSplitProps {
  initialMode?: "login" | "signup";
}

interface CampaignPreset {
  id: string;
  tagLabel: string;
  command: string;
  prompt: string;
  metricScore: string;
  tone: string;
  visualImpact: string;
  linkedin: {
    headline: string;
    image: string;
    reactions: string;
    comments: string;
  };
  instagram: {
    overlayTag: string;
    overlayTitle: string;
    image: string;
    author: string;
    caption: string;
    tags: string;
    likes: string;
  };
  facebook: {
    headline: string;
    image: string;
    cta: string;
    reactions: string;
    shares: string;
  };
}

const CAMPAIGN_PRESETS: CampaignPreset[] = [
  {
    id: "thanksgiving",
    tagLabel: "Thanksgiving gratitude",
    command: "/festive",
    prompt: "Prestigious luxury commercial Thanksgiving brand appreciation visual, elegant warm metallic gold script headline typography 'Grateful For Our Journey Together', warm autumn harvest aesthetic with glowing candlelight, rustic mahogany studio table, delicate organic maple leaves, soft golden hour rim illumination, Hasselblad 100MP commercial studio photography, 8k resolution",
    metricScore: "99.4%",
    tone: "Prestigious Gratitude",
    visualImpact: "98/100",
    linkedin: {
      headline:
        "This Thanksgiving, a humble thank you to the global clients and partners who build with Zorvyn AI every single day. Here is what gratitude in enterprise looks like.",
      image: "/images/thanksgiving_verified.png",
      reactions: "612",
      comments: "44",
    },
    instagram: {
      overlayTag: "SEASON'S GREETINGS",
      overlayTitle: "Grateful For Our Journey Together",
      image: "/images/thanksgiving_verified.png",
      author: "zorvyn.ai",
      caption:
        "Grateful today and every single day for this incredible community! ✨ To our clients, partners, and creators worldwide — thank you for trusting Zorvyn AI to power your creative vision.",
      tags: "#Thanksgiving2026 #GratefulHeart #CustomerAppreciation #ZorvynAI",
      likes: "1,492",
    },
    facebook: {
      headline:
        "Wishing our worldwide community of creators a warm, luminous, and blessed Thanksgiving season. Thank you for shaping the future with us.",
      image: "/images/thanksgiving_verified.png",
      cta: "Read Message",
      reactions: "1.8K",
      shares: "76",
    },
  },
  {
    id: "diwali",
    tagLabel: "Diwali festive offer",
    command: "/festive",
    prompt: "Luxury Diwali celebration visual, glowing brass diyas, warm golden illumination, artisanal confectionery hampers, delicate marigold blossoms, 8K ultra realism, commercial studio art direction",
    metricScore: "99.8%",
    tone: "Festive & Radiant",
    visualImpact: "99/100",
    linkedin: {
      headline:
        "This festive season, celebrate craftsmanship and light. Warmest Diwali wishes to our global partners, customers, and team members across the globe.",
      image: "/images/diwali_festival_special.png",
      reactions: "740",
      comments: "58",
    },
    instagram: {
      overlayTag: "FESTIVE CELEBRATION",
      overlayTitle: "Happy Diwali • Lights & Joy",
      image: "/images/diwali_festival_special.png",
      author: "zorvyn.ai",
      caption:
        "Light up your festive moments with handcrafted artisan brews & festive confectionery. Special holiday gift boxes now shipping worldwide. 🪔✨",
      tags: "#HappyDiwali #FestivalOfLights #Diwali2026 #ArtisanCraft #ZorvynAI",
      likes: "2,840",
    },
    facebook: {
      headline:
        "Celebrate the Festival of Lights with our special festive collection. Enjoy complimentary worldwide priority shipping all week! 🪔",
      image: "/images/diwali_festival_special.png",
      cta: "Explore Gift Boxes",
      reactions: "2.3K",
      shares: "128",
    },
  },
  {
    id: "hiring",
    tagLabel: "AI Engineer, Bangalore",
    command: "/hiring",
    prompt: "Ultra-modern Bangalore AI engineering lab, floor-to-ceiling glass architecture, glowing holographic neural network blueprints, sleek titanium workstations, cinematic volumetric lighting, 8k commercial photography",
    metricScore: "98.9%",
    tone: "Visionary Tech",
    visualImpact: "97/100",
    linkedin: {
      headline:
        "We're expanding our Autonomous AI Core Team in Bangalore! We are hiring Senior AI Engineers & Research Scientists to build multi-agent generative systems.",
      image: "/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png",
      reactions: "895",
      comments: "112",
    },
    instagram: {
      overlayTag: "WE ARE HIRING",
      overlayTitle: "Senior AI Engineer • Bangalore",
      image: "/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png",
      author: "zorvyn.careers",
      caption:
        "Ready to build the future of agentic AI? We are hiring Senior AI Engineers in Bangalore. Work with SOTA diffusion models, autonomous swarms, and massive scale.",
      tags: "#AIEngineer #BangaloreTech #GenAI #TechCareers #Bengaluru",
      likes: "1,980",
    },
    facebook: {
      headline:
        "Join the team shaping autonomous social media intelligence. Our Bangalore R&D center is hiring top-tier AI Engineers and Research Scientists.",
      image: "/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png",
      cta: "Apply for Role",
      reactions: "1.2K",
      shares: "88",
    },
  },
  {
    id: "billboard",
    tagLabel: "3D Billboard, Times Sq",
    command: "/billboard",
    prompt: "3D anamorphic curved digital billboard screen in Times Square, hyper-realistic depth illusions, vibrant twilight reflections, cinematic crowd perspective, commercial broadcast grade 8K",
    metricScore: "99.2%",
    tone: "Iconic & Immersive",
    visualImpact: "98/100",
    linkedin: {
      headline:
        "Traditional billboards are flat. Next-generation 3D anamorphic curved screens achieve 4.8x higher dwell time. Here is our Times Square deployment.",
      image: "/images/2c7212441a2f48119627f20a2869aaba.png",
      reactions: "1,240",
      comments: "96",
    },
    instagram: {
      overlayTag: "IMMERSIVE 3D DISPLAY",
      overlayTitle: "Live in Times Square",
      image: "/images/2c7212441a2f48119627f20a2869aaba.png",
      author: "zorvyn.studios",
      caption:
        "Stop the scroll in real life. Our 3D curved digital billboard is now live in Times Square & Shibuya. Real-time generative diffusion in public spaces.",
      tags: "#3DBillboard #OOH #DigitalBillboard #TimesSquare #NYC",
      likes: "4,620",
    },
    facebook: {
      headline:
        "Witness the future of physical advertising. Our 3D anamorphic digital screen campaign went live today in Times Square NYC!",
      image: "/images/2c7212441a2f48119627f20a2869aaba.png",
      cta: "Watch 4K Case Study",
      reactions: "3.4K",
      shares: "210",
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
  const [activePresetIndex, setActivePresetIndex] = useState(0); // Defaults to Thanksgiving gratitude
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
        timeoutId = setTimeout(typeNextChar, 38);
      } else {
        setIsTyping(false);
        // Pause for 4.5 seconds so user can read, then advance to next preset
        timeoutId = setTimeout(() => {
          setActivePresetIndex((prev) => (prev + 1) % CAMPAIGN_PRESETS.length);
        }, 4500);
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
    <div className="auth-split-layout">
      {/* Left Pane: Auth Form Card */}
      <div className="auth-left-pane">
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
            alignSelf: "flex-start",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <ZorvynMarkSVG size={40} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, lineHeight: 1 }}>
              <span
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: "1.45rem",
                  fontWeight: 700,
                  color: "#14141A",
                  letterSpacing: "-0.5px",
                }}
              >
                Zorvyn
              </span>
              <span
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "#14141A",
                  background: "#F97316",
                  padding: "2px 7px",
                  borderRadius: "6px",
                }}
              >
                AI
              </span>
            </div>
            <span
              style={{
                fontSize: "10px",
                letterSpacing: "2.5px",
                color: "#5B5B66",
                fontWeight: 600,
                marginTop: 4,
                textTransform: "uppercase",
              }}
            >
              SOCIAL MEDIA AGENT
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
            padding: "1.15rem 1.35rem 0.95rem",
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "0.65rem" }}>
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
              {mode === "login" ? <ShieldCheck size={16} /> : <Sparkles size={16} />}
            </div>
            <div>
              <h1
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: "1.22rem",
                  fontWeight: 800,
                  color: "#1d140e",
                  margin: 0,
                  lineHeight: 1.15,
                }}
              >
                {mode === "login" ? "Sign in to Studio" : "Create account"}
              </h1>
              <p style={{ fontSize: "0.72rem", color: "#8c7a6e", margin: "2px 0 0" }}>
                {mode === "login"
                  ? "Access your autonomous multi-platform workspace"
                  : "Start orchestrating social media campaigns with Zorvyn AI"}
              </p>
            </div>
          </div>

          {/* Quick Demo Credentials Pill Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              marginBottom: 8,
              background: "#faf4ed",
              border: "1px solid #f0dfd2",
              borderRadius: 8,
              padding: "4px 8px",
            }}
          >
            <span style={{ fontSize: "0.68rem", color: "#8c7a6e", fontWeight: 700 }}>Demo:</span>
            <button
              type="button"
              className="avir-auth-demo-pill"
              onClick={() => {
                setEmail("ashishpimple94@gmail.com");
                setPassword("admin123");
                setMode("login");
              }}
              style={{
                background: "#ffffff",
                border: "1px solid #fed7aa",
                borderRadius: 9999,
                padding: "2px 8px",
                fontSize: "0.68rem",
                color: "#ea580c",
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(234, 88, 12, 0.1)",
              }}
              title="Auto-fill verified Admin account credentials"
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <ShieldCheck size={12} /> Admin
              </span>
            </button>
            <button
              type="button"
              className="avir-auth-demo-pill"
              onClick={() => {
                setEmail("creator@zorvyn.ai");
                setPassword("creator123");
                setMode("login");
              }}
              style={{
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 9999,
                padding: "2px 8px",
                fontSize: "0.68rem",
                color: "#334155",
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
              title="Auto-fill verified Creator account credentials"
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Wand2 size={12} /> Creator
              </span>
            </button>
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
              marginBottom: "0.65rem",
            }}
          >
            <button
              type="button"
              style={{
                flex: 1,
                padding: "4px 10px",
                borderRadius: 9999,
                border: "none",
                background: mode === "login" ? "#ffffff" : "transparent",
                color: mode === "login" ? "#dc5309" : "#8c7a6e",
                fontWeight: 700,
                fontSize: "0.76rem",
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
                padding: "4px 10px",
                borderRadius: 9999,
                border: "none",
                background: mode === "signup" ? "#ffffff" : "transparent",
                color: mode === "signup" ? "#dc5309" : "#8c7a6e",
                fontWeight: 700,
                fontSize: "0.76rem",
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
                padding: "5px 9px",
                fontSize: "0.74rem",
                marginBottom: 6,
              }}
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {mode === "signup" && (
              <div style={{ marginBottom: "0.45rem" }}>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  className="avir-auth-input"
                  placeholder="e.g. Alex Morgan"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={busy}
                  style={{
                    width: "100%",
                    height: 34,
                    padding: "0 10px",
                    background: "#faf4ed",
                    border: "1px solid #f0dfd2",
                    borderRadius: 8,
                    fontSize: "0.8rem",
                    color: "#1d140e",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
              </div>
            )}

            <div style={{ marginBottom: "0.45rem" }}>
              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                Email Address
              </label>
              <input
                type="email"
                className="avir-auth-input"
                placeholder="name@company.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                style={{
                  width: "100%",
                  height: 34,
                  padding: "0 10px",
                  background: "#faf4ed",
                  border: "1px solid #f0dfd2",
                  borderRadius: 8,
                  fontSize: "0.8rem",
                  color: "#1d140e",
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
            </div>

            <div style={{ marginBottom: "0.45rem" }}>
              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  className="avir-auth-input"
                  placeholder={mode === "login" ? "••••••••" : "At least 6 characters"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                  style={{
                    width: "100%",
                    height: 34,
                    padding: "0 36px 0 10px",
                    background: "#faf4ed",
                    border: "1px solid #f0dfd2",
                    borderRadius: 8,
                    fontSize: "0.8rem",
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
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 6,
                  }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {mode === "signup" && (
              <>
                <div style={{ marginBottom: "0.45rem" }}>
                  <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#292524", marginBottom: 2 }}>
                    Confirm Password
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      className="avir-auth-input"
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={busy}
                      style={{
                        width: "100%",
                        height: 34,
                        padding: "0 36px 0 10px",
                        background: "#faf4ed",
                        border: "1px solid #f0dfd2",
                        borderRadius: 8,
                        fontSize: "0.8rem",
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
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 6,
                      }}
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: "0.45rem" }}>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 6, fontSize: "0.7rem", color: "#6f5f54", cursor: "pointer" }}>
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
              className="avir-auth-submit-btn"
              disabled={busy || !email || !password || (mode === "signup" && (!confirmPassword || !agreedTerms))}
              style={{
                width: "100%",
                height: 36,
                border: "none",
                borderRadius: 9999,
                background: "linear-gradient(135deg, #ea580c, #dc2626)",
                color: "#ffffff",
                fontFamily: "inherit",
                fontSize: "0.84rem",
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
          <div
            style={{
              marginTop: "0.65rem",
              paddingTop: "0.55rem",
              borderTop: "1px solid #f0dfd2",
              display: "flex",
              flexDirection: "column",
              gap: 4,
              fontSize: "0.72rem",
            }}
          >
            {mode === "login" ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => alert("Password reset instructions will be sent to your email.")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#dc5309",
                    cursor: "pointer",
                    fontSize: "0.72rem",
                    padding: 0,
                    textDecoration: "underline",
                  }}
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
                    style={{
                      background: "none",
                      border: "none",
                      color: "#dc5309",
                      cursor: "pointer",
                      fontWeight: 700,
                      fontSize: "0.72rem",
                      padding: 0,
                      textDecoration: "underline",
                    }}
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
                  style={{
                    background: "none",
                    border: "none",
                    color: "#dc5309",
                    cursor: "pointer",
                    fontWeight: 700,
                    fontSize: "0.72rem",
                    padding: 0,
                    textDecoration: "underline",
                  }}
                >
                  Log in
                </button>
              </div>
            )}

            <div style={{ textAlign: "center", marginTop: 2, fontSize: "0.66rem", color: "#a8998e" }}>
              Enterprise Autonomous Social Intelligence • 8K AI Creative Suite
            </div>
          </div>
        </div>
      </div>

      {/* Right Pane: Hero Studio Showcase with Authentic Platform Mockups & Animations */}
      <aside className="auth-right-pane">
        <div
          style={{
            width: "100%",
            maxWidth: 710,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          {/* Top Search Pill with Orange Offset Shadow & Typewriter Prompt */}
          <div className="auth-search-pill">
            <div className="auth-search-text">
              <span className="auth-search-cmd">{currentPreset.command}</span>
              <span>{displayedPrompt}</span>
              <span className="auth-cursor" style={{ animation: "cursorBlink 1s infinite" }}>|</span>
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
              <span>8K Visual</span>
            </div>
            <div className="auth-checkmark-item">
              <span className="auth-checkmark-icon">✓</span>
              <span>Your Logo</span>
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

          {/* The Tri-Card Showcase Stage with Ambient Glow & Floating Telemetry Badges */}
          <div className="auth-stage-wrapper">
            <div className="auth-ambient-glow" />

            {/* Floating Telemetry Badges */}
            <div className="auth-telemetry-badge auth-badge-top-left">
              <span className="auth-status-dot-pulse" />
              <span>Zorvyn AI · Studio Engine</span>
            </div>
            <div className="auth-telemetry-badge auth-badge-top-right">
              <Sparkles size={11} color="#fbbf24" />
              <span>Phase One 150MP Realism</span>
            </div>
            <div className="auth-telemetry-badge auth-badge-bottom-left">
              <Activity size={12} color="#38bdf8" />
              <span>{currentPreset.metricScore} Readability · Typo-Free</span>
            </div>
            <div className="auth-telemetry-badge auth-badge-bottom-right">
              <ShieldCheck size={12} color="#c084fc" />
              <span>Zero Watermarks · Brand-Safe</span>
            </div>

            {/* Tri-Stage Container */}
            <div className="auth-tri-stage" key={activePresetIndex}>
              {/* Left Card: Authentic LinkedIn Post Preview */}
              <div className="auth-showcase-card auth-card-linkedin">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "7px 9px 5px",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 4,
                        background: "#0A66C2",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontWeight: 800,
                        fontSize: "0.68rem",
                      }}
                    >
                      P
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                        <span style={{ fontWeight: 800, fontSize: "0.68rem", color: "#0f172a", lineHeight: 1.1 }}>
                          Zorvyn AI
                        </span>
                        <span style={{ fontSize: "0.58rem", color: "#64748b" }}>• 1st</span>
                      </div>
                      <div style={{ fontSize: "0.55rem", color: "#64748b", display: "flex", alignItems: "center", gap: 2 }}>
                        <span>Promoted</span>
                        <Globe size={9} color="#94a3b8" />
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span
                      style={{
                        fontSize: "0.58rem",
                        fontWeight: 700,
                        color: "#0A66C2",
                        border: "1px solid #bfdbfe",
                        borderRadius: 9999,
                        padding: "1px 6px",
                      }}
                    >
                      + Follow
                    </span>
                    <MoreHorizontal size={13} color="#94a3b8" />
                  </div>
                </div>

                <p style={{ margin: "5px 9px 6px", fontSize: "0.62rem", lineHeight: 1.35, color: "#334155", minHeight: 38 }}>
                  {currentPreset.linkedin.headline}
                </p>

                <div style={{ position: "relative", width: "100%", height: 108, background: "#1e293b", overflow: "hidden" }}>
                  <img
                    src={currentPreset.linkedin.image}
                    alt="LinkedIn campaign visual"
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/images/thanksgiving_verified.png";
                    }}
                  />
                  <div className="auth-logo-badge">ZORVYN</div>
                </div>

                <div
                  style={{
                    padding: "4px 8px 3px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    fontSize: "0.58rem",
                    color: "#64748b",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                    <span>👍 👏 ❤️</span>
                    <span style={{ fontWeight: 700 }}>{currentPreset.linkedin.reactions}</span>
                  </div>
                  <span>{currentPreset.linkedin.comments} comments</span>
                </div>

                <div style={{ padding: "4px 6px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.58rem", color: "#475569", fontWeight: 700 }}>
                    <ThumbsUp size={11} color="#64748b" />
                    <span>Like</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.58rem", color: "#475569", fontWeight: 700 }}>
                    <MessageCircle size={11} color="#64748b" />
                    <span>Comment</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.58rem", color: "#475569", fontWeight: 700 }}>
                    <Repeat size={11} color="#64748b" />
                    <span>Repost</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.58rem", color: "#475569", fontWeight: 700 }}>
                    <Send size={11} color="#64748b" />
                    <span>Send</span>
                  </div>
                </div>
              </div>

              {/* Center Card: Authentic Instagram Feed Preview */}
              <div className="auth-showcase-card auth-card-instagram">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px 6px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: "50%",
                        background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
                        padding: 1.5,
                        boxSizing: "border-box",
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: "50%",
                          background: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <span style={{ fontSize: "0.62rem", fontWeight: 800, color: "#1d140e" }}>M</span>
                      </div>
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ fontWeight: 800, fontSize: "0.72rem", color: "#0f172a" }}>
                          {currentPreset.instagram.author}
                        </span>
                        <span style={{ color: "#38bdf8", fontSize: "0.65rem", fontWeight: 900 }}>✓</span>
                      </div>
                      <span style={{ fontSize: "0.56rem", color: "#64748b", display: "block", lineHeight: 1.1 }}>
                        Sponsored • Original audio
                      </span>
                    </div>
                  </div>
                  <MoreHorizontal size={14} color="#64748b" />
                </div>

                <div style={{ position: "relative", width: "100%", height: 160, background: "#0f172a", overflow: "hidden" }}>
                  <img
                    src={currentPreset.instagram.image}
                    alt="Instagram visual"
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/images/thanksgiving_verified.png";
                    }}
                  />
                  <div className="auth-logo-badge">ZORVYN</div>
                  <div
                    style={{
                      position: "absolute",
                      bottom: 6,
                      left: 8,
                      right: 8,
                      color: "#ffffff",
                      textShadow: "0 2px 8px rgba(0,0,0,0.9)",
                      background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%)",
                      padding: "12px 6px 4px",
                    }}
                  >
                    <div style={{ fontSize: "0.52rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#f97316" }}>
                      {currentPreset.instagram.overlayTag}
                    </div>
                    <div style={{ fontSize: "0.82rem", fontWeight: 800, lineHeight: 1.15 }}>
                      {currentPreset.instagram.overlayTitle}
                    </div>
                  </div>
                </div>

                <div style={{ padding: "6px 10px 4px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Heart size={16} color="#e11d48" fill="#e11d48" />
                    <MessageCircle size={16} color="#0f172a" />
                    <Send size={15} color="#0f172a" />
                  </div>
                  <Bookmark size={16} color="#0f172a" />
                </div>

                <div style={{ padding: "0 10px 7px" }}>
                  <div style={{ fontSize: "0.64rem", fontWeight: 800, color: "#0f172a", marginBottom: 2 }}>
                    {currentPreset.instagram.likes} likes
                  </div>
                  <p style={{ margin: 0, fontSize: "0.62rem", color: "#334155", lineHeight: 1.3 }}>
                    <strong style={{ color: "#0f172a", marginRight: 4 }}>{currentPreset.instagram.author}</strong>
                    {currentPreset.instagram.caption}
                  </p>
                  <div style={{ fontSize: "0.58rem", fontWeight: 600, color: "#0284c7", marginTop: 2 }}>
                    {currentPreset.instagram.tags}
                  </div>
                  <div style={{ fontSize: "0.54rem", color: "#94a3b8", marginTop: 3 }}>
                    View all 148 comments • 2 HOURS AGO
                  </div>
                </div>
              </div>

              {/* Right Card: Authentic Facebook Post Preview */}
              <div className="auth-showcase-card auth-card-facebook">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "7px 9px 5px",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: "#1877F2",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontWeight: 800,
                        fontSize: "0.68rem",
                      }}
                    >
                      M
                    </div>
                    <div>
                      <span style={{ fontWeight: 800, fontSize: "0.68rem", color: "#0f172a", display: "block", lineHeight: 1.1 }}>
                        Zorvyn AI
                      </span>
                      <div style={{ fontSize: "0.55rem", color: "#64748b", display: "flex", alignItems: "center", gap: 2 }}>
                        <span>Sponsored</span>
                        <Globe size={9} color="#94a3b8" />
                      </div>
                    </div>
                  </div>
                  <MoreHorizontal size={13} color="#94a3b8" />
                </div>

                <p style={{ margin: "5px 9px 6px", fontSize: "0.62rem", lineHeight: 1.35, color: "#334155", minHeight: 38 }}>
                  {currentPreset.facebook.headline}
                </p>

                <div style={{ position: "relative", width: "100%", height: 108, background: "#1e293b", overflow: "hidden" }}>
                  <img
                    src={currentPreset.facebook.image}
                    alt="Facebook campaign visual"
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/images/thanksgiving_verified.png";
                    }}
                  />
                  <div className="auth-logo-badge">ZORVYN</div>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "4px 8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "0.52rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}>
                      ZORVYN.AI
                    </span>
                    <span style={{ fontSize: "0.6rem", fontWeight: 700, color: "#0f172a" }}>
                      Autonomous AI Creative
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "0.58rem",
                      fontWeight: 700,
                      color: "#1877F2",
                      background: "#eff6ff",
                      border: "1px solid #bfdbfe",
                      borderRadius: 4,
                      padding: "1px 5px",
                    }}
                  >
                    Learn More
                  </span>
                </div>

                <div
                  style={{
                    padding: "4px 8px 3px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "0.58rem",
                    color: "#64748b",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                    <span>👍 ❤️</span>
                    <span style={{ fontWeight: 700 }}>{currentPreset.facebook.reactions}</span>
                  </div>
                  <span>{currentPreset.facebook.shares} shares</span>
                </div>

                <div
                  style={{
                    padding: "3px 8px 5px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderTop: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.58rem", color: "#475569", fontWeight: 700 }}>
                    <ThumbsUp size={11} color="#64748b" />
                    <span>Like</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.58rem", color: "#475569", fontWeight: 700 }}>
                    <MessageCircle size={11} color="#64748b" />
                    <span>Comment</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.58rem", color: "#475569", fontWeight: 700 }}>
                    <Send size={11} color="#64748b" />
                    <span>Share</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Graphical Telemetry Metrics Bar */}
          <div className="auth-telemetry-metrics-bar">
            <div className="auth-metric-item">
              <span className="auth-metric-icon"><TrendingUp size={14} color="#f97316" /></span>
              <span className="auth-metric-label">VISUAL IMPACT</span>
              <span className="auth-metric-val">{currentPreset.visualImpact}</span>
            </div>
            <div className="auth-metric-item">
              <span className="auth-metric-icon"><Activity size={14} color="#38bdf8" /></span>
              <span className="auth-metric-label">TONE MATCH</span>
              <span className="auth-metric-val">{currentPreset.tone}</span>
            </div>
            <div className="auth-metric-item">
              <span className="auth-metric-icon"><Sparkles size={14} color="#fbbf24" /></span>
              <span className="auth-metric-label">READABILITY</span>
              <span className="auth-metric-val">{currentPreset.metricScore}</span>
            </div>
            <div className="auth-metric-item">
              <span className="auth-metric-icon"><Clock size={14} color="#a855f7" /></span>
              <span className="auth-metric-label">PEAK POST</span>
              <span className="auth-metric-val">6:30 PM Today</span>
            </div>
          </div>

          {/* Native Social Formats Bar with Official Vector Icons */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              marginTop: 4,
              background: "rgba(15, 23, 42, 0.65)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 9999,
              padding: "4px 14px",
            }}
          >
            <span style={{ fontSize: "0.66rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Native Formats:
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <InstagramGlyph size={14} />
              <span style={{ fontSize: "0.7rem", color: "#cbd5e1", fontWeight: 700 }}>Instagram (1:1 · 4:5 · 9:16)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <LinkedInGlyph size={14} />
              <span style={{ fontSize: "0.7rem", color: "#cbd5e1", fontWeight: 700 }}>LinkedIn (1:1 · 16:9)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <FacebookGlyph size={14} />
              <span style={{ fontSize: "0.7rem", color: "#cbd5e1", fontWeight: 700 }}>Facebook (1:1 · 16:9)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <TwitterXGlyph size={13} color="#94a3b8" />
              <span style={{ fontSize: "0.7rem", color: "#cbd5e1", fontWeight: 700 }}>X (16:9)</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
