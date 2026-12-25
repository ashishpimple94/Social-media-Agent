"use client";

import { useEffect, useState } from "react";
import { PROMPT_PLATFORMS, type DashboardPrompt, type PromptPlatform } from "../lib/dashboardPrompts";
import { SocialIcon } from "./SocialIcons";
import { ArrowRight, Check, Copy, Image as ImageIcon, Wand2 } from "./Icons";
import "./campaign-examples.css";

const EXAMPLES = [
  { id: "festive", label: "Festive", subject: "Holi", field: "Festival or occasion", platform: "instagram", topicId: "festivals", subId: "holi", image: "/zorvyn-landing/assets/holi.webp", art: "Create a festive greeting with a culturally appropriate palette, richly detailed imagery, and a short, legible headline." },
  { id: "hiring", label: "Hiring", subject: "Frontend Developer", field: "Job title", platform: "linkedin", topicId: "business", subId: "announcements", image: "/product/sample-bangalore-hiring.webp", art: "Create an editorial recruitment poster with a natural workplace setting and a prominent role title." },
  { id: "catalog", label: "Catalog", subject: "Amber fragrance", field: "Product name", platform: "instagram", topicId: "business", subId: "brand_awareness", image: "/zorvyn-landing/assets/brand-perfume.webp", art: "Show the product at a three-quarter angle with a neutral studio backdrop and beautifully controlled light." },
  { id: "billboard", label: "Billboard", subject: "Product launch", field: "Product or message", platform: "facebook", topicId: "business", subId: "brand_awareness", image: "/product/sample-times-square-billboard.webp", art: "Create a 3D anamorphic corner billboard concept with convincing apparent depth, realistic urban lighting and a strong focal point." },
  { id: "promotion", label: "Promotion", subject: "Sparkling beverage", field: "Offer or featured product", platform: "facebook", topicId: "business", subId: "announcements", image: "/zorvyn-landing/assets/gallery-soda.webp", art: "Design an energetic product promotion with a strong focal point and room for a short call to action. Do not invent discounts or terms." },
  { id: "milestone", label: "Milestone", subject: "Our anniversary", field: "Milestone", platform: "linkedin", topicId: "business", subId: "milestones", image: "/zorvyn-landing/assets/gallery-butterfly.webp", art: "Create a celebratory editorial visual using a sculptural metaphor for growth and transformation, with balanced lighting and a concise headline." },
] as const;

type Example = (typeof EXAMPLES)[number];

const PLATFORM_STYLE = {
  linkedin: "Use a professional, thoughtful opening, a relevant brand message, and a clear next step. Use a few focused hashtags.",
  instagram: "Use a memorable short hook, natural line breaks, an image-led story and a few relevant hashtags.",
  facebook: "Use a warm conversational opening and invite a genuine response or a clear next step.",
} satisfies Record<PromptPlatform, string>;

const HASHTAGS = {
  festive: ["FestivalGreetings", "CelebrateTogether", "Community"],
  hiring: ["Hiring", "Careers", "JoinOurTeam"],
  catalog: ["ProductShowcase", "ProductPhotography", "Design"],
  billboard: ["3DBillboard", "CreativeAdvertising", "BrandStory"],
  promotion: ["ProductSpotlight", "BrandPromotion", "DiscoverMore"],
  milestone: ["CompanyMilestone", "Gratitude", "Community"],
} satisfies Record<Example["id"], string[]>;

