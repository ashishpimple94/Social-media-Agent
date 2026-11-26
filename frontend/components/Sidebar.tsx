"use client";

import React from "react";
import { useAuth } from "../context/AuthContext";

export type ActiveNavTab =
  | "create"
  | "library"
  | "history"
  | "saved"
  | "templates"
  | "brandkit"
  | "settings";

interface SidebarProps {
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  savedCount?: number;
}

export function Sidebar({ activeTab, onSelectTab, savedCount = 0 }: SidebarProps) {
  const { user, openLoginModal, logout } = useAuth();

  const NAV_ITEMS: { id: ActiveNavTab; label: string; icon: string; badge?: string }[] = [
    { id: "create", label: "Create Image", icon: "🎨" },
    { id: "library", label: "Prompt Library", icon: "💡", badge: "70+ Topics" },
    { id: "history", label: "My Generations", icon: "🖼️" },
    { id: "saved", label: "Saved Images", icon: "⭐", badge: savedCount > 0 ? String(savedCount) : undefined },
    { id: "templates", label: "Templates", icon: "📐" },
    { id: "brandkit", label: "Brand Kit", icon: "🏷️" },
    { id: "settings", label: "Settings & API", icon: "⚙️" },
  ];

  return (
    <aside className="app-sidebar">
      {/* Brand Header */}
      <div className="sidebar-brand-card">
        <div className="brand-logo-cluster">
          <div className="brand-icon-gem">
            <span>⚡</span>
          </div>
          <div>
            <div className="brand-title-row">
              <span className="brand-title">PostPulse</span>
              <span className="brand-badge">STUDIO</span>
            </div>
            <p className="brand-sub">AI Creative Suite</p>
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="sidebar-nav-list">
        <div className="nav-section-label">CREATIVE WORKSPACE</div>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-nav-btn ${isActive ? "active" : ""}`}
              onClick={() => onSelectTab(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
              {item.badge && (
                <span className={`nav-pill ${isActive ? "pill-active" : ""}`}>{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Provider Status Pill */}
      <div className="sidebar-engine-status">
        <div className="engine-status-row">
          <span className="status-dot-pulse" />
          <span className="engine-name">OpenRouter + FLUX.1</span>
        </div>
        <p className="engine-sub">Zero-Watermark 8K Neural Diffusion</p>
      </div>

      {/* User Footer Card */}
      <div className="sidebar-user-footer">
        {user ? (
          <div className="user-profile-widget">
            <div className="user-avatar-circle">
              {user.email.slice(0, 2).toUpperCase()}
            </div>
            <div className="user-info-text">
              <p className="user-email">{user.email}</p>
              <span className="user-plan-tag">Enterprise Studio</span>
            </div>
            <button
              type="button"
              className="btn-user-action"
              title="Sign Out"
              onClick={logout}
            >
              🚪
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-sidebar-login"
            onClick={openLoginModal}
          >
            <span>🔐</span>
            <span>Sign In / Register</span>
          </button>
        )}
      </div>
    </aside>
  );
}
