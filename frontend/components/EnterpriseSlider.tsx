"use client";

import React, { useState, useEffect } from "react";
import { SocialIcon } from "./SocialIcons";
import { BrandLogoWatermark, DEFAULT_LOGO_CONFIG, LogoConfig } from "./BrandLogo";

export interface EnterpriseCampaignSlide {
  id: string;
  category: "Festive" | "Hiring" | "Catalog" | "Billboard" | "MetaAd" | "Milestone";
  badge: string;
  title: string;
  channel: "LinkedIn" | "Instagram" | "Facebook";
  imageUrl: string;
  rawPrompt: string;
  enhancedPrompt: string;
  caption: string;
  hashtags: string;
  impressions: string;
  ctr: string;
  approved: boolean;
}

const DEFAULT_SLIDES: EnterpriseCampaignSlide[] = [
  {
    id: "slide-1",
    category: "Festive",
    badge: "Brand Festive Greeting",
    title: "Happy Holi 2026 — Organic Gulal & Gold Embossed Card",
    channel: "Instagram",
    imageUrl: "/backend/static/images/test_holi_real.png",
    rawPrompt: "/festive: Happy Holi, festival of colors, vibrant brand greeting",
    enhancedPrompt: "Prestigious commercial brand greeting card for Holi festival of colors: artistic dynamic freeze-frame explosion of vibrant organic gulal powders in electric magenta, golden yellow, and cyan around elegant metallic 3D typography Happy Holi, clean luxury studio backdrop, soft golden hour rim lighting, ultra-sharp powder texture particles, 8k commercial advertising, no people",
    caption: "Fill your feed with vibrant energy and color! Happy Holi from all of us at Metrova. May your journey be as vibrant and joyful as this festival. ✨🎨",
    hashtags: "#Holi2026 #FestivalOfColors #HappyHoli #BrandGreeting #MetrovaAI",
    impressions: "48.2K",
    ctr: "4.8%",
    approved: true,
  },
  {
    id: "slide-2",
    category: "Hiring",
    badge: "Executive Recruitment Poster",
    title: "Lead UI/UX Product Designer — Design Systems Lab",
    channel: "LinkedIn",
    imageUrl: "/backend/static/images/1c55cadd23144d0c89472bad3c43ec5f.png",
    rawPrompt: "/hiring: High-impact modern recruitment hiring poster design for Lead UI/UX Product Designer",
    enhancedPrompt: "High-impact modern recruitment hiring poster design for Lead UI/UX Product Designer, sleek glassmorphism UI wireframe layers floating in negative space, dark obsidian backdrop with warm electric amber accents, bold layout space for typography, award-winning agency poster, 8k graphic design, no people",
    caption: "We are expanding our autonomous design lab! Metrova is hiring a Lead UI/UX Product Designer to shape the future of agentic creative tools. Remote-first, competitive equity, world-class team. 🚀",
    hashtags: "#Hiring #DesignJobs #ProductDesign #UIUX #DesignSystems #TechCareers",
    impressions: "34.1K",
    ctr: "6.2%",
    approved: true,
  },
  {
    id: "slide-3",
    category: "Catalog",
    badge: "Product Catalog Hero",
    title: "Artisan Reserve Espresso — 45° Hero Studio Shoot",
    channel: "Instagram",
    imageUrl: "/backend/static/images/0023d71d0adf4922b3eee678775523ea.png",
    rawPrompt: "/catalog: Artisan whole-bean dark roast coffee packaging hero",
    enhancedPrompt: "Clean commercial product hero catalog studio shoot on soft neutral gradient backdrop, front 45-degree angle, sharp commercial detail, matte black foil pouch, golden foil typography, scattered roasted arabica coffee beans, Hasselblad 100mm macro lens, 8k commercial detail",
    caption: "Crafted for early mornings and late breakthroughs. Discover the new Artisan Reserve Espresso by Metrova Coffee Lab. Freshly roasted, ethically sourced.",
    hashtags: "#ArtisanCoffee #CoffeeRoasters #ProductPhotography #CommercialCatalog #StudioShoot",
    impressions: "29.8K",
    ctr: "5.1%",
    approved: false,
  },
  {
    id: "slide-4",
    category: "Billboard",
    badge: "3D Anamorphic Display",
    title: "Times Square 3D Corner Pop-Out Visual",
    channel: "Facebook",
    imageUrl: "/backend/static/images/09a383e858f94834b88d8fcea5c19a9c.png",
    rawPrompt: "/3dbillboard: Luxury wireless audio headphones popping out of corner screen",
    enhancedPrompt: "Spectacular 3D anamorphic curved digital billboard screen on modern metropolitan corner, audio headset dynamically bursting out of screen boundaries with optical illusion depth, bustling city intersection below, dramatic architectural twilight lighting, volumetric raycasting, hyper-photorealistic reflections",
    caption: "Step into dimensional sound. Our newest spatial audio headset breaking through the noise in downtown New York. Experience sound without boundaries. 🎧",
    hashtags: "#SpatialAudio #3DBillboard #Anamorphic #OutdoorAdvertising #Innovation",
    impressions: "72.4K",
    ctr: "7.4%",
    approved: true,
  },
  {
    id: "slide-5",
    category: "MetaAd",
    badge: "Meta High-CTR Ad",
    title: "Q4 Enterprise Access — 20% Off Ribbon Ad",
    channel: "Facebook",
    imageUrl: "/backend/static/images/177fa5e9da1c48bba4aa7ba1fd1a10ba.png",
    rawPrompt: "/metaad: Flash 20% access across our entire new lineup",
    enhancedPrompt: "Clean commercial conversion social media ad, bold ribbon banner with 20% OFF announcement, high-contrast studio background, vibrant focal point, generous typography negative space, premium luxury commercial style",
    caption: "Flash Access: Save 20% across our entire autonomous campaign platform this week only. Empower your social team with human-in-the-loop AI. Tap below to claim. ⚡",
    hashtags: "#FlashSale #EnterpriseSaaS #MarketingAutomation #SocialMediaGrowth",
    impressions: "51.6K",
    ctr: "8.9%",
    approved: false,
  },
  {
    id: "slide-6",
    category: "Milestone",
    badge: "Corporate Milestone",
    title: "Celebrating 1 Million Autonomous Posts Dispatched",
    channel: "LinkedIn",
    imageUrl: "/backend/static/images/2c7212441a2f48119627f20a2869aaba.png",
    rawPrompt: "/premiumshowcase: Modern architectural milestone tribute with geometric glass",
    enhancedPrompt: "Prestigious corporate architectural celebration showcase, floating geometric glass crystal monolith with glowing laser etched numerals 1,000,000, dramatic rim lighting, obsidian granite pedestal, elegant executive aesthetic",
    caption: "Today we crossed a major milestone: 1,000,000 on-brand social media posts generated and approved across 52 languages. Thank you to our global enterprise partners! 🥂",
    hashtags: "#Milestone #CompanyGrowth #AIInnovation #EnterpriseMarketing #Metrova",
    impressions: "63.9K",
    ctr: "6.8%",
    approved: true,
  },
];