function exampleCaption(id: Example["id"], subject: string, brand: string, platform: PromptPlatform) {
  const isHoli = id === "festive" && /^holi$/i.test(subject);
  const team = brand === "our team" ? "our team" : `the team at ${brand}`;
  const name = brand === "our team" ? "Our team" : brand;
  switch (id) {
    case "festive":
      if (isHoli) {
        if (platform === "instagram") return `A little colour. A lot of joy. ✨\n\nMay this Holi bring vibrant moments, shared laughter and beautiful memories. From ${team}, wishing you a joyful and colourful Holi!\n\nTag someone who brings colour to your world.`;
        if (platform === "linkedin") return `Holi is a reminder of the joy of connection, togetherness and new beginnings.\n\n${name} wishes our colleagues, customers and community a wonderful Holi filled with warmth and positivity.`;
        return `Happy Holi from ${team}! 🌸\n\nHere’s to colourful celebrations, laughter with loved ones and memories that stay with us. What’s your favourite Holi tradition?`;
      }
      if (platform === "instagram") return `A moment to celebrate together. ✨\n\nWishing you joy, warmth and beautiful memories this ${subject}. With love from ${team}.`;
      if (platform === "linkedin") return `As we mark ${subject}, we take a moment to appreciate the people and connections that make our community special.\n\nWarm wishes from ${team}.`;
      return `Warm wishes for ${subject} from ${team}!\n\nWe hope your celebrations bring you and your loved ones happiness and plenty of memorable moments.`;
    case "hiring":
      if (platform === "linkedin") return `${name} is hiring: ${subject}.\n\nInterested in bringing your skills and ideas to our team? Explore the role and learn more about the opportunity.\n\nKnow someone who might be a great fit? Share this post with them.`;
      return platform === "instagram" ? `Your next chapter starts here. ✨\n\n${name} is looking for a ${subject}. Curious about the role? Get in touch to learn more.` : `We’re looking for a ${subject} at ${name}!\n\nIf this sounds like the right opportunity for you or someone you know, reach out for more information.`;
    case "catalog":
      if (platform === "instagram") return `Meet ${subject}.\n\nA closer look at the details, from a fresh perspective. Discover the visual story behind this product from ${name}.`;
      if (platform === "linkedin") return `Introducing a closer look at ${subject} from ${name}.\n\nThoughtful product presentation helps people see the details that matter. Explore the product and its story.`;
      return `Take a closer look at ${subject} from ${name}.\n\nWhich detail catches your eye first? Tell us below.`;
    case "billboard":
      if (platform === "instagram") return `Beyond the frame. Into the city.\n\nA 3D billboard concept for ${subject} from ${name}, where perspective turns an everyday screen into a visual experience.`;
      if (platform === "linkedin") return `A different perspective on ${subject}.\n\nThis 3D billboard concept for ${name} explores how spatial storytelling and visual design can make a campaign more memorable.`;
      return `Imagine seeing this on your next city walk.\n\nA 3D billboard concept from ${name}, created around ${subject}. Would it catch your attention?`;
    case "promotion":
      if (platform === "instagram") return `Something worth discovering.\n\nGet a fresh look at ${subject} from ${name}. Explore the product and find out more.`;
      if (platform === "linkedin") return `In the spotlight: ${subject} from ${name}.\n\nDiscover the product and connect with our team for more information.`;
      return `Have you explored ${subject} from ${name} yet?\n\nTake a look, and let us know what you’d like to learn about it.`;
    case "milestone":
      if (platform === "instagram") return `Here’s to the journey. ✨\n\nCelebrating ${subject} with gratitude for everyone who has been part of the story. From ${team}, thank you for being here.`;
      if (platform === "linkedin") return `Today, ${name} celebrates ${subject}.\n\nA moment to reflect on the journey and thank our colleagues, customers and community for being part of it. Looking forward to what comes next.`;
      return `Celebrating ${subject} together!\n\nThank you for being part of the journey with ${name}. Share a favourite memory with us.`;
  }
}

function getHashtags(example: Example, subject: string, platform: PromptPlatform) {
  const tags = [...HASHTAGS[example.id]];
  if (example.id === "festive" && /^holi$/i.test(subject)) tags.unshift("HappyHoli", "FestivalOfColours");
  return tags.slice(0, platform === "facebook" ? 2 : platform === "linkedin" ? 3 : 5).map(tag => `#${tag}`).join(" ");
}

