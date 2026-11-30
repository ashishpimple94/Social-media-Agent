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
  ChevronDown,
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
  const [selectedEnv, setSelectedEnv] = React.useState<"prod" | "staging" | "sandbox">("prod");
  const [envMenuOpen, setEnvMenuOpen] = React.useState(false);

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
        id: "schedule",
        label: "Post Scheduler",
        icon: (active) => <Calendar size={18} color={active ? "#ea580c" : "#64748b"} />,
        badge: "Auto",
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
      className={`app-sidebar ${isCollapsed ? "collapsed-drawer" : ""}`}
      aria-label="Workspace Sidebar Navigation"
    >
      {/* Workspace Switcher Card in Slider */}
      <div className="sidebar-workspace-card">
        <button
          type="button"
          className="sidebar-ws-trigger"
          onClick={() => setEnvMenuOpen(!envMenuOpen)}
          aria-expanded={envMenuOpen}
          title="Switch workspace environment"
        >
          <div className="sidebar-ws-header">
            <span className={`ws-dot-${selectedEnv === "prod" ? "emerald" : selectedEnv === "staging" ? "amber" : "blue"}`} />
            <span className="sidebar-ws-title">Zorvyn Enterprise</span>
            <ChevronDown size={14} className={`ws-chevron ${envMenuOpen ? "rotated" : ""}`} />
          </div>
          <div className="sidebar-ws-sub">
            {selectedEnv === "prod" && "Production · 10 Categories"}
            {selectedEnv === "staging" && "Staging / Development"}
            {selectedEnv === "sandbox" && "Sandbox Environment"}
          </div>
        </button>

        {envMenuOpen && (
          <div className="sidebar-ws-dropdown">
            <button
              type="button"
              className={`ws-env-option ${selectedEnv === "prod" ? "active" : ""}`}
              onClick={() => {
                setSelectedEnv("prod");
                setEnvMenuOpen(false);
              }}
            >
              <span className="ws-dot-emerald" />
              <div>
                <strong>Production</strong>
                <span>10 Categories · SOTA Active</span>
              </div>
            </button>
            <button
              type="button"
              className={`ws-env-option ${selectedEnv === "staging" ? "active" : ""}`}
              onClick={() => {
                setSelectedEnv("staging");
                setEnvMenuOpen(false);
              }}
            >
              <span className="ws-dot-amber" />
              <div>
                <strong>Staging / Development</strong>
                <span>Candidate Models & Features</span>
              </div>
            </button>
            <button
              type="button"
              className={`ws-env-option ${selectedEnv === "sandbox" ? "active" : ""}`}
              onClick={() => {
                setSelectedEnv("sandbox");
                setEnvMenuOpen(false);
              }}
            >
              <span className="ws-dot-blue" />
              <div>
                <strong>Sandbox Environment</strong>
                <span>Isolated Testing & QA</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Primary Navigation List */}
      <nav className="sidebar-nav-list">
        <div className="nav-section-label">NAVIGATION</div>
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
