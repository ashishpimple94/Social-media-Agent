"use client";

import React from "react";
import {
  LayoutDashboard,
  Wand2,
  Calendar,
  BookOpen,
  Image as ImageIcon,
  Star,
  LayoutTemplate,
  Tag,
  Settings,
  LogOut,
  Zap,
  Sparkles,
  ShieldCheck,
} from "./Icons";
import { useAuth } from "../context/AuthContext";
import { isUserAdmin } from "../lib/api";

export type ActiveNavTab =
  | "dashboard"
  | "create"
  | "schedule"
  | "library"
  | "history"
  | "saved"
  | "templates"
  | "brandkit"
  | "settings"
  | "admin";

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
        label: "Image Studio",
        icon: (active) => <Wand2 size={18} color={active ? "#ea580c" : "#64748b"} />,
      },
      {
        id: "schedule",
        label: "Post Scheduler",
        icon: (active) => <Calendar size={18} color={active ? "#ea580c" : "#64748b"} />,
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
        label: "Saved visuals",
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
        label: "Settings",
        icon: (active) => <Settings size={18} color={active ? "#ea580c" : "#64748b"} />,
      },
      ...(isUserAdmin(user)
        ? [
          {
            id: "admin" as ActiveNavTab,
            label: "Enterprise Admin",
            icon: (active: boolean) => (
              <ShieldCheck size={18} color={active ? "#ea580c" : "#64748b"} />
            ),
            badge: "Admin",
          },
        ]
        : []),
    ];

  return (
    <aside
      id="workspace-sidebar"
      className={`app-sidebar ${isCollapsed ? "collapsed-drawer" : ""}`}
      aria-label="Workspace Sidebar Navigation"
    >
      <div className="sidebar-workspace-card">
        <button type="button" className="sidebar-ws-trigger" onClick={() => onSelectTab("brandkit")} title="Open Brand Kit">
          <span className="sidebar-ws-header"><Tag size={16} /><span className="sidebar-ws-title">Brand workspace</span></span>
          <span className="sidebar-ws-sub">Manage your Brand Kit</span>
        </button>
      </div>

      {/* Primary Navigation List */}
      <nav className="sidebar-nav-list">
        <div className="nav-section-label">WORKSPACE</div>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <React.Fragment key={item.id}>
              {item.id === "library" && <div className="nav-section-label sidebar-group-label">CREATIVE ASSETS</div>}
              {item.id === "brandkit" && <div className="nav-section-label sidebar-group-label">MANAGE</div>}
            <button
              type="button"
              className={`sidebar-nav-btn ${isActive ? "active" : ""}`}
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? "page" : undefined}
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
            </React.Fragment>
          );
        })}
      </nav>

      {/* User Tier & Profile Actions Footer */}
      <div className="sidebar-user-footer">
        {user ? (
          <div className="user-profile-widget">
            <div className="user-avatar-circle" title={user.email}>
              {user.email.slice(0, 2).toUpperCase()}
            </div>
            <div className="user-info-text">
              <p className="user-email">{user.email}</p>
              <span className="user-plan-tag">
                {user.role === "admin" ? "Admin" : user.tier ? user.tier.replace("_", " ") : "Enterprise"}
              </span>
            </div>
            <div className="user-actions-cluster">
              <button
                type="button"
                className="btn-user-action"
                title="Settings"
                onClick={() => onSelectTab("settings")}
              >
                <Settings size={15} />
              </button>
              <button
                type="button"
                className="btn-user-action"
                title="Sign Out"
                onClick={logout}
              >
                <LogOut size={15} />
              </button>
            </div>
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
