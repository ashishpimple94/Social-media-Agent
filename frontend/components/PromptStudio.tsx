"use client";

import React, { useState, useEffect, useRef } from "react";
import creditStyles from "./CreditNotice.module.css";
import { TOPIC_CATEGORIES, TopicCategory, TopicSubcategory } from "../lib/promptCategories";
import { PLATFORM_PRESETS, PlatformPreset, VISUAL_STYLES, CAMPAIGN_OBJECTIVES } from "../lib/platformPresets";
import { brandKitFromProfile } from "../lib/brandKitStorage";
import { buildCategoryPrompts, buildMarketingPrompts, PROMPT_PLATFORMS } from "../lib/dashboardPrompts";
import { BrandVisualBuilder, type BrandVisualSelection } from "./BrandVisualBuilder";
import {
  transformPromptClientSide,
  PromptTransformAction,
  calculatePromptStrength,
} from "../lib/promptEngine";
import { GenerationRequest, type HiringBrief, enhancePromptApi } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import {
  Sparkles,
  Wand2,
  RefreshCw,
  Eye,
  Star,
  Zap,
  Tag,
  SlidersHorizontal,
  TrendingUp,
  Layers,
  Activity,
  Image as ImageIcon,
  renderPlatformPresetIcon,
  renderCategoryIcon,
} from "./Icons";

interface PromptStudioProps {
  onSubmit: (request: GenerationRequest) => Promise<void>;
  busy: boolean;
  onApplyPromptToResult?: (sub: TopicSubcategory) => void;
  initialTopicId?: string;
  initialSubId?: string;
  initialPrompt?: string;
  initialPresetId?: string;
  initialHiring?: HiringBrief;
}

