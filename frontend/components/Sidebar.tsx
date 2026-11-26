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
  PanelLeftClose,
  PanelLeftOpen,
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
    <aside className={`app-sidebar ${isCollapsed ? "collapsed-rail" : ""}`}>
      {/* Brand & Drawer Toggle Header */}
      <div className="sidebar-brand-card">
        <div className="brand-logo-cluster">
          <div className="brand-icon-gem">
            <Zap size={20} color="#ffffff" strokeWidth={2.5} />
          </div>

          {!isCollapsed && (
            <div className="brand-title-wrap">
              <div className="brand-title-row">
                <span className="brand-title">PostPulse</span>
                <span className="brand-badge">ENTERPRISE</span>
              </div>
              <p className="brand-sub">Autonomous AI Creative Suite</p>
            </div>
          )}
        </div>

        {/* Drawer Toggle Button */}
        <button
          type="button"
          className="btn-drawer-toggle"
          onClick={onToggleCollapse}
          title={isCollapsed ? "Expand sidebar drawer" : "Collapse sidebar drawer"}
        >
          {isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      {/* Primary Navigation List */}
      <nav className="sidebar-nav-list">
        {!isCollapsed && <div className="nav-section-label">WORKSPACE</div>}
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-nav-btn ${isActive ? "active" : ""}`}
              onClick={() => onSelectTab(item.id)}
              title={isCollapsed ? item.label : undefined}
            >
              <span className="nav-icon">{item.icon(isActive)}</span>
              {!isCollapsed && <span className="nav-label">{item.label}</span>}
              {!isCollapsed && item.badge && (
                <span className={`nav-pill ${isActive ? "pill-active" : ""}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Provider Status Indicator */}
      {!isCollapsed && (
        <div className="sidebar-engine-status">
          <div className="engine-status-row">
            <span className="status-dot-pulse" />
            <span className="engine-name">OpenRouter + FLUX.1</span>
          </div>
          <p className="engine-sub">Zero-Watermark 8K Diffusion</p>
        </div>
      )}

      {/* User Profile / Action Footer */}
      <div className="sidebar-user-footer">
        {user ? (
          <div className={`user-profile-widget ${isCollapsed ? "collapsed" : ""}`}>
            <div className="user-avatar-circle" title={user.email}>
              {user.email.slice(0, 2).toUpperCase()}
            </div>
            {!isCollapsed && (
              <div className="user-info-text">
                <p className="user-email">{user.email}</p>
                <span className="user-plan-tag">Enterprise Tier</span>
              </div>
            )}
            {!isCollapsed && (
              <button
                type="button"
                className="btn-user-action"
                title="Sign Out"
                onClick={logout}
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            className="btn-sidebar-login"
            onClick={openLoginModal}
          >
            <Sparkles size={16} />
            {!isCollapsed && <span>Sign In</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
