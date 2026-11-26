"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { LogOut } from "./Icons";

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

  return (
    <div className="user-profile-pill-badge">
      <div className="user-avatar-dot" title={user.email}>
        {initials}
      </div>

      <div className="user-meta-compact">
        <div className="user-name-line">
          <span className="user-name-text" title={user.email}>
            {displayName}
          </span>
          <span className="user-tag-admin">
            {user.role === "admin" ? "Admin" : "Pro"}
          </span>
        </div>
        <span className="user-email-micro" title={user.email}>
          {user.email}
        </span>
      </div>

      <button
        type="button"
        className="btn-user-signout-mini"
        onClick={handleLogout}
        disabled={loggingOut}
        title="Sign Out"
      >
        <LogOut size={14} />
      </button>
    </div>
  );
}
