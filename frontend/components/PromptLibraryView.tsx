"use client";

import React, { useState } from "react";
import { TOPIC_CATEGORIES, TopicCategory, TopicSubcategory } from "../lib/promptCategories";
import { Search, Copy, Check, Wand2, BookOpen, renderCategoryIcon } from "./Icons";

interface PromptLibraryViewProps {
  onUsePromptInStudio: (catId: string, subId: string) => void;
}

export function PromptLibraryView({ onUsePromptInStudio }: PromptLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCatId, setSelectedCatId] = useState<string>("all");
  const [copiedSubId, setCopiedSubId] = useState<string | null>(null);

  const handleCopyPrompt = (text: string, subId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSubId(subId);
    setTimeout(() => setCopiedSubId(null), 2000);
  };

  // Filter topics
  const filteredCategories = TOPIC_CATEGORIES.filter((cat) => {
    if (selectedCatId !== "all" && cat.id !== selectedCatId) return false;
    return true;
  });

  const matchingSubcategories: { cat: TopicCategory; sub: TopicSubcategory }[] = [];
  filteredCategories.forEach((cat) => {
    cat.subcategories.forEach((sub) => {
      const q = searchQuery.toLowerCase().trim();
      if (
        !q ||
        sub.name.toLowerCase().includes(q) ||
        sub.headline.toLowerCase().includes(q) ||
        sub.defaultPrompt.toLowerCase().includes(q) ||
        sub.tagline.toLowerCase().includes(q) ||
        cat.name.toLowerCase().includes(q)
      ) {
        matchingSubcategories.push({ cat, sub });
      }
    });
  });

  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header-banner">
        <div className="banner-left">
          <div className="banner-badge-row">
            <span className="badge-pill">
              <BookOpen size={13} />
              <span>PROMPT REPOSITORY</span>
            </span>
            <span className="badge-pill-outline">{matchingSubcategories.length} Curated Topics</span>
          </div>
          <h1 className="view-page-title">Topic-Specific AI Prompt Repository</h1>
          <p className="view-page-desc">
            Explore 10 commercial categories with specialized lighting, composition, camera angles, and art direction directives.
          </p>
        </div>

        {/* Search Bar */}
        <div className="library-search-box">
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics (e.g. Diwali, SaaS, Coffee, Jewelry, Real Estate)..."
          />
          {searchQuery && (
            <button type="button" className="btn-clear-search" onClick={() => setSearchQuery("")}>
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="category-filter-pills-row">
        <button
          type="button"
          className={`filter-pill-btn ${selectedCatId === "all" ? "active" : ""}`}
          onClick={() => setSelectedCatId("all")}
        >
          <span>All Categories ({TOPIC_CATEGORIES.reduce((acc, c) => acc + c.subcategories.length, 0)})</span>
        </button>
        {TOPIC_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`filter-pill-btn ${selectedCatId === cat.id ? "active" : ""}`}
            onClick={() => setSelectedCatId(cat.id)}
          >
            <span>{renderCategoryIcon(cat.id, 14)}</span>
            <span>{cat.name}</span>
            <span className="pill-count">({cat.subcategories.length})</span>
          </button>
        ))}
      </div>

      {/* Grid of Topic Cards */}
      <div className="library-cards-grid">
        {matchingSubcategories.map(({ cat, sub }) => (
          <div key={`${cat.id}-${sub.id}`} className="library-topic-card">
            {/* Card Header */}
            <div className="card-top">
              <div className="card-title-group">
                <span className="topic-emoji">{renderCategoryIcon(cat.id, 18)}</span>
                <div>
                  <h3 className="topic-name">{sub.name}</h3>
                  <span className="topic-cat-badge">{cat.name}</span>
                </div>
              </div>
              <span className="style-tag">{sub.recommendedStyle}</span>
            </div>

            {/* Tagline / Headline */}
            <p className="topic-tagline">{sub.tagline}</p>

            {/* Prompt Preview Snippet */}
            <div className="prompt-snippet-box">
              <p className="snippet-text">{sub.defaultPrompt}</p>
            </div>

            {/* Card Footer Actions */}
            <div className="card-actions-row">
              <button
                type="button"
                className="btn-card-action secondary"
                onClick={() => handleCopyPrompt(sub.defaultPrompt, sub.id)}
              >
                {copiedSubId === sub.id ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                <span>{copiedSubId === sub.id ? "Copied" : "Copy Prompt"}</span>
              </button>

              <button
                type="button"
                className="btn-card-action primary"
                onClick={() => onUsePromptInStudio(cat.id, sub.id)}
              >
                <Wand2 size={13} />
                <span>Use in Studio</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {matchingSubcategories.length === 0 && (
        <div className="empty-results-box">
          <Search size={32} color="#94a3b8" />
          <h4>No matching prompts found</h4>
          <p>Try searching for a different keyword or select another category filter.</p>
        </div>
      )}
    </div>
  );
}
