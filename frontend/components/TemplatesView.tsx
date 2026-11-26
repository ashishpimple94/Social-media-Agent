"use client";

import React from "react";
import { renderCategoryIcon, LayoutTemplate, ArrowRight } from "./Icons";

interface TemplatesViewProps {
  onLoadTemplate: (topicId: string, subId: string) => void;
}

export const CAMPAIGN_TEMPLATES = [
  {
    id: "tpl-1",
    topicId: "festivals",
    subId: "diwali",
    badge: "Festive Royalty",
    title: "Diwali 24K Gold Commercial Greeting",
    tagline: "Handcrafted brass diyas, marigold rangoli, and 3D metallic gold typography.",
    industry: "Consumer Brand / Retail",
    objective: "Community Goodwill & Festive Retention",
    platform: "Instagram 1:1 Feed",
    style: "Luxury Commercial",
    colors: ["#180e04", "#d97706", "#fbbf24"],
    icon: "🪔",
  },
  {
    id: "tpl-2",
    topicId: "tech",
    subId: "tech_innovation",
    badge: "Recruitment Hero",
    title: "Bangalore Senior AI Engineer Hiring Campaign",
    tagline: "Modern architectural tech lab interior with glassmorphic UI floating blueprints.",
    industry: "DeepTech / AI Foundation Lab",
    objective: "Recruitment & Talent Acquisition",
    platform: "LinkedIn 1:1 Post",
    style: "Cinematic",
    colors: ["#0f172a", "#f59e0b", "#38bdf8"],
    icon: "🚀",
  },
  {
    id: "tpl-3",
    topicId: "tech",
    subId: "saas_products",
    badge: "SaaS Launch",
    title: "Smart Autonomous Scheduling Feature Launch",
    tagline: "Glassmorphic tablet standing on obsidian pedestal with glowing calendar analytics.",
    industry: "B2B SaaS / Marketing Tech",
    objective: "Product Launch & Trial Conversions",
    platform: "LinkedIn 1:1 Post",
    style: "3D Product Advertisement",
    colors: ["#0f172a", "#3b82f6", "#10b981"],
    icon: "📊",
  },
  {
    id: "tpl-4",
    topicId: "tech",
    subId: "billboard_3d",
    badge: "3D Anamorphic",
    title: "Times Square 3D Curved Billboard Spectacle",
    tagline: "Optical depth visual bursting through curved LED screen on skyscraper facade.",
    industry: "High-Tech / Media Agency",
    objective: "Category Dominance & Brand Prestige",
    platform: "Instagram 1:1 Feed",
    style: "3D Anamorphic Billboard",
    colors: ["#050505", "#ff7a2e", "#3b82f6"],
    icon: "🏙️",
  },
  {
    id: "tpl-5",
    topicId: "festivals",
    subId: "thanksgiving",
    badge: "Gratitude",
    title: "Thanksgiving Customer Gratitude Harvest Visual",
    tagline: "Warm candlelight reflections on mahogany table with golden maple leaves.",
    industry: "Creative Software / Technology",
    objective: "Customer Appreciation & Brand Affinity",
    platform: "LinkedIn 1:1 Post",
    style: "Photorealistic",
    colors: ["#451a03", "#b45309", "#fef3c7"],
    icon: "🦃",
  },
  {
    id: "tpl-6",
    topicId: "food",
    subId: "fine_dining",
    badge: "Michelin Artistry",
    title: "Fine Dining Seared Wagyu Gastronomy",
    tagline: "Truffle reduction and microgreens on dark slate ceramic dish with candle bokeh.",
    industry: "Hospitality & Restaurant",
    objective: "Direct Table Bookings & Brand Prestige",
    platform: "Instagram 1:1 Feed",
    style: "Studio Product",
    colors: ["#1c1917", "#7f1d1d", "#fef08a"],
    icon: "🍷",
  },
  {
    id: "tpl-7",
    topicId: "fashion",
    subId: "luxury_fashion",
    badge: "Vogue Editorial",
    title: "Autumn / Winter Cashmere Couture Runway",
    tagline: "Double-faced camel cashmere overcoat on raw concrete architectural runway.",
    industry: "Luxury Fashion & Apparel",
    objective: "Runway Launch & Direct Sales",
    platform: "Instagram 4:5 Portrait",
    style: "Editorial Fashion",
    colors: ["#1c1917", "#78350f", "#f5f5f4"],
    icon: "🧥",
  },
  {
    id: "tpl-8",
    topicId: "realestate",
    subId: "luxury_properties",
    badge: "Architectural Digest",
    title: "Coastal Modern Villa Infinity Pool Sanctuary",
    tagline: "Cliffside cantilevered concrete balconies with panoramic sunset ocean horizons.",
    industry: "Luxury Real Estate",
    objective: "High-Net-Worth Lead Generation",
    platform: "Instagram 4:5 Portrait",
    style: "Luxury Commercial",
    colors: ["#09090b", "#d97706", "#38bdf8"],
    icon: "🏰",
  },
  {
    id: "tpl-9",
    topicId: "motivation",
    subId: "self_improvement",
    badge: "Kaizen Philosophy",
    title: "1% Better Every Day Spiral Architecture",
    tagline: "Monumental stone staircase ascending into warm soft golden sky with minimal space.",
    industry: "Education / Productivity Coaching",
    objective: "High Viral Sharing & Dwell Time",
    platform: "Instagram 4:5 Portrait",
    style: "Minimalist",
    colors: ["#1c1917", "#f59e0b", "#fafaf9"],
    icon: "🌱",
  },
];

export function TemplatesView({ onLoadTemplate }: TemplatesViewProps) {
  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header-banner">
        <div className="banner-left">
          <div className="banner-badge-row">
            <span className="badge-pill">📐 CAMPAIGN BLUEPRINTS</span>
            <span className="badge-pill-outline">{CAMPAIGN_TEMPLATES.length} Battle-Tested Templates</span>
          </div>
          <h1 className="view-page-title">Ready-to-Use High-Converting Templates</h1>
          <p className="view-page-desc">
            One-click campaign blueprints calibrated for organic virality, executive prestige, and direct conversion.
          </p>
        </div>
      </div>

      {/* Grid of Templates */}
      <div className="templates-grid">
        {CAMPAIGN_TEMPLATES.map((tpl) => (
          <div key={tpl.id} className="template-card">
            <div className="template-header">
              <span className="template-icon">{renderCategoryIcon(tpl.topicId, 22)}</span>
              <span className="template-badge">{tpl.badge}</span>
            </div>

            <h3 className="template-title">{tpl.title}</h3>
            <p className="template-tagline">{tpl.tagline}</p>

            <div className="template-meta-list">
              <div className="meta-item">
                <span className="meta-label">Industry:</span>
                <span className="meta-val">{tpl.industry}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Objective:</span>
                <span className="meta-val">{tpl.objective}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Format:</span>
                <span className="meta-val">{tpl.platform}</span>
              </div>
            </div>

            <div className="template-colors-row">
              <span className="color-label">Palette:</span>
              <div className="color-dots-flex">
                {tpl.colors.map((c, i) => (
                  <span key={i} className="color-dot" style={{ background: c }} title={c} />
                ))}
              </div>
            </div>

            <button
              type="button"
              className="action-btn primary full-width"
              onClick={() => onLoadTemplate(tpl.topicId, tpl.subId)}
            >
              🚀 Load Template into Studio →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
