"use client";

import { useEffect, useState } from "react";
import { PROMPT_PLATFORMS, type DashboardPrompt, type PromptPlatform } from "../lib/dashboardPrompts";
import { SocialIcon } from "./SocialIcons";
import "./campaign-examples.css";

const EXAMPLES = [
  { id: "festive", label: "Festive", subject: "Holi", field: "Festival or occasion", platform: "instagram", topicId: "festivals", subId: "holi", image: "test_holi_real.png", art: "Use festive colors, a clean composition, and a short greeting." },
  { id: "hiring", label: "Hiring", subject: "Frontend Developer", field: "Job title", platform: "linkedin", topicId: "business", subId: "announcements", image: "1c55cadd23144d0c89472bad3c43ec5f.png", art: "Create a recruitment poster with an uncluttered background and a prominent role title." },
  { id: "catalog", label: "Catalog", subject: "Artisan Reserve Espresso", field: "Product name", platform: "instagram", topicId: "business", subId: "brand_awareness", image: "0023d71d0adf4922b3eee678775523ea.png", art: "Show the product at a three-quarter angle with a neutral studio backdrop." },
  { id: "billboard", label: "Billboard", subject: "Wireless headphones", field: "Product or message", platform: "facebook", topicId: "business", subId: "brand_awareness", image: "09a383e858f94834b88d8fcea5c19a9c.png", art: "Create a 3D corner billboard mockup with a strong foreground focal point." },
  { id: "promotion", label: "Promotion", subject: "Seasonal collection", field: "Offer or featured product", platform: "facebook", topicId: "business", subId: "announcements", image: "177fa5e9da1c48bba4aa7ba1fd1a10ba.png", art: "Design a promotion with a clear focal point and room for a short call to action." },
  { id: "milestone", label: "Milestone", subject: "Our anniversary", field: "Milestone", platform: "linkedin", topicId: "business", subId: "milestones", image: "2c7212441a2f48119627f20a2869aaba.png", art: "Create a celebratory editorial visual with geometric details and balanced lighting." },
] as const;

type Example = (typeof EXAMPLES)[number];

const PLATFORM_STYLE = {
  linkedin: "Use a professional opening and a clear next step.",
  instagram: "Open with a short, image-led caption.",
  facebook: "Use a conversational opening and a clear next step.",
} satisfies Record<PromptPlatform, string>;

const HASHTAGS = {
  festive: "#FestivalGreetings",
  hiring: "#Hiring #Careers",
  catalog: "#ProductShowcase",
  billboard: "#BillboardDesign",
  promotion: "#BrandPromotion",
  milestone: "#CompanyMilestone",
} satisfies Record<Example["id"], string>;

function exampleCaption(id: Example["id"], subject: string, brand: string) {
  switch (id) {
    case "festive": return `Warm wishes for ${subject} from ${brand}. Thank you for being part of our community.`;
    case "hiring": return `${brand} is hiring for ${subject}. Interested in joining us? Learn more about the opening.`;
    case "catalog": return `Take a closer look at ${subject} from ${brand}.`;
    case "billboard": return `See ${subject} from ${brand} in a new way with this 3D billboard concept.`;
    case "promotion": return `Explore ${subject} from ${brand}. Get in touch to learn more.`;
    case "milestone": return `${brand} is celebrating ${subject}. Thank you to everyone who’s been part of the journey.`;
  }
}

