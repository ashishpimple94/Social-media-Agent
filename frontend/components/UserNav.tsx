"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { isUserAdmin } from "../lib/api";
import {
  LogOut,
  ChevronDown,
  Settings,
  Tag,
  Wand2,
  BookOpen,
  Image as ImageIcon,
  LayoutDashboard,
  ShieldCheck,
  Zap,
  Sparkles,
} from "./Icons";

interface UserNavProps {
  onSelectTab?: (tab: string) => void;
}

export function UserNav({ onSelectTab }: UserNavProps) {
  const { user, loading, logout, topUpTokens } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [toppingUp, setToppingUp] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (loading) {
    return (
      <div className="user-nav-loading">
        <span className="user-skeleton" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="user-nav-actions" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Link
          href="/login"
          className="btn-website-ghost"
          style={{ textDecoration: "none" }}
        >
          Sign In
        </Link>
        <Link
          href="/signup"
          className="btn-accent-sm"
          style={{ textDecoration: "none", padding: "6px 14px" }}
        >
          Sign Up
        </Link>
      </div>
    );
  }

  // Get display name and initials
  const displayName = user.full_name || user.email.split("@")[0];
  const initials = user.full_name
    ? user.full_name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
    : user.email.slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setIsOpen(false);
    }
  };

  const handleItemClick = (tabId: string) => {
    setIsOpen(false);
    if (onSelectTab) {
      onSelectTab(tabId);
    }
  };

  const isAdmin = isUserAdmin(user);
  const tokensRemaining = user.tokens_remaining ?? (user.tokens_total ? user.tokens_total - (user.tokens_used || 0) : 2000);
  const tokensTotal = user.tokens_total ?? 2000;
  const quotaPct = Math.max(0, Math.min(100, Math.round((tokensRemaining / tokensTotal) * 100)));

  const handleQuickTopUp = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (toppingUp) return;
    setToppingUp(true);
    try {
      await topUpTokens(500);
    } finally {
      setToppingUp(false);
    }
  };

  return (
    <div className="user-nav-relative" ref={dropdownRef}>
      {/* Interactive Profile Trigger Button */}
      <button
        type="button"
        className={`user-profile-trigger-btn ${isOpen ? "active-open" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label="User profile and studio settings menu"
      >
        <div className="user-avatar-wrap">
          <div className="user-avatar-dot" title={user.email}>
            {initials}
          </div>
          {/* Animated Green Online Status Beacon */}
          <span className="profile-status-beacon" />
        </div>

        <div className="user-meta-compact">
          <div className="user-name-line">
            <span className="user-name-text" title={user.email}>
              {displayName}
            </span>
            <span className="user-credits-micro-badge" style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
              fontSize: 11,
              fontWeight: 700,
              padding: "1px 6px",
              borderRadius: 6,
              background: "rgba(234, 88, 12, 0.12)",
              color: "#ea580c",
              border: "1px solid rgba(234, 88, 12, 0.25)",
            }}>
              <Zap size={10} color="#ea580c" />
              <span>{tokensRemaining.toLocaleString()}</span>
            </span>
            {isAdmin && (
              <span className="user-tag-admin admin">
                Admin
              </span>
            )}
          </div>
          <span className="user-email-micro" title={user.email}>
            {user.email}
          </span>
        </div>

        <span className={`user-chevron-icon ${isOpen ? "rotated" : ""}`}>
          <ChevronDown size={14} />
        </span>
      </button>

      {/* Animated Dropdown Menu with Glassmorphism & Custom Scrollbar */}
      {isOpen && (
        <div className="profile-dropdown-panel workspace-origin-menu" role="menu">
          {/* Dropdown User Header */}
          <div className="profile-drop-header">
            <div className="profile-drop-avatar-wrap">
              <div className="profile-drop-avatar">
                {initials}
              </div>
              <span className="profile-status-beacon large" />
            </div>
            <div className="profile-drop-user-info">
              <div className="profile-drop-name-row">
                <span className="profile-drop-name">{displayName}</span>
                <span className={`profile-drop-role-pill ${isAdmin ? "admin" : "pro"}`}>
                  {isAdmin ? (
                    <>
                      <ShieldCheck size={11} style={{ display: "inline-block", verticalAlign: "middle", marginRight: 3 }} />
                      <span>Enterprise Admin</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={11} style={{ display: "inline-block", verticalAlign: "middle", marginRight: 3 }} />
                      <span>Pro Creator</span>
                    </>
                  )}
                </span>
              </div>
              <span className="profile-drop-email">{user.email}</span>
              <span className="profile-drop-workspace">Zorvyn Enterprise Studio</span>
            </div>
          </div>

          {/* Credits & Engine Quota Progress Card */}
          <div className="profile-quota-card">
            <div className="quota-card-top">
              <div className="quota-label-flex">
                <Zap size={13} color="#ea580c" />
                <span>Diffusion Tokens</span>
              </div>
              <span className="quota-val">{tokensRemaining.toLocaleString()} / {tokensTotal.toLocaleString()}</span>
            </div>
            <div className="quota-bar-track">
              <div className="quota-bar-fill" style={{ width: `${quotaPct}%` }} />
            </div>
            <div className="quota-sub-row">
              <span className="quota-gateway-tag">
                <span className="status-dot-pulse" style={{ width: 6, height: 6 }} />
                10 tokens / visual
              </span>
              {isAdmin && <button
                type="button"
                onClick={handleQuickTopUp}
                disabled={toppingUp}
                style={{
                  background: "rgba(234, 88, 12, 0.15)",
                  border: "1px solid rgba(234, 88, 12, 0.35)",
                  borderRadius: 6,
                  color: "#ea580c",
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "3px 8px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <Zap size={10} color="#ea580c" />
                <span>{toppingUp ? "Adding..." : "+ 500 Credits"}</span>
              </button>}
            </div>
          </div>

          <a href="/credits" style={{ display: "block", padding: "8px 16px", color: "#ea580c", fontWeight: 700 }}>
            Buy credits &amp; view history
          </a>
          {isAdmin && <a className="profile-menu-item" href="/admin">Grant credits to users</a>}
          <div className="profile-drop-section-label">WORKSPACE SHORTCUTS</div>

          {/* Scrollable Navigation List */}
          <div className="profile-dropdown-scroll-list">
            {isAdmin && (
              <button
                type="button"
                className="profile-menu-item admin-featured-item"
                onClick={() => handleItemClick("admin")}
                style={{
                  background: "linear-gradient(135deg, rgba(249,115,22,0.12), rgba(249,115,22,0.03))",
                  border: "1px solid rgba(249,115,22,0.35)",
                  borderRadius: 10,
                  marginBottom: 6,
                }}
              >
                <div className="menu-item-icon-box orange" style={{ background: "#ea580c", color: "#fff" }}>
                  <ShieldCheck size={16} />
                </div>
                <div className="menu-item-text">
                  <span className="menu-item-title" style={{ color: "#ea580c", fontWeight: 700 }}>
                    Enterprise Admin Suite
                  </span>
                  <span className="menu-item-sub">Security, RBAC, telemetry & audits</span>
                </div>
                <span className="menu-item-badge orange" style={{ fontWeight: 700 }}>Admin</span>
              </button>
            )}

            <button
              type="button"
              className="profile-menu-item"
              onClick={() => handleItemClick("dashboard")}
            >
              <div className="menu-item-icon-box">
                <LayoutDashboard size={16} />
              </div>
              <div className="menu-item-text">
                <span className="menu-item-title">Executive Dashboard</span>
                <span className="menu-item-sub">Live KPIs, dwell times & feeds</span>
              </div>
              <span className="menu-item-badge">Overview</span>
            </button>

            <button
              type="button"
              className="profile-menu-item"
              onClick={() => handleItemClick("create")}
            >
              <div className="menu-item-icon-box orange">
                <Wand2 size={16} />
              </div>
              <div className="menu-item-text">
                <span className="menu-item-title">AI Creative Studio</span>
                <span className="menu-item-sub">Prompt & visual generation studio</span>
              </div>
              <span className="menu-item-badge orange">AI</span>
            </button>

            <button
              type="button"
              className="profile-menu-item"
              onClick={() => handleItemClick("brandkit")}
            >
              <div className="menu-item-icon-box emerald">
                <Tag size={16} />
              </div>
              <div className="menu-item-text">
                <span className="menu-item-title">Brand Identity Kit</span>
                <span className="menu-item-sub">Logos, palettes & tone alignment</span>
              </div>
              <span className="menu-item-badge">Brand</span>
            </button>

            <button
              type="button"
              className="profile-menu-item"
              onClick={() => handleItemClick("library")}
            >
              <div className="menu-item-icon-box sky">
                <BookOpen size={16} />
              </div>
              <div className="menu-item-text">
                <span className="menu-item-title">AI Prompt Library</span>
                <span className="menu-item-sub">70+ curated commercial prompts</span>
              </div>
              <span className="menu-item-badge">70+</span>
            </button>

            <button
              type="button"
              className="profile-menu-item"
              onClick={() => handleItemClick("history")}
            >
              <div className="menu-item-icon-box purple">
                <ImageIcon size={16} />
              </div>
              <div className="menu-item-text">
                <span className="menu-item-title">My Generations Archive</span>
                <span className="menu-item-sub">Saved assets, prompts & downloads</span>
              </div>
            </button>

            <button
              type="button"
              className="profile-menu-item"
              onClick={() => handleItemClick("settings")}
            >
              <div className="menu-item-icon-box slate">
                <Settings size={16} />
              </div>
              <div className="menu-item-text">
                <span className="menu-item-title">Studio Settings & API Health</span>
                <span className="menu-item-sub">API keys, models & quotas</span>
              </div>
            </button>
          </div>

          {/* Footer Action: Sign Out */}
          <div className="profile-drop-footer">
            <button
              type="button"
              className="btn-profile-signout"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={16} />
              <span>{loggingOut ? "Signing out..." : "Sign Out of Zorvyn Studio"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