interface EnterpriseSliderProps {
  logoConfig?: LogoConfig;
  onApprovePost?: (post: {
    title: string;
    caption: string;
    channel: "LinkedIn" | "Instagram" | "Facebook";
    imageTag: string;
  }) => void;
}

export function EnterpriseSlider({
  logoConfig = DEFAULT_LOGO_CONFIG,
  onApprovePost,
}: EnterpriseSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [approvedMap, setApprovedMap] = useState<Record<string, boolean>>({
    "slide-1": true,
    "slide-2": true,
    "slide-4": true,
    "slide-6": true,
  });

  const slides = DEFAULT_SLIDES;
  const currentSlide = slides[currentIndex];

  // Optional autoplay
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPlaying, slides.length]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const toggleApproval = (id: string) => {
    const newState = !approvedMap[id];
    setApprovedMap((prev) => ({ ...prev, [id]: newState }));
    if (newState && onApprovePost) {
      onApprovePost({
        title: currentSlide.title,
        caption: currentSlide.caption,
        channel: currentSlide.channel,
        imageTag: currentSlide.badge,
      });
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  return (
    <div className="enterprise-slider-wrap">
      {/* Top Header Bar */}
      <div className="enterprise-slider-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.74rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#dc5309", background: "rgba(220, 83, 9, 0.12)", padding: "3px 10px", borderRadius: 999 }}>
            ENTERPRISE CAMPAIGN SHOWCASE
          </span>
          <span style={{ fontSize: "0.82rem", color: "#8c7a6e", fontWeight: 600 }}>
            Slide {currentIndex + 1} of {slides.length}
          </span>
        </div>

        {/* Controls: Autoplay, Compare, Prev/Next */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            className="slider-tool-btn"
            onClick={() => setCompareMode(!compareMode)}
            title="Toggle prompt vs output comparison"
          >
            {compareMode ? "🖼️ Visual View" : "⚖️ Compare Prompt"}
          </button>

          <button
            type="button"
            className="slider-tool-btn"
            onClick={() => setIsPlaying(!isPlaying)}
            title="Autoplay carousel"
          >
            {isPlaying ? "⏸️ Pause" : "▶️ Autoplay"}
          </button>

          <button
            type="button"
            className="slider-arrow-btn"
            onClick={handlePrev}
            aria-label="Previous slide"
          >
            ←
          </button>
          <button
            type="button"
            className="slider-arrow-btn"
            onClick={handleNext}
            aria-label="Next slide"
          >
            →
          </button>
        </div>
      </div>

      {/* Main Slide Card */}
      <div className="enterprise-slide-body">
        {/* Left / Top: Visual Frame */}
        <div className="enterprise-slide-visual-stage">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentSlide.imageUrl}
            alt={currentSlide.title}
            className="enterprise-slide-img"
          />

          {/* Real Placed Vector Logo */}
          <BrandLogoWatermark config={logoConfig} />

          {/* Channel Tag Badge */}
          <div className="enterprise-channel-pill">
            <SocialIcon channel={currentSlide.channel} size={14} />
            <span>{currentSlide.channel} Native</span>
          </div>

          {/* Metrics Pill Overlay */}
          <div className="enterprise-metrics-pill">
            <span>👁️ {currentSlide.impressions} Views</span>
            <span>🎯 {currentSlide.ctr} CTR</span>
          </div>
        </div>

        {/* Right / Bottom: Campaign Content & Actions */}
        <div className="enterprise-slide-content">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#dc5309", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {currentSlide.badge}
            </span>
            <span className={`fortnight-tag ${approvedMap[currentSlide.id] ? "approved" : "needs-ok"}`}>
              {approvedMap[currentSlide.id] ? "✓ Approved to Queue" : "Needs Review"}
            </span>
          </div>

          <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#1d140e", margin: "6px 0 10px" }}>
            {currentSlide.title}
          </h3>

          {compareMode ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.8rem", background: "#faf4ed", padding: 14, borderRadius: 12, border: "1px solid #f0dfd2" }}>
              <div>
                <strong style={{ color: "#dc5309", display: "block", fontSize: "0.72rem", textTransform: "uppercase" }}>Original Brief:</strong>
                <span style={{ color: "#6f5f54", fontFamily: "monospace" }}>{currentSlide.rawPrompt}</span>
              </div>
              <div style={{ paddingTop: 8, borderTop: "1px solid #f0dfd2" }}>
                <strong style={{ color: "#157a4b", display: "block", fontSize: "0.72rem", textTransform: "uppercase" }}>Enhanced 8K Diffusion Directive:</strong>
                <span style={{ color: "#2b1d14" }}>{currentSlide.enhancedPrompt}</span>
              </div>
            </div>
          ) : (
            <>
              <div style={{ background: "#faf4ed", border: "1px solid #f0dfd2", borderRadius: 12, padding: 14, marginBottom: 12 }}>
                <p style={{ fontSize: "0.85rem", color: "#2b1d14", margin: 0, lineHeight: 1.5 }}>
                  &ldquo;{currentSlide.caption}&rdquo;
                </p>
                <div style={{ fontSize: "0.78rem", color: "#1877f2", fontWeight: 600, marginTop: 8 }}>
                  {currentSlide.hashtags}
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
                <div className="slide-stat-badge">
                  <span>Engine:</span>
                  <strong>OpenAI gpt-image-1</strong>
                </div>
                <div className="slide-stat-badge">
                  <span>Resolution:</span>
                  <strong>1024×1024 RGB</strong>
                </div>
                <div className="slide-stat-badge">
                  <span>Watermark:</span>
                  <strong>0 External (Clean)</strong>
                </div>
              </div>
            </>
          )}

          {/* Action Row */}
          <div style={{ display: "flex", gap: 8, marginTop: "auto", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-primary-blue"
              style={{
                flex: "1 1 auto",
                background: approvedMap[currentSlide.id] ? "#f0dfd2" : "#157a4b",
                color: approvedMap[currentSlide.id] ? "#6f5f54" : "#ffffff",
                fontSize: "0.82rem",
                height: 38,
              }}
              onClick={() => toggleApproval(currentSlide.id)}
            >
              {approvedMap[currentSlide.id] ? "✓ Approved (Click to Revoke)" : "👍 1-Tap Approve"}
            </button>

            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: "0.82rem", height: 38, padding: "0 14px" }}
              onClick={() => copyText(`${currentSlide.caption}\n\n${currentSlide.hashtags}`)}
            >
              {copiedCaption ? "✓ Copied" : "📋 Copy Copy"}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Thumbnail / Indicator Pills */}
      <div className="enterprise-slider-indicators">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            className={`slider-pill-indicator ${idx === currentIndex ? "active" : ""}`}
            onClick={() => setCurrentIndex(idx)}
            title={s.title}
          >
            <span>{s.category}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