export function CampaignExamples({ brandName, onUsePrompt }: { brandName?: string; onUsePrompt: (idea: DashboardPrompt) => void }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [subjects, setSubjects] = useState<Partial<Record<Example["id"], string>>>({});
  const [selectedPlatform, setSelectedPlatform] = useState<PromptPlatform | null>(null);
  const [copyStatus, setCopyStatus] = useState("");

  const example = EXAMPLES[index];
  const subject = (subjects[example.id] ?? "").trim() || example.subject;
  const brand = brandName?.trim() || "our team";
  const platform = selectedPlatform ?? example.platform;
  const platformName = PROMPT_PLATFORMS[platform].label;
  const prompt = [
    `Create a ${platformName} ${example.label.toLowerCase()} post for ${brand} about “${subject}”.`,
    example.art,
    PLATFORM_STYLE[platform],
    "Use approved Brand Kit details where available. Keep the subject accurate and omit unconfirmed claims, dates, prices, or results.",
  ].join(" ");
  const baseCaption = exampleCaption(example.id, subject, brand);
  const caption = platform === "instagram" ? `${subject}\n\n${baseCaption}` : platform === "facebook" ? `${baseCaption}\n\nWhat would you like to know?` : baseCaption;
  const hashtags = HASHTAGS[example.id];

  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % EXAMPLES.length);
      setCopyStatus("");
    }, 4500);
    return () => window.clearInterval(timer);
  }, [playing]);

  function selectExample(next: number) {
    setIndex((next + EXAMPLES.length) % EXAMPLES.length);
    setPlaying(false);
    setCopyStatus("");
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(`${caption}\n\n${hashtags}`);
      setCopyStatus("Caption copied.");
    } catch {
      setCopyStatus("Could not copy the caption.");
    }
  }

  return (
    <section className="enterprise-slider-wrap campaign-examples" aria-labelledby="campaign-examples-title">
      <header className="enterprise-slider-header">
        <h2 id="campaign-examples-title">Campaign examples</h2>
        <div className="campaign-examples-actions">
          <button type="button" className="slider-tool-btn" aria-pressed={showPrompt} onClick={() => { setPlaying(false); setShowPrompt(!showPrompt); }}>
            {showPrompt ? "Show caption" : "View prompt"}
          </button>
          <button type="button" className="slider-tool-btn campaign-examples-autoplay" aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Autoplay"}</button>
          <button type="button" className="slider-arrow-btn" onClick={() => selectExample(index - 1)} aria-label="Previous example">←</button>
          <button type="button" className="slider-arrow-btn" onClick={() => selectExample(index + 1)} aria-label="Next example">→</button>
        </div>
      </header>

      <div className="enterprise-slider-indicators campaign-examples-topics" role="group" aria-label="Campaign topic">
        {EXAMPLES.map((item, itemIndex) => (
          <button key={item.id} type="button" className={`slider-pill-indicator ${index === itemIndex ? "active" : ""}`}
            aria-pressed={index === itemIndex} onClick={() => selectExample(itemIndex)}>{item.label}</button>
        ))}
      </div>

      <div className="enterprise-slide-body">
        <figure className="enterprise-slide-visual-stage">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="enterprise-slide-img" src={`/showcase-assets/${example.image}`} alt={`Sample ${example.label.toLowerCase()} artwork`} />
          <figcaption className="enterprise-channel-pill"><SocialIcon channel={platformName} size={14} /> Sample artwork</figcaption>
        </figure>

        <div className="enterprise-slide-content">
          <div className="campaign-examples-fields">
            <label>{example.field}
              <input className="form-input" value={subjects[example.id] ?? ""} placeholder={example.subject} maxLength={120}
                onFocus={() => setPlaying(false)}
                onChange={(event) => { setSubjects({ ...subjects, [example.id]: event.target.value }); setCopyStatus(""); }} />
            </label>
            <label>Platform
              <select className="form-input" value={platform} onFocus={() => setPlaying(false)}
                onChange={(event) => { setSelectedPlatform(event.target.value as PromptPlatform); setCopyStatus(""); }}>
                {Object.entries(PROMPT_PLATFORMS).map(([id, option]) => <option key={id} value={id}>{option.label}</option>)}
              </select>
            </label>
          </div>

          <div className="campaign-examples-copy">
            <h3>{showPrompt ? "Creative Studio prompt" : `${platformName} caption preview`}</h3>
            <p>{showPrompt ? prompt : caption}</p>
            {!showPrompt && <small>{hashtags}</small>}
          </div>
          <div className="campaign-examples-actions">
            <button type="button" className="action-btn primary" onClick={() => onUsePrompt({ id: example.id, title: subject, platform, prompt, topicId: example.topicId, subId: example.subId })}>Use this prompt</button>
            <button type="button" className="btn-outline-sm" onClick={() => void copyCaption()}>Copy caption</button>
          </div>
          {copyStatus && <p className="campaign-examples-status" role="status">{copyStatus}</p>}
        </div>
      </div>
    </section>
  );
}