// A category is a starting point, not one universal prompt for every brand.
function accountStarter(sub: TopicSubcategory, brand: ReturnType<typeof brandKitFromProfile>, accountId?: string): string {
  const approaches = ["a clear focal point and intentional negative space", "a layered editorial layout", "an asymmetric composition with visual rhythm", "a distinct framing approach", "a balanced composition with restrained supporting details", "an emphasis on depth and texture"];
  const index = Array.from(`${accountId || ""}:${sub.name}`).reduce((hash, ch) => (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0, 0) % approaches.length;
  const approach = `When compatible with the brief, explore ${approaches[index]}.`;
  const details = [
    brand.brandName && `Brand: ${brand.brandName}`,
    brand.industry && `Industry: ${brand.industry}`,
    brand.products?.length && `Products/services: ${brand.products.slice(0, 4).join("; ")}`,
    brand.targetAudience && `Audience: ${brand.targetAudience}`,
    brand.brandName && brand.brandTone && `Tone: ${brand.brandTone}`,
  ].filter(Boolean).join(". ").slice(0, 700);
  if (!details) return `${sub.defaultPrompt.slice(0, 1800)} ${approach}`;
  return `Create a ${sub.name} social media visual. ${details}. Adapt the subject and visual direction to this brand and the selected topic. Do not invent offers or on-image brand copy. ${approach}`;
}

export function PromptStudio({
  onSubmit,
  busy,
  onApplyPromptToResult,
  initialTopicId,
  initialSubId,
  initialPrompt,
  initialPresetId,
  initialHiring,
}: PromptStudioProps) {
  const { user } = useAuth();
  const tokensRemaining = user?.tokens_remaining ?? Math.max(0, (user?.tokens_total ?? 0) - (user?.tokens_used ?? 0));

  // Brand Kit State
  const brandKit = brandKitFromProfile(user?.brand_profile);

  // Category & Subcategory Selection
  const [selectedCategory, setSelectedCategory] = useState<TopicCategory>(() => {
    if (initialTopicId) {
      const match = TOPIC_CATEGORIES.find((c) => c.id === initialTopicId);
      if (match) return match;
    }
    return TOPIC_CATEGORIES[0];
  });

  const [selectedSubcategory, setSelectedSubcategory] = useState<TopicSubcategory>(() => {
    if (initialSubId && selectedCategory) {
      const match = selectedCategory.subcategories.find((s) => s.id === initialSubId);
      if (match) return match;
    }
    return selectedCategory.subcategories[0];
  });
  const [topicSearch, setTopicSearch] = useState("");
  const normalizedTopicSearch = topicSearch.trim().toLocaleLowerCase();
  const visibleTopics = selectedCategory.subcategories.filter((topic) =>
    `${topic.name} ${topic.tagline} ${topic.hashtags}`.toLocaleLowerCase().includes(normalizedTopicSearch)
  );

  // Platform Preset Selection
  const [selectedPreset, setSelectedPreset] = useState<PlatformPreset>(() =>
    PLATFORM_PRESETS.find((preset) => preset.id === initialPresetId) ?? PLATFORM_PRESETS[0]
  );
  const [customWidth, setCustomWidth] = useState<number>(1024);
  const [customHeight, setCustomHeight] = useState<number>(1024);
  const [customPlatform, setCustomPlatform] = useState("instagram");
  const [useVisualPalette, setUseVisualPalette] = useState(true);
  const [brandVisual, setBrandVisual] = useState<BrandVisualSelection>();
  const isCustomSize = selectedPreset.id === "custom";
  const invalidSize = isCustomSize && [customWidth, customHeight].some((size) => size < 256 || size > 1024 || size % 64 !== 0);

  // Style & Objective
  const [selectedStyle, setSelectedStyle] = useState<string>("AI Memory");
  const [selectedObjective, setSelectedObjective] = useState<string>("Brand Awareness");
  const [numVariations, setNumVariations] = useState<number>(1);
  const generationCost = 10 * numVariations;

  // Prompt Fields
  const [prompt, setPrompt] = useState<string>(initialPrompt?.trim() || accountStarter(selectedSubcategory, brandKit, user?.id));
  const [hiring, setHiring] = useState(initialHiring);
  const [negativePrompt, setNegativePrompt] = useState<string>(selectedSubcategory.negativePrompt || "");
  const [steps, setSteps] = useState<number>(20);
  const [seed, setSeed] = useState<string>("");
  const [guidanceScale, setGuidanceScale] = useState<number>(7.5);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [transforming, setTransforming] = useState<boolean>(false);

  // Computed Prompt Quality & Strength
  const promptStrength = calculatePromptStrength(prompt);

  // Sync when initial props change
  useEffect(() => {
    if (initialTopicId) {
      const cat = TOPIC_CATEGORIES.find((c) => c.id === initialTopicId);
      if (cat) {
        setSelectedCategory(cat);
        const sub = initialSubId
          ? cat.subcategories.find((s) => s.id === initialSubId) || cat.subcategories[0]
          : cat.subcategories[0];
        setSelectedSubcategory(sub);
        setPrompt(accountStarter(sub, brandKit, user?.id));
        if (sub.negativePrompt) setNegativePrompt(sub.negativePrompt);
      }
    }
  }, [initialTopicId, initialSubId]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  // Handle switching category
  const handleSelectCategory = (cat: TopicCategory) => {
    setBrandVisual(undefined);
    setUseVisualPalette(true);
    setTopicSearch("");
    setHiring(undefined);

    setSelectedCategory(cat);
    const sub = cat.subcategories[0];
    setSelectedSubcategory(sub);
    setPrompt(accountStarter(sub, brandKit, user?.id));
    if (sub.negativePrompt) setNegativePrompt(sub.negativePrompt);
    // Keep the user-selected style (including AI Memory) across category changes.
    if (onApplyPromptToResult) onApplyPromptToResult(sub);
  };

  // Handle switching subcategory
  const handleSelectSubcategory = (sub: TopicSubcategory) => {
    setBrandVisual(undefined);
    setUseVisualPalette(true);
    setHiring(undefined);

    setSelectedSubcategory(sub);
    setPrompt(accountStarter(sub, brandKit, user?.id));
    const preset = PLATFORM_PRESETS.find((item) => item.id === sub.recommendedPlatform);
    if (preset) setSelectedPreset(preset);
    if (sub.negativePrompt) setNegativePrompt(sub.negativePrompt);
    if (sub.recommendedStyle) setSelectedStyle(sub.recommendedStyle);
    if (onApplyPromptToResult) onApplyPromptToResult(sub);
  };

  const applyBrandVisual = (selection: BrandVisualSelection) => {
    setHiring(undefined);

    setUseVisualPalette(selection.usePalette);
    setBrandVisual(selection);
    setPrompt(selection.prompt);
    setNegativePrompt("");
    setSelectedStyle(selection.style);
    const preset = PLATFORM_PRESETS.find((item) => item.id === selection.presetId);
    if (preset) setSelectedPreset(preset);
  };

  const planned = useRef<{ prompt: string; context: string; caption: string; hashtags: string } | undefined>(undefined);
  const planningContext = JSON.stringify({
    user: user?.id, platform: isCustomSize ? customPlatform : selectedPreset.platform,
    brand: user?.brand_profile, objective: selectedObjective, style: selectedStyle, useVisualPalette,
  });

  // Prompt Transform Action Handler
  const handleTransformPrompt = async (action: PromptTransformAction) => {
    if (busy || transforming) return;
    setTransforming(true);

    try {
      if (action === "generate" && (hiring || brandVisual)) {
        setPrompt(brandVisual?.prompt ?? accountStarter(selectedSubcategory, brandKit, user?.id));
      } else {
        // Try backend AI enhancement if "improve" or "creative"
        if (!hiring && !brandVisual && (action === "generate" || action === "improve" || action === "creative")) {
          const input = action === "generate" ? accountStarter(selectedSubcategory, brandKit, user?.id) : prompt;
          try {
            const res = await enhancePromptApi(input, [isCustomSize ? customPlatform : selectedPreset.platform], {
              brand_name: brandKit.brandName,
              brand_tone: brandKit.brandTone,
              industry: brandKit.industry,
              target_audience: brandKit.targetAudience,
              product_service: (brandKit.products || []).join("; ").slice(0, 800),
              objective: selectedObjective,
              creative_style: selectedStyle,
              brand_colors: useVisualPalette ? [brandKit.primaryColor, brandKit.secondaryColor, brandKit.accentColor] : undefined,
            });
            if (res.enhanced_prompt) {
              planned.current = { prompt: res.enhanced_prompt.trim(), context: planningContext, caption: res.caption, hashtags: res.hashtags };
              setPrompt(res.enhanced_prompt);
              setTransforming(false);
              return;
            }
          } catch {
            // Keep a useful account-specific starter when the remote planner is unavailable.
            if (action === "generate") setPrompt(input);
            return;
          }
        }
        // Client-side intelligent rule transform
        const transformed = transformPromptClientSide(prompt, action, brandKit, selectedStyle === "AI Memory" ? "" : selectedStyle);
        setPrompt(transformed);
      }
    } finally {
      setTransforming(false);
    }
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || busy || invalidSize || tokensRemaining < generationCost) return;

    const width = selectedPreset.id === "custom" ? customWidth : selectedPreset.width;
    const height = selectedPreset.id === "custom" ? customHeight : selectedPreset.height;
    const parsedSeed = seed.trim() !== "" ? parseInt(seed.trim(), 10) : undefined;
    const useBrandKit = !hiring || hiring.company.trim().toLowerCase() === brandKit.brandName.trim().toLowerCase();

    const previous = planned.current;
    const alreadyPlanned = !hiring && !brandVisual && previous?.prompt === prompt.trim() && previous.context === planningContext;
    const requestPayload: GenerationRequest = {
      prompt: prompt.trim(),
      negative_prompt: negativePrompt.trim() ? negativePrompt.trim() : undefined,
      width,
      height,
      steps,
      guidance_scale: guidanceScale,
      seed: parsedSeed !== undefined && !isNaN(parsedSeed) ? parsedSeed : undefined,
      num_images: numVariations,
      enhance_prompt: !alreadyPlanned,
      channels: [isCustomSize ? customPlatform : selectedPreset.platform],
      caption: alreadyPlanned ? previous?.caption : undefined,
      hashtags: alreadyPlanned ? previous?.hashtags : undefined,
      social_format: isCustomSize ? (width === height ? "square" : width > height ? "landscape" : "portrait") : selectedPreset.formatKey,
      campaign_name: hiring ? `Hiring: ${hiring.role}` : brandVisual?.title ?? `${selectedCategory.name} - ${selectedSubcategory.name} Campaign`,
      brand_name: hiring?.company ?? (brandKit.brandName || "Your brand"),
      tone_of_voice: useBrandKit ? brandKit.brandTone : undefined,
      industry: useBrandKit ? brandKit.industry : undefined,
      target_audience: useBrandKit ? brandKit.targetAudience : undefined,
      objective: selectedObjective,
      creative_style: selectedStyle,
      brand_colors: useBrandKit && useVisualPalette ? [brandKit.primaryColor, brandKit.secondaryColor, brandKit.accentColor] : undefined,
      cta: undefined,
      hiring: hiring ? { ...hiring, use_brand_kit: useBrandKit } : undefined,
      brand_visual_format: brandVisual?.format,
      product_service: brandVisual?.subject || (useBrandKit ? (brandKit.products || []).join("; ").slice(0, 800) : undefined),
    };

    await onSubmit(requestPayload);
  };

  return (
    <form className="prompt-studio-form" onSubmit={handleSubmit} noValidate>
      {!hiring && <BrandVisualBuilder brandKit={brandKit} onApply={applyBrandVisual} />}
      {hiring && (
        <section className="studio-card" aria-label="Hiring details">
          <h3 className="card-title">{hiring.role} · {hiring.company}</h3>
          <p className="card-desc">{hiring.department} · {hiring.location}</p>
          <p className="card-desc">The hiring caption uses these opening details. The editable prompt controls the visual.</p>
        </section>
      )}
      {/* 1. TOPIC SELECTION (10 Categories) */}
      <div className="studio-card">
        <div className="card-header-row">
          <div className="header-icon-title">
            <Sparkles size={20} color="#ea580c" />
            <div>
              <h3 className="card-title">Select Content Category</h3>
              <p className="card-desc">{selectedCategory.description}</p>
            </div>
          </div>
          <span className="category-pill-active">{selectedCategory.name}</span>
        </div>

        {/* 10 Category Tabs */}
        <div className="category-tabs-grid">
          {TOPIC_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory.id === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`category-tab-btn ${isSelected ? "selected" : ""}`}
              aria-pressed={isSelected}
                onClick={() => handleSelectCategory(cat)}
              >
                <span className="cat-tab-icon">{renderCategoryIcon(cat.id, 16)}</span>
                <span className="cat-tab-name">{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Subcategories Chips */}
        <div className="subcategory-section">
          <label className="input-label-sm" htmlFor="studio-topic-search">Choose Topic / Theme</label>
          <input
            id="studio-topic-search"
            className="form-input studio-topic-search"
            type="search"
            placeholder={`Search ${selectedCategory.subcategories.length} topics`}
            value={topicSearch}
            onChange={(event) => setTopicSearch(event.target.value)}
          />
          <div className="subcategory-chips-wrap">
            {visibleTopics.map((sub) => {
              const isSelected = selectedSubcategory.id === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  className={`sub-chip-btn ${isSelected ? "selected" : ""}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectSubcategory(sub)}
                >
                  <span>{sub.name}</span>
                </button>
              );
            })}
          </div>
          {!visibleTopics.length && <p className="card-desc" role="status">No topics match your search.</p>}
        </div>
      </div>

      {/* 2. SOCIAL MEDIA PLATFORM & ASPECT RATIO */}
      <div className="studio-card">
        <div className="card-header-row">
          <div className="header-icon-title">
            <SlidersHorizontal size={20} color="#ea580c" />
            <div>
              <h3 className="card-title">Social Media Platform & Dimensions</h3>
              <p className="card-desc">Automatically calibrated aspect ratios for in-feed dwell time.</p>
            </div>
          </div>
          <span className="dimension-badge">
            {selectedPreset.id === "custom"
              ? `${customWidth}×${customHeight}px`
              : `${selectedPreset.width}×${selectedPreset.height}px (${selectedPreset.aspectRatio})`}
          </span>
        </div>

        <div className="platform-presets-grid">
          {PLATFORM_PRESETS.map((preset) => {
            const isSelected = selectedPreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`platform-preset-card ${isSelected ? "selected" : ""}`}
                onClick={() => {
                  if (preset.id === "custom" && ["instagram", "linkedin", "facebook"].includes(selectedPreset.platform)) {
                    setCustomPlatform(selectedPreset.platform);
                    setCustomWidth(selectedPreset.width);
                    setCustomHeight(selectedPreset.height);
                  }
                  setSelectedPreset(preset);
                }}
              >
                <div className="preset-top-row">
                  <span className="preset-icon">{renderPlatformPresetIcon(preset.id, 20)}</span>
                  <span className="preset-ratio-pill">{preset.aspectRatio}</span>
                </div>
                <div className="preset-name">{preset.name}</div>
                <div className="preset-dims">
                  {preset.width}×{preset.height}
                </div>
              </button>
            );
          })}
        </div>

        {selectedPreset.id === "custom" && (
          <div className="custom-dims-row">
            <div className="custom-dim-field">
              <label className="input-label-sm" htmlFor="studio-custom-width">Width (px)</label>
              <input
                id="studio-custom-width"
                type="number"
                min="256"
                max="1024"
                step="64"
                value={customWidth}
                onChange={(e) => setCustomWidth(parseInt(e.target.value, 10) || 1024)}
                className="input-number"
              />
            </div>
            <div className="custom-dim-field">
              <label className="input-label-sm" htmlFor="studio-custom-height">Height (px)</label>
              <input
                id="studio-custom-height"
                type="number"
                min="256"
                max="1024"
                step="64"
                value={customHeight}
                onChange={(e) => setCustomHeight(parseInt(e.target.value, 10) || 1024)}
                className="input-number"
              />
            </div>
            <label className="custom-dim-field">
              <span className="input-label-sm">Target platform</span>
              <select className="form-input" value={customPlatform} onChange={(event) => setCustomPlatform(event.target.value)}>
                <option value="instagram">Instagram</option>
                <option value="linkedin">LinkedIn</option>
                <option value="facebook">Facebook</option>
              </select>
            </label>
            {invalidSize && <p role="alert" className="card-desc">Use a width and height from 256 to 1024 pixels, in multiples of 64.</p>}
          </div>
        )}
      </div>

      {/* 3. STYLE, OBJECTIVE & VARIATIONS */}
      <div className="studio-card">
        <div className="card-header-row style-header-row">
          <div className="header-icon-title">
            <Layers size={20} color="#ea580c" />
            <div>
              <h3 className="card-title">Visual Style, Campaign Objective & Output</h3>
              <p className="card-desc">Fine-tune artistic art direction, viral hook intent, and multi-variation count.</p>
            </div>
          </div>
          <span className="style-live-chip" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Sparkles size={12} style={{ color: "var(--accent)" }} />
            <span>{VISUAL_STYLES.find((s) => s.id === selectedStyle)?.name || selectedStyle}</span>
          </span>
        </div>

        <div className="style-objective-container">
          <div className="style-objective-row">
            {/* Visual Style */}
            <div className="studio-field-box">
              <label className="input-label-sm">
                <span className="field-label-icon"><Wand2 size={13} style={{ color: "var(--accent)" }} /></span>
                <span>Visual Style:</span>
              </label>
              <div className="select-wrapper">
                <select
                  value={selectedStyle}
                  onChange={(e) => setSelectedStyle(e.target.value)}
                  className="select-custom"
                  aria-label="Select Visual Style"
                >
                  <option value="AI Memory">AI Memory · Adaptive style</option>
                  {VISUAL_STYLES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Campaign Objective */}
            <div className="studio-field-box">
              <label className="input-label-sm">
                <span className="field-label-icon"><Activity size={13} style={{ color: "var(--accent)" }} /></span>
                <span>Campaign Objective:</span>
              </label>
              <div className="select-wrapper">
                <select
                  value={selectedObjective}
                  onChange={(e) => setSelectedObjective(e.target.value)}
                  className="select-custom"
                  aria-label="Select Campaign Objective"
                >
                  {CAMPAIGN_OBJECTIVES.map((obj) => (
                    <option key={obj.id} value={obj.id}>
                      {obj.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Variations Selector (Dedicated Full-Width Row) */}
          <div className="variations-full-field">
            <div className="variations-header-row">
              <label className="input-label-sm">
                <span className="field-label-icon"><ImageIcon size={13} style={{ color: "var(--accent)" }} /></span>
                <span>Image Output:</span>
              </label>
              <span className="variations-summary-tag">
                {numVariations} {numVariations === 1 ? "Diffusion Asset" : "Variations Generated"}
              </span>
            </div>
            <div className="variations-btn-group">
              {[1, 2, 4].map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`btn-variation-opt ${numVariations === v ? "active" : ""}`}
                  disabled={10 * v > tokensRemaining}
                  onClick={() => setNumVariations(v)}
                >
                  <span className="var-opt-num">{v}</span>
                  <span className="var-opt-text">{v === 1 ? "Image" : "Variations"}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. AI PROMPT ENGINE & TRANSFORM TOOLBAR */}
      <div className="studio-card highlight-border">
        <div className="prompt-header-row">
          <div className="header-icon-title">
            <Wand2 size={20} color="#ea580c" />
            <div>
              <h3 className="card-title">Intelligent AI Prompt Engine</h3>
              <p className="card-desc">Context-aware lighting, composition, camera angles, and art direction.</p>
            </div>
          </div>
          <div className="prompt-header-meta">
            <div
              className={`prompt-strength-badge ${promptStrength.score >= 80 ? "high" : promptStrength.score >= 50 ? "medium" : "low"
                }`}
              title="Evaluates studio lighting, camera specs, composition, and detail richness"
            >
              <span className="strength-dot" />
              <span className="strength-label">
                {promptStrength.label} ({promptStrength.score}%)
              </span>
            </div>
            <span className="char-count-pill">{prompt.length} / 2000 chars</span>
          </div>
        </div>

        {/* 12 Instant Prompt Transform Tools */}
        <div className="prompt-transform-toolbar">
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("generate")}
            title="Build a starter for your current brand and category"
          >
            <Sparkles size={13} color="#ea580c" />
            <span>Generate Prompt</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn accent"
            disabled={transforming}
            onClick={() => handleTransformPrompt("improve")}
            title="Enhance lighting, clarity, and medium format details"
          >
            <Zap size={13} color="#ffffff" />
            <span>Improve Prompt</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("rewrite")}
            title="Re-frame with an alternative agency angle"
          >
            <RefreshCw size={13} color="#64748b" />
            <span>Rewrite Prompt</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("creative")}
            title="Add dramatic volumetric lighting and optical depth"
          >
            <Sparkles size={13} color="#8b5cf6" />
            <span>Make Creative</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("realistic")}
            title="Enforce Phase One 150MP studio realism"
          >
            <Eye size={13} color="#0284c7" />
            <span>Make Realistic</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("premium")}
            title="Infuse luxury minimalism and obsidian aesthetic"
          >
            <Star size={13} color="#ca8a04" />
            <span>Make Premium</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("typography")}
            title="Inject 3D embossed gold/chrome volumetric typography"
          >
            <Layers size={13} color="#f59e0b" />
            <span>3D Typography</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("trending")}
            title="Calibrate for maximum feed scroll-stop dwell time and social virality"
          >
            <TrendingUp size={13} color="#ec4899" />
            <span>Trending Viral</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("cinematic")}
            title="Anamorphic widescreen lighting with ARRI Alexa 65 cinematography"
          >
            <Eye size={13} color="#06b6d4" />
            <span>Cinematic</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("editorial")}
            title="Kinfolk & Vogue architectural styling with travertine stone and raw silk"
          >
            <Star size={13} color="#8b5cf6" />
            <span>Editorial Luxury</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("simplify")}
            title="Strip clutter for clean minimal focus"
          >
            <SlidersHorizontal size={13} color="#64748b" />
            <span>Simplify Prompt</span>
          </button>
          <button
            type="button"
            className="transform-chip-btn"
            disabled={transforming}
            onClick={() => handleTransformPrompt("brand")}
            title="Inject active Brand Kit colors and identity"
          >
            <Tag size={13} color="#16a34a" />
            <span>Add Brand Kit</span>
          </button>
        </div>

        {/* 1-Click Trending Viral Presets Bar */}
        <div className="trending-presets-bar">
          <div className="trending-presets-label">
            <TrendingUp size={13} color="#ea580c" />
            <span>Curated trending ideas in {selectedCategory.name}</span>
          </div>
          <div className="trending-presets-scroll">
            {[...buildMarketingPrompts(selectedCategory.id), ...buildCategoryPrompts(brandKit, selectedCategory.id)].map((idea) => (
              <button
                key={idea.id}
                type="button"
                className="trending-preset-chip"
                onClick={() => {
                  const sub = selectedCategory.subcategories.find((item) => item.id === idea.subId);
                  if (sub) handleSelectSubcategory(sub);

                  setPrompt(idea.prompt);
                  const matched = PLATFORM_PRESETS.find((p) => p.id === PROMPT_PLATFORMS[idea.platform].presetId);
                  if (matched) setSelectedPreset(matched);
                }}
                title={idea.prompt}
              >
                <span className="preset-chip-title">{idea.title}</span>
                <span className="preset-chip-ratio">{PROMPT_PLATFORMS[idea.platform].label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Editable Prompt Textarea */}
        <div className="textarea-container">
          <textarea
            id="studio-image-prompt"
            className="prompt-textarea"
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your social media visual or select a category above..."
            required
          />
        </div>

        {/* Negative Prompt */}
        <div className="negative-prompt-row">
          <label className="input-label-sm">Negative Prompt (Elements to avoid):</label>
          <input
            type="text"
            className="input-text-sm"
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            placeholder="e.g. human face, low quality, cartoon, watermark, distorted, text errors"
          />
        </div>

        {/* Advanced Accordion Toggle */}
        <div className="advanced-toggle-row">
          <button
            type="button"
            className="btn-link-advanced workspace-toggle-squash"
            aria-expanded={showAdvanced}
            aria-controls="studio-advanced-settings"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            <span className="workspace-toggle-track" aria-hidden="true"><span /></span>
            <span>{showAdvanced ? "Hide advanced settings" : "Advanced settings"}</span>
          </button>
        </div>

        {showAdvanced && (
          <div className="advanced-settings-panel workspace-handoff" id="studio-advanced-settings">
            <div className="grid-3-col">
              <div>
                <label className="input-label-sm">Seed (Optional):</label>
                <input
                  type="text"
                  className="input-text-sm"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  placeholder="Random or integer"
                />
              </div>
              <div>
                <label className="input-label-sm">Inference Steps: {steps}</label>
                <input
                  type="range"
                  min="15"
                  max="40"
                  value={steps}
                  onChange={(e) => setSteps(parseInt(e.target.value, 10))}
                  className="input-range"
                />
              </div>
              <div>
                <label className="input-label-sm">Guidance Scale: {guidanceScale}</label>
                <input
                  type="range"
                  min="4.0"
                  max="12.0"
                  step="0.5"
                  value={guidanceScale}
                  onChange={(e) => setGuidanceScale(parseFloat(e.target.value))}
                  className="input-range"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. PRIMARY GENERATE BUTTON & TOKEN MANAGEMENT */}
      <div className="generate-action-card">
        {/* Token Cost and Balance Indicator */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
          padding: "6px 12px",
          background: "rgba(234, 88, 12, 0.08)",
          border: "1px solid rgba(234, 88, 12, 0.2)",
          borderRadius: "8px",
          fontSize: "12px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#ea580c", fontWeight: 600 }}>
            <Zap size={13} color="#ea580c" />
            <span>Cost: {generationCost} credits</span>
          </div>
          <div style={{ color: tokensRemaining < 10 ? "#ef4444" : "rgba(255, 255, 255, 0.8)", fontWeight: 600 }}>
            Available: <span style={{ color: tokensRemaining < 10 ? "#ef4444" : "#f97316", fontWeight: 700 }}>{tokensRemaining.toLocaleString()}</span> Credits
          </div>
        </div>

        {tokensRemaining < Math.max(50, generationCost) && (
          <aside className={creditStyles.notice}>
            <span className={creditStyles.icon} aria-hidden="true"><Zap size={18} /></span>
            <div className={creditStyles.copy} role="status">
              <strong>{tokensRemaining < generationCost ? "A few more credits to create" : "Your credits are running low"}</strong>
              <p>{tokensRemaining < generationCost
                ? <>You need <b>{(generationCost - tokensRemaining).toLocaleString("en-IN")} more credits</b> for this selection. Top up to bring your idea to life.</>
                : <>You have <b>{tokensRemaining.toLocaleString("en-IN")} credits</b> left. Top up whenever you need more.</>}</p>
            </div>
            <a className={creditStyles.cta} href="/credits">View credit packs <span aria-hidden="true">↗</span></a>
          </aside>
        )}
        <button
          type="submit"
          className={`btn-primary-generate workspace-button-progress ${busy ? "is-progress" : ""}`}
          aria-busy={busy}
          disabled={busy || !prompt.trim() || invalidSize || tokensRemaining < generationCost}
        >
          {busy ? (
            <span className="btn-loading-flex">
              <span className="spinner-icon" />
              <span role="status">Generating {numVariations} draft{numVariations > 1 ? "s" : ""}…</span>
            </span>
          ) : (
            <span className="btn-content-flex">
              <Sparkles size={18} color="#ffffff" />
              <span>
                {numVariations > 1
                  ? `Generate ${numVariations} variations`
                  : "Generate draft"}
              </span>
            </span>
          )}
        </button>

      </div>
    </form>
  );
}
