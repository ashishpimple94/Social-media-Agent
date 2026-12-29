"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  Bell,
  PanelLeftOpen,
  PanelLeftClose,
  Command,
  ShieldCheck,
  X,
} from "./Icons";
import { UserNav } from "./UserNav";
import { useAuth } from "../context/AuthContext";
import { isUserAdmin } from "../lib/api";
import { PostPulseMarkSVG } from "./BrandLogo";

interface EnterpriseNavbarProps {
  activeTabTitle: string;
  activeTabBadge?: string;
  isDrawerCollapsed: boolean;
  isMobileLayout?: boolean;
  drawerModalOpen?: boolean;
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
  isMobileLayout = false,
  drawerModalOpen = false,
  onToggleDrawer,
  onOpenCommandSearch,
  onToggleAdmin,
  isAdminActive = false,
  onSelectTab,
}: EnterpriseNavbarProps) {
  const { user } = useAuth();
  const [activityOpen, setActivityOpen] = useState(false);

  return (
    <header className="enterprise-navbar" inert={drawerModalOpen}>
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
          aria-expanded={!isDrawerCollapsed}
          aria-controls="workspace-sidebar"
          aria-label={isDrawerCollapsed ? "Expand navigation drawer" : "Collapse navigation drawer"}
        >
          <span className="desktop-drawer-glyph" aria-hidden="true">{isDrawerCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</span>
          <span className="mobile-drawer-glyph" aria-hidden="true">{!isDrawerCollapsed && isMobileLayout ? <X size={22} /> : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>}</span>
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
          aria-label="Search topics, prompts, and templates"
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
        <div className="notification-bell-relative" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setActivityOpen(false);
        }} onKeyDown={(event) => {
          if (event.key === "Escape" && activityOpen) {
            setActivityOpen(false);
            event.currentTarget.querySelector("button")?.focus();
          }
        }}>
          <button
            type="button"
            className="btn-nav-icon"
            onClick={() => setActivityOpen((open) => !open)}
            aria-expanded={activityOpen}
            aria-controls="navbar-activity-links"
            aria-label="Activity shortcuts"
          >
            <Bell size={18} />
          </button>
          {activityOpen && (
            <div id="navbar-activity-links" className="notifications-dropdown-menu navbar-activity-menu">
              <p className="card-title">Activity</p>
              <button type="button" onClick={() => { setActivityOpen(false); onSelectTab?.("history"); }}>Generation history</button>
              <button type="button" onClick={() => { setActivityOpen(false); onSelectTab?.("schedule"); }}>Publishing schedule</button>
            </div>
          )}
        </div>

        {/* Admin Console for privileged users */}
        {user && isUserAdmin(user) && onToggleAdmin && (
          <button
            type="button"
            className={`btn-admin-console-pill ${isAdminActive ? "active" : ""}`}
            onClick={onToggleAdmin}
            title="Toggle Enterprise Admin Console"
          >
            <ShieldCheck size={14} />
            <span className="nav-btn-label">Admin Suite</span>
          </button>
        )}

        <div className="navbar-usernav-container">
          <UserNav onSelectTab={onSelectTab} />
        </div>
      </div>
    </header>
  );
}
