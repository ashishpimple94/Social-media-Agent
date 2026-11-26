"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, Sparkles, Wand2, ArrowRight, BookOpen, LayoutTemplate, Tag } from "./Icons";
import { TOPIC_CATEGORIES, TopicSubcategory } from "../lib/promptCategories";

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTopic: (catId: string, subId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export function CommandPaletteModal({
  isOpen,
  onClose,
  onSelectTopic,
  onNavigateTab,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
    }
  }, [isOpen]);

  // Handle Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Trigger open if parent passes control
        }
      } else if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Filter topics
  const matchingItems: { catName: string; catId: string; sub: TopicSubcategory }[] = [];
  const q = query.toLowerCase().trim();

  TOPIC_CATEGORIES.forEach((cat) => {
    cat.subcategories.forEach((sub) => {
      if (
        !q ||
        sub.name.toLowerCase().includes(q) ||
        sub.headline.toLowerCase().includes(q) ||
        sub.tagline.toLowerCase().includes(q) ||
        cat.name.toLowerCase().includes(q)
      ) {
        matchingItems.push({ catName: cat.name, catId: cat.id, sub });
      }
    });
  });

  return (
    <div className="command-palette-backdrop" onClick={onClose}>
      <div
        className="command-palette-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="palette-input-row">
          <Search size={18} color="#ea580c" />
          <input
            ref={inputRef}
            type="text"
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a topic, industry, or concept (e.g. Diwali, SaaS, Coffee, Hiring)..."
          />
          <span className="palette-esc-badge" onClick={onClose}>
            ESC
          </span>
        </div>

        {/* Quick Navigation Shortcuts */}
        {!q && (
          <div className="palette-quick-nav">
            <span className="palette-section-label">QUICK WORKSPACES</span>
            <div className="palette-chips-row">
              <button
                type="button"
                className="palette-nav-chip"
                onClick={() => {
                  onNavigateTab("create");
                  onClose();
                }}
              >
                <Wand2 size={14} color="#ea580c" />
                <span>Creative Studio</span>
              </button>
              <button
                type="button"
                className="palette-nav-chip"
                onClick={() => {
                  onNavigateTab("library");
                  onClose();
                }}
              >
                <BookOpen size={14} color="#0284c7" />
                <span>Prompt Library</span>
              </button>
              <button
                type="button"
                className="palette-nav-chip"
                onClick={() => {
                  onNavigateTab("templates");
                  onClose();
                }}
              >
                <LayoutTemplate size={14} color="#8b5cf6" />
                <span>Campaign Templates</span>
              </button>
              <button
                type="button"
                className="palette-nav-chip"
                onClick={() => {
                  onNavigateTab("brandkit");
                  onClose();
                }}
              >
                <Tag size={14} color="#16a34a" />
                <span>Brand Kit</span>
              </button>
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="palette-results-list">
          <div className="palette-section-label">
            {q ? `MATCHING TOPICS (${matchingItems.length})` : "RECOMMENDED TOPICS"}
          </div>

          {matchingItems.slice(0, 10).map(({ catName, catId, sub }) => (
            <div
              key={`${catId}-${sub.id}`}
              className="palette-result-item"
              onClick={() => {
                onSelectTopic(catId, sub.id);
                onClose();
              }}
            >
              <div className="palette-item-left">
                <span className="palette-cat-badge">{catName}</span>
                <div>
                  <div className="palette-item-title">{sub.name}</div>
                  <div className="palette-item-desc">{sub.headline} — {sub.tagline}</div>
                </div>
              </div>
              <div className="palette-item-right">
                <span className="palette-use-pill">Launch in Studio</span>
                <ArrowRight size={14} color="#ea580c" />
              </div>
            </div>
          ))}

          {matchingItems.length === 0 && (
            <div className="palette-empty-state">
              <p>No matching topics found for "{query}".</p>
              <button
                type="button"
                className="btn-accent-sm"
                onClick={() => {
                  onNavigateTab("create");
                  onClose();
                }}
              >
                Create Custom Prompt in Studio
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
