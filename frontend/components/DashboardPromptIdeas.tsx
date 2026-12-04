"use client";

import { useEffect, useState } from "react";
import { apiBrandKnowledge } from "../lib/api";
import { brandKitFromProfile } from "../lib/brandKitStorage";
import { useAuth } from "../context/AuthContext";
import { buildCategoryPrompts, buildDashboardPrompts, buildMarketingPrompts, DashboardPrompt, PROMPT_PLATFORMS, PromptPlatform } from "../lib/dashboardPrompts";
import { TOPIC_CATEGORIES } from "../lib/promptCategories";
import { ArrowRight } from "./Icons";

const PAGE_SIZE = 4;

export function DashboardPromptIdeas({ onUsePrompt }: { onUsePrompt: (idea: DashboardPrompt) => void }) {
  const { user } = useAuth();
  const brandKit = brandKitFromProfile(user?.brand_profile);
  const [faq, setFaq] = useState("");
  const [platform, setPlatform] = useState<"all" | PromptPlatform>("all");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    apiBrandKnowledge()
      .then(({ product_faq }) => { if (active) setFaq(product_faq); })
      .catch(() => { /* Standard ideas are available when brand knowledge is unavailable. */ });
    return () => { active = false; };
  }, []);

  const suggestions = category
    ? [...buildCategoryPrompts(brandKit, category), ...buildMarketingPrompts(category)]
    : buildDashboardPrompts(brandKit, faq);
  const ideas = suggestions.filter((idea) =>
    platform === "all" || idea.platform === platform
  );
  const pageCount = Math.ceil(ideas.length / PAGE_SIZE);

  return (
    <section className="dashboard-prompt-section" aria-labelledby="dashboard-prompt-heading">
      <div className="section-header-row dashboard-prompt-heading">
        <div>
          <h2 id="dashboard-prompt-heading" className="section-title">Post ideas for your brand</h2>
          <p className="section-sub">Browse curated topics by category or choose a personalized idea.</p>
        </div>
        <div className="dashboard-prompt-controls">
          <select
            aria-label="Browse trending topics by category"
            className="form-input"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(0);
            }}
          >
            <option value="">For your brand</option>
            {TOPIC_CATEGORIES.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          <select
            aria-label="Filter post ideas by platform"
            className="form-input"
            value={platform}
            onChange={(event) => {
              setPlatform(event.target.value as "all" | PromptPlatform);
              setPage(0);
            }}
          >
            <option value="all">All platforms</option>
            {Object.entries(PROMPT_PLATFORMS).map(([id, preset]) => (
              <option key={id} value={id}>{preset.label}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn-outline-sm"
            disabled={pageCount < 2}
            onClick={() => setPage((current) => (current + 1) % pageCount)}
          >
            More ideas
          </button>
        </div>
      </div>
      <div className="quick-actions-grid" aria-live="polite">
        {ideas.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((idea) => (
          <button key={idea.id} type="button" className="quick-action-card dashboard-prompt-card" onClick={() => onUsePrompt(idea)}>
            <span className="qa-pill">{PROMPT_PLATFORMS[idea.platform].label}</span>
            <span className="qa-title">{idea.title}</span>
            <span className="qa-footer">Use prompt <ArrowRight size={15} /></span>
          </button>
        ))}
      </div>
    </section>
  );
}
