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
      title: "Image Synthesis Gateway Online",
      desc: "PostPulse high-speed diffusion engine active and operational.",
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
      desc: "Aspect ratios updated for Instagram, LinkedIn, Facebook, and X.",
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
        <Link href="/dashboard" className="navbar-brand-link" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 10 }}>
          <PostPulseMarkSVG size={30} />
          <div className="brand-title-wrap" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span
              className="brand-title"
              style={{
                fontFamily: "'Space Grotesk', -apple-system, sans-serif",
                fontWeight: 700,
                fontSize: "1.25rem",
                letterSpacing: "-0.5px",
                color: "#0f172a",
              }}
            >
              Zorvyn
            </span>
            <span
              style={{
                fontFamily: "'Space Grotesk', -apple-system, sans-serif",
                fontWeight: 700,
                fontSize: "0.68rem",
                color: "#14141A",
                background: "#F97316",
                padding: "2px 6px",
                borderRadius: "5px",
                letterSpacing: "0.5px",
              }}
            >
              AI
            </span>
          </div>
        </Link>

        {/* Single Sleek Drawer Toggle Button */}
        <button
          type="button"
          className="btn-nav-drawer-toggle"
          onClick={onToggleDrawer}
          title={isDrawerCollapsed ? "Expand navigation drawer (Ctrl+B)" : "Collapse navigation drawer (Ctrl+B)"}
          aria-label={isDrawerCollapsed ? "Expand navigation drawer" : "Collapse navigation drawer"}
        >
          {isDrawerCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>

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

        <div className="desktop-only-usernav">
          <UserNav onSelectTab={onSelectTab} />
        </div>
      </div>
    </header>
  );
}
