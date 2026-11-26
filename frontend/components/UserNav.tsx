"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";

export function UserNav() {
  const { user, loading, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  if (loading) {
    return (
      <div className="user-nav-loading">
        <span className="user-skeleton" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="user-nav-actions">
        <Link href="/login" className="btn-ghost" style={{ textDecoration: "none" }}>
          Sign In
        </Link>
        <Link href="/signup" className="btn-accent-sm" style={{ textDecoration: "none" }}>
          Sign Up
        </Link>
      </div>
    );
  }

  // Get display name or initials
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
    }
  };

  const roleTag =
    user.role === "admin"
      ? { label: "👑 Admin", color: "#dc5309", bg: "rgba(220, 83, 9, 0.12)" }
      : user.role === "manager"
      ? { label: "💼 Manager", color: "#0284c7", bg: "rgba(2, 132, 199, 0.12)" }
      : user.role === "viewer"
      ? { label: "👀 Viewer", color: "#64748b", bg: "rgba(100, 116, 139, 0.12)" }
      : { label: "🎨 Creator", color: "#157a4b", bg: "rgba(21, 122, 75, 0.12)" };

  const tierTag =
    user.tier === "enterprise"
      ? "Enterprise"
      : user.tier === "medium_business"
      ? "Medium Biz"
      : user.tier === "individual"
      ? "Individual"
      : "SMB";

  return (
    <div className="user-profile-badge">
      <div className="user-avatar" title={user.email}>
        {initials}
      </div>
      <div className="user-info">
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span className="user-name" title={user.email}>
            {displayName}
          </span>
          <span
            style={{
              fontSize: "0.68rem",
              background: roleTag.bg,
              color: roleTag.color,
              padding: "1px 6px",
              borderRadius: 999,
              fontWeight: 700,
            }}
          >
            {roleTag.label}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.7rem", color: "#8c7a6e" }}>
          <span>{user.email}</span>
          <span>•</span>
          <span style={{ fontWeight: 600, color: "#dc5309" }}>{tierTag}</span>
        </div>
      </div>
      {(user.role === "admin" || user.email.includes("admin") || user.email.includes("ashish")) && (
        <Link
          href="/admin"
          style={{
            background: "#ea580c",
            color: "#ffffff",
            borderRadius: 6,
            padding: "4px 8px",
            fontSize: "0.74rem",
            fontWeight: 700,
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            gap: 4,
            whiteSpace: "nowrap",
          }}
          title="Open Master Admin Console"
        >
          👑 Admin Console
        </Link>
      )}
      <button
        type="button"
        className="btn-logout"
        onClick={handleLogout}
        disabled={loggingOut}
        title="Sign out of your account"
      >
        {loggingOut ? "..." : "Sign Out"}
      </button>
    </div>
  );
}
