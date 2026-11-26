"use client";

import React from "react";
import Link from "next/link";

export default function CatchAllNotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "40px 20px",
        background: "#fff1e6",
      }}
    >
      <h1
        style={{
          fontFamily: "var(--font-heading)",
          fontSize: "4rem",
          fontWeight: 800,
          color: "#dc5309",
          marginBottom: "12px",
        }}
      >
        404
      </h1>
      <h2 style={{ fontSize: "1.75rem", marginBottom: "12px", color: "#1d140e" }}>
        Page Not Found
      </h2>
      <p style={{ color: "#6f5f54", maxWidth: 440, marginBottom: "28px" }}>
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        style={{
          display: "inline-flex",
          padding: "12px 24px",
          borderRadius: "9999px",
          background: "#dc5309",
          color: "#fff",
          fontWeight: 700,
          textDecoration: "none",
        }}
      >
        Return to Home
      </Link>
    </div>
  );
}
