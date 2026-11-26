"use client";

import React from "react";
import { JobResponse, User } from "../lib/api";

interface HistoryProps {
  history: JobResponse[];
  loading: boolean;
  error: string | null;
  selectedJobId?: string;
  user?: User | null;
  onOpenLogin?: () => void;
  onSelectJob: (job: JobResponse) => void;
  onRefresh: () => void;
}

export function History({
  history,
  loading,
  error,
  selectedJobId,
  user,
  onOpenLogin,
  onSelectJob,
  onRefresh,
}: HistoryProps) {
  return (
    <div className="history-section">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 600 }}>
          {user ? "Your Generations" : "Recent Generations"}
        </h3>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          style={{
            background: "none",
            border: "none",
            color: "var(--accent-primary)",
            fontSize: "0.8rem",
            fontWeight: 600,
            cursor: "pointer",
            padding: "4px 8px",
          }}
          aria-label="Refresh generation history"
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {!user && onOpenLogin && (
        <div className="auth-hint-banner">
          <span>✨ Sign in to store and track your generations across sessions.</span>
          <button
            type="button"
            className="auth-hint-link"
            onClick={onOpenLogin}
          >
            Sign in
          </button>
        </div>
      )}

      {error && (
        <div style={{ fontSize: "0.8rem", color: "var(--status-failed)", marginBottom: 8 }}>
          {error}
        </div>
      )}

      {history.length === 0 && !loading && (
        <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", padding: "16px 0", textAlign: "center" }}>
          {user ? "No generations found for your account yet." : "No previous generations recorded yet."}
        </div>
      )}

      <div className="history-list" role="list" aria-label="Recent generations history">
        {history.map((item) => {
          const isSelected = item.id === selectedJobId;
          const dateStr = new Date(item.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });

          return (
            <button
              key={item.id}
              type="button"
              className={`history-item ${isSelected ? "active" : ""}`}
              onClick={() => onSelectJob(item)}
              role="listitem"
              aria-current={isSelected ? "true" : undefined}
            >
              <div className="history-info">
                <span className="history-prompt" title={item.request.prompt}>
                  {item.request.prompt}
                </span>
                <span className="history-meta">
                  {item.request.width}×{item.request.height} • {dateStr}
                </span>
              </div>
              <span className={`badge badge-${item.status}`}>
                {item.status}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
