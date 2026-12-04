"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import { PostPulseMarkSVG } from "./BrandLogo";

export function AuthModal() {
  const {
    isAuthModalOpen,
    authModalTab,
    closeAuthModal,
    setAuthModalTab,
    login,
    signup,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  // Reset form states on tab change or open
  useEffect(() => {
    if (isAuthModalOpen) {
      setErrorMessage(null);
      setPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        firstInputRef.current?.focus();
      }, 50);
    }
  }, [isAuthModalOpen, authModalTab]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAuthModalOpen) {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  // Password strength calculation
  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "#E5E7EB" };
    let score = 0;
    if (password.length >= 10) score += 1;
    if (password.length >= 14) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { score: 1, label: "Weak", color: "#dc2626" };
    if (score <= 3) return { score: 2, label: "Medium", color: "#d97706" };
    return { score: 3, label: "Strong", color: "#16a34a" };
  }, [password]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (authModalTab === "signup") {
      if (password.length < 10 || password.length > 128) {
        setErrorMessage("Use a password between 10 and 128 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      if (authModalTab === "login") {
        await login({ email: email.trim(), password });
      } else {
        await signup({
          email: email.trim(),
          password,
          full_name: fullName.trim() || undefined,
        });
        window.location.assign("/onboarding");
      }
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
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="modal-container auth-card" ref={modalRef} style={{ maxWidth: 440 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <PostPulseMarkSVG size={32} />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, lineHeight: 1 }}>
                <span
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 700,
                    fontSize: 16,
                    color: "var(--ink)",
                    letterSpacing: "-0.5px",
                  }}
                >
                  Zorvyn
                </span>
                <span
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 700,
                    fontSize: 10,
                    color: "#14141A",
                    background: "#F97316",
                    padding: "2px 5px",
                    borderRadius: 4,
                  }}
                >
                  AI
                </span>
              </div>
              <span className="brand-tagline" style={{ display: "block", fontSize: 9, letterSpacing: "1.5px", color: "#5B5B66", textTransform: "uppercase", marginTop: 2 }}>
                Social Media Agent
              </span>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={closeAuthModal}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <div className="auth-card-header" style={{ marginBottom: 16 }}>
          <div className="card-icon-circle" aria-hidden="true">
            {authModalTab === "login" ? "🔑" : "✨"}
          </div>
          <div>
            <h2 id="auth-modal-title" className="auth-heading" style={{ fontSize: "1.4rem" }}>
              {authModalTab === "login" ? "Sign in" : "Create account"}
            </h2>
            <p className="auth-subheading">
              {authModalTab === "login"
                ? "Welcome back to Zorvyn AI"
                : "Join Zorvyn AI Social Media Studio"}
            </p>
          </div>
        </div>

        {/* Tab switchers */}
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={authModalTab === "login"}
            className={`auth-tab ${authModalTab === "login" ? "active" : ""}`}
            onClick={() => {
              setErrorMessage(null);
              setAuthModalTab("login");
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authModalTab === "signup"}
            className={`auth-tab ${authModalTab === "signup" ? "active" : ""}`}
            onClick={() => {
              setErrorMessage(null);
              setAuthModalTab("signup");
            }}
          >
            Create Account
          </button>
        </div>

        {errorMessage && (
          <div className="alert-inline alert-inline-danger" role="alert" style={{ marginBottom: 14 }}>
            <span style={{ fontWeight: 700 }}>Notice:</span> {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {authModalTab === "signup" && (
            <div className="auth-form-group">
              <label className="auth-form-label" htmlFor="modal-fullname">
                Full Name
              </label>
              <input
                id="modal-fullname"
                type="text"
                className="auth-form-input"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Morgan"
                disabled={busy}
              />
            </div>
          )}

          <div className="auth-form-group">
            <label className="auth-form-label" htmlFor="modal-email">
              Email
            </label>
            <input
              id="modal-email"
              ref={firstInputRef}
              type="email"
              className="auth-form-input"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@email.com"
              disabled={busy}
            />
          </div>

          <div className="auth-form-group">
            <label className="auth-form-label" htmlFor="modal-password">
              Password
            </label>
            <div className="auth-password-wrap">
              <input
                id="modal-password"
                type={showPassword ? "text" : "password"}
                className="auth-form-input"
                autoComplete={authModalTab === "login" ? "current-password" : "new-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={busy}
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "👁️" : "👁️‍🗨️"}
              </button>
            </div>

            {authModalTab === "signup" && password && (
              <div style={{ marginTop: 8 }}>
                <div className="password-strength" aria-hidden="true">
                  <div
                    className="password-strength-bar"
                    style={{
                      backgroundColor: passwordStrength.score >= 1 ? passwordStrength.color : "#E5E7EB",
                    }}
                  />
                  <div
                    className="password-strength-bar"
                    style={{
                      backgroundColor: passwordStrength.score >= 2 ? passwordStrength.color : "#E5E7EB",
                    }}
                  />
                  <div
                    className="password-strength-bar"
                    style={{
                      backgroundColor: passwordStrength.score >= 3 ? passwordStrength.color : "#E5E7EB",
                    }}
                  />
                </div>
                <span
                  className="password-strength-label"
                  style={{ color: passwordStrength.color, fontWeight: 600, fontSize: 11, marginTop: 4, display: "block" }}
                >
                  Strength: {passwordStrength.label}
                </span>
              </div>
            )}
          </div>

          {authModalTab === "signup" && (
            <div className="auth-form-group">
              <label className="auth-form-label" htmlFor="modal-confirm-password">
                Confirm Password
              </label>
              <input
                id="modal-confirm-password"
                type="password"
                className="auth-form-input"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                disabled={busy}
              />
            </div>
          )}

          <button
            type="submit"
            className="btn-primary-blue"
            disabled={busy || !email || !password || (authModalTab === "signup" && !confirmPassword)}
            style={{ marginTop: 10 }}
          >
            {busy
              ? "Authenticating..."
              : authModalTab === "login"
              ? "Log in"
              : "Create Account"}
          </button>
        </form>

        <div className="auth-footer-links" style={{ marginTop: 18, paddingTop: 14 }}>
          {authModalTab === "login" ? (
            <div className="auth-footer-row" style={{ textAlign: "center" }}>
              <span style={{ color: "#6B7280", fontSize: 12 }}>
                Don't have an account?{" "}
                <button
                  type="button"
                  className="auth-link-bold"
                  onClick={() => {
                    setErrorMessage(null);
                    setAuthModalTab("signup");
                  }}
                >
                  Sign up
                </button>
              </span>
            </div>
          ) : (
            <div className="auth-footer-row" style={{ textAlign: "center" }}>
              <span style={{ color: "#6B7280", fontSize: 12 }}>
                Already have an account?{" "}
                <button
                  type="button"
                  className="auth-link-bold"
                  onClick={() => {
                    setErrorMessage(null);
                    setAuthModalTab("login");
                  }}
                >
                  Log in
                </button>
              </span>
            </div>
          )}

          <div
            className="auth-made-by"
            style={{ marginTop: 12, paddingTop: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
          >
            <span style={{ fontSize: 11, color: "#64748b" }}>Powered by</span>
            <span className="stradit-badge" style={{ background: "#F97316" }}>
              <span style={{ color: "#14141A", fontWeight: 800, fontSize: 10, letterSpacing: "0.08em" }}>
                ZORVYN AI
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