export function CampaignExamples({ brandName, onUsePrompt }: { brandName?: string; onUsePrompt: (idea: DashboardPrompt) => void }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [subjects, setSubjects] = useState<Partial<Record<Example["id"], string>>>({});
  const [selectedPlatform, setSelectedPlatform] = useState<PromptPlatform | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const example = EXAMPLES[index];
  const subject = (subjects[example.id] ?? "").trim() || example.subject;
  const brand = brandName?.trim() || "our team";
  const platform = selectedPlatform ?? example.platform;
  const platformName = PROMPT_PLATFORMS[platform].label;
  const prompt = [
    `Create a ${platformName} ${example.label.toLowerCase()} post for ${brand} about “${subject}”.`,
    example.art, PLATFORM_STYLE[platform],
    "Use approved Brand Kit details where available. Keep the subject accurate and omit unconfirmed claims, dates, prices, or results.",
  ].join(" ");
  const caption = exampleCaption(example.id, subject, brand, platform);
  const hashtags = getHashtags(example, subject, platform);

  useEffect(() => {
    if (!playing) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) { setPlaying(false); return; }
    const stop = () => { if (motion.matches || document.hidden) setPlaying(false); };
    motion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    const timer = window.setInterval(() => {
      setIndex(current => (current + 1) % EXAMPLES.length);
      setCopyStatus("");
      setFailedImage(null);
    }, 6500);
    return () => { window.clearInterval(timer); motion.removeEventListener("change", stop); document.removeEventListener("visibilitychange", stop); };
  }, [playing]);

  function selectExample(next: number) {
    setIndex((next + EXAMPLES.length) % EXAMPLES.length);
    setPlaying(false);
    setCopyStatus("");
    setFailedImage(null);
  }

  async function copyContent() {
    try {
      await navigator.clipboard.writeText(showPrompt ? prompt : `${caption}\n\n${hashtags}`);
      setCopyStatus(showPrompt ? "Prompt copied." : "Caption copied.");
    } catch {
      setCopyStatus("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <section className="enterprise-slider-wrap campaign-examples" aria-labelledby="campaign-examples-title">
      <header className="enterprise-slider-header">
        <div>
          <h2 id="campaign-examples-title">Campaign examples</h2>
          <p className="campaign-intro">Explore creative ideas. Make them your own.</p>
        </div>
        <div className="campaign-examples-actions campaign-slider-controls">
          <button type="button" className="slider-tool-btn campaign-examples-autoplay" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
            <span aria-hidden="true">{playing ? "Ⅱ" : "▷"}</span> {playing ? "Pause" : "Autoplay"}
          </button>
          <button type="button" className="slider-arrow-btn" onClick={() => selectExample(index - 1)} aria-label="Previous example">←</button>
          <button type="button" className="slider-arrow-btn" onClick={() => selectExample(index + 1)} aria-label="Next example">→</button>
        </div>
      </header>

      <div className="enterprise-slider-indicators campaign-examples-topics" role="group" aria-label="Campaign topic">
        {EXAMPLES.map((item, itemIndex) => (
          <button key={item.id} type="button" className={`slider-pill-indicator ${index === itemIndex ? "active" : ""}`}
            aria-pressed={index === itemIndex} onClick={() => selectExample(itemIndex)}>
            <img src={item.image} alt="" loading="lazy" /> <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="enterprise-slide-body">
        <figure className="enterprise-slide-visual-stage">
          <div className="campaign-art-frame" key={example.id}>
            {failedImage === example.id ? <div className="campaign-art-empty"><ImageIcon size={32}/><span>Sample artwork unavailable</span></div>
              : <img className="enterprise-slide-img" src={example.image} alt={`Sample ${example.label.toLowerCase()} creative`} onError={() => setFailedImage(example.id)} />}
          </div>
          <figcaption className="enterprise-channel-pill"><ImageIcon size={14} /> Sample artwork</figcaption>
          {playing && <span key={`progress-${example.id}`} className="campaign-progress" aria-hidden="true" />}
        </figure>

        <div className="enterprise-slide-content">
          <div className="campaign-examples-fields">
            <label>{example.field}
              <input className="form-input" value={subjects[example.id] ?? example.subject} maxLength={120}
                onFocus={() => setPlaying(false)}
                onChange={event => { setSubjects(current => ({ ...current, [example.id]: event.target.value })); setCopyStatus(""); }} />
            </label>
            <div className="campaign-platform-field">
              <span>Platform</span>
              <div className="campaign-platforms" role="group" aria-label="Platform">
                {Object.entries(PROMPT_PLATFORMS).map(([id, option]) =>
                  <button key={id} type="button" aria-pressed={platform === id} title={option.label} onClick={() => { setSelectedPlatform(id as PromptPlatform); setPlaying(false); setCopyStatus(""); }}>
                    <SocialIcon channel={option.label} size={17} /><span>{option.label}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="campaign-preview-switch" role="group" aria-label="Preview type">
            <button type="button" aria-pressed={!showPrompt} onClick={() => { setPlaying(false); setShowPrompt(false); setCopyStatus(""); }}>Caption preview</button>
            <button type="button" aria-pressed={showPrompt} onClick={() => { setPlaying(false); setShowPrompt(true); setCopyStatus(""); }}>View prompt</button>
          </div>

          <div className="campaign-examples-copy">
            <div className="campaign-copy-heading">
              {showPrompt ? <span className="campaign-copy-avatar"><Wand2 size={20} /></span> : <SocialIcon channel={platformName} size={27} />}
              <div><h3>{showPrompt ? "Creative Studio prompt" : `${platformName} caption`}</h3><small>{showPrompt ? example.label : brandName?.trim() || "Your brand"}</small></div>
            </div>
            <div key={`${example.id}-${platform}-${showPrompt}`} className="campaign-caption-animated">
              <p>{showPrompt ? prompt : caption}</p>
              {!showPrompt && <small className="campaign-hashtags">{hashtags}</small>}
            </div>
          </div>
          <div className="campaign-examples-actions campaign-bottom-actions">
            <button type="button" className="action-btn primary" onClick={() => onUsePrompt({ id: example.id, title: subject, platform, prompt, topicId: example.topicId, subId: example.subId })}><Wand2 size={16} /> Use this prompt <ArrowRight size={16} /></button>
            <button type="button" className="btn-outline-sm" onClick={() => void copyContent()}>{copyStatus.endsWith("copied.") ? <Check size={15} /> : <Copy size={15} />} {showPrompt ? "Copy prompt" : "Copy caption"}</button>
          </div>
          {copyStatus && <p className="campaign-examples-status" role="status">{copyStatus}</p>}
        </div>
      </div>
    </section>
  );
}
