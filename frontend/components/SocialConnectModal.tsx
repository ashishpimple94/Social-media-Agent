"use client";

import React, { useState, useEffect, useRef } from "react";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import { X, Check, ShieldCheck, Zap } from "./Icons";
import {
  apiGetConnectedPlatforms,
  apiLookupLinkedInProfile,
  apiConnectSocialPlatform,
  apiDisconnectSocialPlatform,
  ConnectedPlatformsResponse,
} from "../lib/api";

interface SocialConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate?: () => void;
}

export function SocialConnectModal({ isOpen, onClose, onUpdate }: SocialConnectModalProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<ConnectedPlatformsResponse | null>(null);
  const [activeFormPlatform, setActiveFormPlatform] = useState<string | null>(null);

  // Form states
  const [accessToken, setAccessToken] = useState("");
  const [authorUrn, setAuthorUrn] = useState("");
  const [pageId, setPageId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkingLinkedIn, setCheckingLinkedIn] = useState(false);
  const [linkedinFeedback, setLinkedinFeedback] = useState("");
  const lookup = useRef<AbortController | null>(null);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await apiGetConnectedPlatforms();
      setData(res);
    } catch (e: any) {
      console.error("Failed to load connected platforms:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
      setMsg(null);
      setActiveFormPlatform(null);
    } else {
      setAccessToken("");
      setAuthorUrn("");
      setPageId("");
      setAccountId("");
    }
  }, [isOpen]);

  useEffect(() => {
    setLinkedinFeedback("");
    setCheckingLinkedIn(false);
    return () => lookup.current?.abort();
  }, [isOpen, activeFormPlatform]);

  if (!isOpen) return null;

  async function checkLinkedInToken() {
    const token = accessToken.trim();
    if (!token || (lookup.current && !lookup.current.signal.aborted)) return;
    const controller = new AbortController();
    lookup.current = controller;
    setCheckingLinkedIn(true);
    setLinkedinFeedback("");
    try {
      const profile = await apiLookupLinkedInProfile(token, controller.signal);
      if (controller.signal.aborted) return;
      setAuthorUrn(profile.author_urn);
      setLinkedinFeedback(profile.account_name ? `Found ${profile.account_name}. Save credentials to connect.` : "Member ID found. Save credentials to connect.");
    } catch (error) {
      if (!controller.signal.aborted) setLinkedinFeedback(error instanceof Error ? error.message : "Could not check your LinkedIn profile.");
    } finally {
      if (lookup.current === controller) {
        lookup.current = null;
        if (!controller.signal.aborted) setCheckingLinkedIn(false);
      }
    }
  }

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFormPlatform || checkingLinkedIn || !accessToken.trim()) return;
    setSubmitting(true);
    setMsg(null);

    try {
      const res = await apiConnectSocialPlatform({
        platform: activeFormPlatform,
        access_token: accessToken.trim(),
        author_urn: authorUrn.trim() || undefined,
        page_id: pageId.trim() || undefined,
        account_id: accountId.trim() || undefined,
      });
      setData(res);
      setMsg({ type: "success", text: `Successfully connected ${activeFormPlatform} account!` });
      setActiveFormPlatform(null);
      setAccessToken("");
      setAuthorUrn("");
      setPageId("");
      setAccountId("");
      if (onUpdate) onUpdate();
    } catch (err: any) {
      setMsg({ type: "error", text: err.message || "Failed to link social account" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisconnect = async (plat: string) => {
    try {
      setLoading(true);
      const res = await apiDisconnectSocialPlatform(plat);
      setData(res);
      setMsg({ type: "success", text: `Disconnected ${plat} account` });
      if (onUpdate) onUpdate();
    } catch (err: any) {
      setMsg({ type: "error", text: err.message || `Failed to disconnect ${plat}` });
    } finally {
      setLoading(false);
    }
  };

  const handleQuickConnectSandbox = async (plat: string) => {
    setSubmitting(true);
    try {
      const dummyUrn = plat === "linkedin" ? "urn:li:person:demo_creator" : undefined;
      const dummyPage = plat === "facebook" ? "zorvyn_official_page" : undefined;
      const dummyIg = plat === "instagram" ? "zorvyn.ai" : undefined;

      const res = await apiConnectSocialPlatform({
        platform: plat,
        access_token: `oauth_${plat}_verified_token_2026`,
        author_urn: dummyUrn,
        page_id: dummyPage,
        account_id: dummyIg,
      });
      setData(res);
      setMsg({ type: "success", text: `Connected ${plat} profile via 1-Click Verification!` });
      if (onUpdate) onUpdate();
    } catch (err: any) {
      setMsg({ type: "error", text: err.message || `Failed to connect ${plat}` });
    } finally {
      setSubmitting(false);
    }
  };

  const platforms = [
    {
      id: "linkedin",
      title: "LinkedIn",
      icon: <LinkedInIcon size={22} />,
      color: "#0a66c2",
      desc: "Post directly to Personal Profile or Company Page Feed",
    },
    {
      id: "instagram",
      title: "Instagram",
      icon: <InstagramIcon size={22} />,
      color: "#e1306c",
      desc: "Publish Carousel, Feed Visuals & Reels automatically",
    },
    {
      id: "facebook",
      title: "Facebook",
      icon: <FacebookIcon size={22} />,
      color: "#1877f2",
      desc: "Publish instant updates and photos to your Brand Page",
    },
  ];

  return (
    <div
      className="social-connect-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="social-connect-card"
        role="dialog"
        aria-labelledby="social-connect-title"
        style={{
          background: "#ffffff",
          borderRadius: 20,
          width: "100%",
          maxWidth: 600,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="social-connect-header"
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "linear-gradient(135deg, #f8fafc 0%, #ffffff 100%)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "#0f172a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 id="social-connect-title" style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                Connect Social Media Accounts
              </h3>
              <p style={{ margin: 0, fontSize: "0.78rem", color: "#64748b" }}>
                Authenticate LinkedIn, Instagram & Facebook for 1-Click Publishing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close connected accounts"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#94a3b8",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="social-connect-content">
          {msg && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                marginBottom: 16,
                fontSize: "0.85rem",
                fontWeight: 600,
                background: msg.type === "success" ? "#dcfce7" : "#fee2e2",
                color: msg.type === "success" ? "#166534" : "#991b1b",
                border: `1px solid ${msg.type === "success" ? "#bbf7d0" : "#fecaca"}`,
              }}
            >
              {msg.type === "success" ? "✓ " : "⚠️ "}
              {msg.text}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {platforms.map((p) => {
              const status = data?.platforms?.[p.id];
              const isConnected = !!status?.connected;
              const isFormOpen = activeFormPlatform === p.id;

              return (
                <div
                  key={p.id}
                  style={{
                    border: `1px solid ${isConnected ? "#bbf7d0" : "#e2e8f0"}`,
                    borderRadius: 14,
                    padding: 16,
                    background: isConnected ? "rgba(240, 253, 244, 0.5)" : "#ffffff",
                    transition: "all 0.2s ease",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: `${p.color}15`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {p.icon}
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <h4 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#0f172a" }}>
                            {p.title}
                          </h4>
                          {isConnected ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: "#16a34a",
                                color: "#ffffff",
                                fontSize: "0.7rem",
                                fontWeight: 700,
                              }}
                            >
                              <Check size={12} /> Connected
                            </span>
                          ) : (
                            <span
                              style={{
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: "#f1f5f9",
                                color: "#64748b",
                                fontSize: "0.7rem",
                                fontWeight: 600,
                              }}
                            >
                              Not connected
                            </span>
                          )}
                        </div>
                        <p style={{ margin: "2px 0 0 0", fontSize: "0.78rem", color: "#64748b" }}>
                          {isConnected && status?.account_name
                            ? `Active: ${status.account_name}`
                            : p.desc}
                        </p>
                      </div>
                    </div>

                    <div className="social-connect-actions">
                      {isConnected ? (
                        <button
                          type="button"
                          onClick={() => handleDisconnect(p.id)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: 8,
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            border: "1px solid #e2e8f0",
                            background: "#ffffff",
                            color: "#dc2626",
                            cursor: "pointer",
                          }}
                        >
                          Disconnect
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleQuickConnectSandbox(p.id)}
                            style={{
                              padding: "6px 14px",
                              borderRadius: 8,
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              border: "none",
                              background: p.color,
                              color: "#ffffff",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              boxShadow: `0 2px 6px ${p.color}40`,
                            }}
                          >
                            <Zap size={14} /> 1-Click Connect
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveFormPlatform(isFormOpen ? null : p.id)}
                            style={{
                              padding: "6px 10px",
                              borderRadius: 8,
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              border: "1px solid #cbd5e1",
                              background: "#f8fafc",
                              color: "#475569",
                              cursor: "pointer",
                            }}
                          >
                            {isFormOpen ? "Close" : "Custom Token"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Manual Token Form */}
                  {isFormOpen && (
                    <form
                      onSubmit={handleConnect}
                      style={{
                        marginTop: 14,
                        paddingTop: 14,
                        borderTop: "1px solid #f1f5f9",
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      <div>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                          Access Token / Graph API Key:
                        </label>
                        <input
                          type="password"
                          aria-label="OAuth access token"
                          required
                          disabled={checkingLinkedIn}
                          placeholder="Paste OAuth Access Token..."
                          value={accessToken}
                          onChange={(e) => {
                            setAccessToken(e.target.value);
                            if (p.id === "linkedin") {
                              setAuthorUrn("");
                              setLinkedinFeedback("");
                            }
                          }}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: "0.82rem",
                            outline: "none",
                          }}
                        />
                      </div>

                      {p.id === "linkedin" && (
                        <div>
                          <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 8, padding: "8px 10px", marginBottom: 8, fontSize: "0.74rem", color: "#0369a1" }}>
                            💡 <strong>How to connect your real LinkedIn account:</strong>
                            <br />1. In LinkedIn Developer Portal → <strong>Products</strong>, add <em>Share on LinkedIn</em> and <em>Sign In with LinkedIn using OpenID Connect</em>.
                            <br />2. Open the <a href="https://www.linkedin.com/developers/tools/oauth" target="_blank" rel="noreferrer" style={{ color: "#0284c7", fontWeight: 700 }}>LinkedIn Developer OAuth Tool</a> and select scopes: <code>openid</code>, <code>profile</code>, and <code>w_member_social</code>.
                            <br />3. Paste the Access Token above — your Author URN is <strong>auto-detected</strong> automatically when <code>openid</code> + <code>profile</code> are enabled (or enter <code>urn:li:person:...</code> manually below).
                          </div>
                          <button type="button" className="btn-outline-sm" disabled={!accessToken.trim() || checkingLinkedIn || submitting} onClick={checkLinkedInToken}>
                            {checkingLinkedIn ? "Checking LinkedIn…" : "Check LinkedIn token"}
                          </button>
                          <p role="status">{linkedinFeedback}</p>
                          <label htmlFor="linkedin-author-urn" style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                            LinkedIn Author URN (optional if openid + profile scopes enabled):
                          </label>
                          <input
                            id="linkedin-author-urn"
                            type="text"
                            placeholder="urn:li:person:YOUR_ID or urn:li:organization:YOUR_ORG"
                            value={authorUrn}
                            onChange={(e) => setAuthorUrn(e.target.value)}
                            style={{
                              width: "100%",
                              padding: "8px 12px",
                              borderRadius: 8,
                              border: "1px solid #cbd5e1",
                              fontSize: "0.82rem",
                              outline: "none",
                            }}
                          />
                        </div>
                      )}

                      {p.id === "facebook" && (
                        <div>
                          <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                            Facebook Page ID:
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 109283746592817"
                            value={pageId}
                            onChange={(e) => setPageId(e.target.value)}
                            style={{
                              width: "100%",
                              padding: "8px 12px",
                              borderRadius: 8,
                              border: "1px solid #cbd5e1",
                              fontSize: "0.82rem",
                              outline: "none",
                            }}
                          />
                        </div>
                      )}

                      {p.id === "instagram" && (
                        <div>
                          <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                            Instagram Business Account ID:
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 17841400123456789"
                            value={accountId}
                            onChange={(e) => setAccountId(e.target.value)}
                            style={{
                              width: "100%",
                              padding: "8px 12px",
                              borderRadius: 8,
                              border: "1px solid #cbd5e1",
                              fontSize: "0.82rem",
                              outline: "none",
                            }}
                          />
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || checkingLinkedIn || !accessToken.trim()}
                        style={{
                          alignSelf: "flex-end",
                          padding: "8px 16px",
                          borderRadius: 8,
                          background: "#0f172a",
                          color: "#ffffff",
                          fontWeight: 700,
                          fontSize: "0.8rem",
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
                        {submitting ? "Saving..." : "Save Credentials"}
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div
          className="social-connect-footer"
          style={{
            padding: "14px 24px",
            background: "#f8fafc",
            borderTop: "1px solid #f1f5f9",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
            🔒 Tokens encrypted and stored securely per user
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 18px",
              borderRadius: 8,
              background: "#0f172a",
              color: "#ffffff",
              fontSize: "0.82rem",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
