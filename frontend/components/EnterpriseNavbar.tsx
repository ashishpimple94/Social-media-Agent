"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  Bell,
  PanelLeftOpen,
  PanelLeftClose,
  Command,
  ChevronDown,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Clock,
} from "./Icons";
import { UserNav } from "./UserNav";
import { useAuth } from "../context/AuthContext";
import { PostPulseMarkSVG } from "./BrandLogo";

interface EnterpriseNavbarProps {
  activeTabTitle: string;
  activeTabBadge?: string;
  isDrawerCollapsed: boolean;
  onToggleDrawer: () => void;
  onOpenCommandSearch?: () => void;
  onToggleAdmin?: () => void;
  isAdminActive?: boolean;
  onSelectTab?: (tab: string) => void;
}

export function EnterpriseNavbar({
  activeTabTitle,
  activeTabBadge,
  isDrawerCollapsed,
  onToggleDrawer,
  onOpenCommandSearch,
  onToggleAdmin,
  isAdminActive = false,
  onSelectTab,
}: EnterpriseNavbarProps) {
  const { user } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);

  const NOTIFICATIONS = [
    {
      id: "notif-1",
      title: "OpenRouter Image Gateway Online",
      desc: "google/gemini-2.5-flash-image & FLUX.1 active with $5.00 balance.",
      time: "Just now",
      read: false,
    },
    {
      id: "notif-2",
      title: "Typography Engine Calibrated",
      desc: "3D embossed gold and sans-serif headline rendering verified.",
      time: "10m ago",
      read: false,
    },
    {
      id: "notif-3",
      title: "Platform Calibrations Synced",
      desc: "Aspect ratios updated for IG 1:1/4:5, LI 1:1, FB 1:1, and 𝕏 16:9.",
      time: "1h ago",
      read: true,
    },
  ];

  const unreadCount = NOTIFICATIONS.filter((n) => !n.read).length;

  return (
    <header className="enterprise-navbar">
      {/* Left: Brand Identity + Drawer Toggle + Workspace Switcher + Breadcrumb */}
      <div className="navbar-left-cluster">
        {/* Unified Top Brand Identity */}
        <Link href="/dashboard" className="navbar-brand-link" style={{ textDecoration: "none" }}>
          <div className="brand-icon-gem" style={{ background: "transparent", border: "none", boxShadow: "none", width: "auto", height: "auto", padding: 0 }}>
            <PostPulseMarkSVG size={28} />
          </div>
          <div className="brand-title-wrap">
            <span className="brand-title">
              POST<span style={{ color: "#FF7A2E" }}>PULSE</span>
            </span>
            <span className="brand-badge">ENTERPRISE</span>
          </div>
        </Link>

        {/* Single Sleek Drawer Toggle Button */}
        <button
          type="button"
          className="btn-nav-drawer-toggle"
          onClick={onToggleDrawer}
          title={isDrawerCollapsed ? "Expand sidebar drawer (Ctrl+B)" : "Collapse sidebar drawer (Ctrl+B)"}
          aria-label={isDrawerCollapsed ? "Expand sidebar drawer" : "Collapse sidebar drawer"}
        >
          {isDrawerCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>

        <span className="navbar-vertical-sep" />

        {/* Workspace Switcher */}
        <div className="workspace-switcher-relative">
          <button
            type="button"
            className="workspace-switcher-btn"
            onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
          >
            <span className="ws-dot-emerald" />
            <span className="ws-name">Metrova Enterprise</span>
            <ChevronDown size={14} color="#64748b" />
          </button>

          {workspaceMenuOpen && (
            <div className="workspace-dropdown-panel">
              <div className="ws-drop-header">SWITCH WORKSPACE</div>
              <div className="ws-drop-item selected">
                <span className="ws-dot-emerald" />
                <div>
                  <div className="ws-drop-title">Metrova Enterprise</div>
                  <div className="ws-drop-sub">Production · 10 Categories</div>
                </div>
              </div>
              <div
                className="ws-drop-item"
                onClick={() => setWorkspaceMenuOpen(false)}
              >
                <span className="ws-dot-muted" />
                <div>
                  <div className="ws-drop-title">Staging / Development</div>
                  <div className="ws-drop-sub">Sandbox Environment</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <span className="navbar-divider">/</span>

        {/* Active View Label */}
        <div className="active-view-chip">
          <span className="view-title-text">{activeTabTitle}</span>
          {activeTabBadge && <span className="view-badge-pill">{activeTabBadge}</span>}
        </div>
      </div>

      {/* Center: Command Bar Trigger */}
      <div className="navbar-center-search">
        <button
          type="button"
          className="quick-search-trigger-btn"
          onClick={onOpenCommandSearch}
          title="Quick search topics, prompts, templates (Ctrl+K)"
        >
          <Search size={15} color="#94a3b8" />
          <span className="search-placeholder">Quick search topics, prompts...</span>
          <span className="shortcut-pill">
            <Command size={11} /> K
          </span>
        </button>
      </div>

      {/* Right: Notifications, Admin & UserNav */}
      <div className="navbar-right-cluster">
        {/* Notification Bell */}
        <div className="notification-bell-relative">
          <button
            type="button"
            className="btn-nav-icon"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            title="System Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="bell-badge-pill">{unreadCount}</span>}
          </button>

          {notificationsOpen && (
            <div className="notifications-dropdown-menu">
              <div className="notif-header">
                <span>SYSTEM NOTIFICATIONS</span>
                <span className="notif-count-badge">{unreadCount} new</span>
              </div>
              <div className="notif-list">
                {NOTIFICATIONS.map((n) => (
                  <div key={n.id} className={`notif-item ${!n.read ? "unread" : ""}`}>
                    <div className="notif-title-row">
                      <span className="notif-title">{n.title}</span>
                      <span className="notif-time">{n.time}</span>
                    </div>
                    <p className="notif-desc">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Admin Console for privileged users */}
        {user && (user.role === "admin" || user.email.includes("admin") || user.email.includes("ashish")) && onToggleAdmin && (
          <button
            type="button"
            className={`btn-admin-console-pill ${isAdminActive ? "active" : ""}`}
            onClick={onToggleAdmin}
            title="Toggle Enterprise Admin Console"
          >
            <ShieldCheck size={14} />
            <span className="nav-btn-label">Admin</span>
          </button>
        )}

        <UserNav onSelectTab={onSelectTab} />
      </div>
    </header>
  );
}
