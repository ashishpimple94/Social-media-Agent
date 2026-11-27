"use client";

import React from "react";
import {
  LayoutDashboard,
  Wand2,
  BookOpen,
  Image as ImageIcon,
  Star,
  LayoutTemplate,
  Tag,
  Settings,
  LogOut,
  Zap,
  Sparkles,
} from "./Icons";
import { useAuth } from "../context/AuthContext";

export type ActiveNavTab =
  | "dashboard"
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
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  savedCount = 0,
  isCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  const { user, openLoginModal, logout } = useAuth();

  const NAV_ITEMS: {
    id: ActiveNavTab;
    label: string;
    icon: (active: boolean) => React.ReactNode;
    badge?: string;
  }[] = [
    {
      id: "dashboard",
      label: "Overview",
      icon: (active) => <LayoutDashboard size={18} color={active ? "#ea580c" : "#64748b"} />,
    },
    {
      id: "create",
      label: "Create Visual",
      icon: (active) => <Wand2 size={18} color={active ? "#ea580c" : "#64748b"} />,
      badge: "8K AI",
    },
    {
      id: "library",
      label: "Prompt Library",
      icon: (active) => <BookOpen size={18} color={active ? "#ea580c" : "#64748b"} />,
      badge: "70+",
    },
    {
      id: "history",
      label: "My Generations",
      icon: (active) => <ImageIcon size={18} color={active ? "#ea580c" : "#64748b"} />,
    },
    {
      id: "saved",
      label: "Saved Favorites",
      icon: (active) => <Star size={18} color={active ? "#ea580c" : "#64748b"} />,
      badge: savedCount > 0 ? String(savedCount) : undefined,
    },
    {
      id: "templates",
      label: "Templates",
      icon: (active) => <LayoutTemplate size={18} color={active ? "#ea580c" : "#64748b"} />,
    },
    {
      id: "brandkit",
      label: "Brand Kit",
      icon: (active) => <Tag size={18} color={active ? "#ea580c" : "#64748b"} />,
    },
    {
      id: "settings",
      label: "Settings & API",
      icon: (active) => <Settings size={18} color={active ? "#ea580c" : "#64748b"} />,
    },
  ];

  return (
    <aside
      className={`app-sidebar ${isCollapsed ? "collapsed-drawer" : ""}`}
      aria-label="Workspace Sidebar Navigation"
    >
      {/* Primary Navigation List */}
      <nav className="sidebar-nav-list">
        <div className="nav-section-label">WORKSPACE</div>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-nav-btn ${isActive ? "active" : ""}`}
              onClick={() => onSelectTab(item.id)}
              title={item.label}
            >
              <span className="nav-icon">{item.icon(isActive)}</span>
              <span className="nav-label">{item.label}</span>
              {item.badge && (
                <span className={`nav-pill ${isActive ? "pill-active" : ""}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Provider Status Indicator */}
      <div className="sidebar-engine-status">
        <div className="engine-status-row">
          <span className="status-dot-pulse" />
          <span className="engine-name">OpenRouter + FLUX.1</span>
        </div>
        <p className="engine-sub">Zero-Watermark 8K Diffusion</p>
      </div>

      {/* User Tier / Action Footer */}
      <div className="sidebar-user-footer">
        {user ? (
          <div className="user-profile-widget">
            <div className="user-avatar-circle" title={user.email}>
              {user.email.slice(0, 2).toUpperCase()}
            </div>
            <div className="user-info-text">
              <p className="user-email">{user.email}</p>
              <span className="user-plan-tag">Enterprise Tier</span>
            </div>
            <button
              type="button"
              className="btn-user-action"
              title="Sign Out"
              onClick={logout}
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-sidebar-login"
            onClick={openLoginModal}
          >
            <Sparkles size={16} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </aside>
  );
}
