"use client";

import React, { useState } from "react";
import { GenerationRequest, enhancePromptApi, EnhancePromptResult } from "../lib/api";
import { InstagramIcon, LinkedInIcon, FacebookIcon } from "./SocialIcons";
import { LogoUploadSection } from "./LogoUploadSection";
import { Sparkles } from "./Icons";

interface PromptFormProps {
  onSubmit: (params: GenerationRequest) => Promise<void>;
  busy: boolean;
}

// ============================================================================
// 6 READY-TO-USE SAMPLE CAMPAIGN BRIEFS (Official System Spec)
// ============================================================================
export interface SampleBrief {
  id: string;
  badge: string;
  icon: string;
  title: string;
  tagline: string;
  campaignName: string;
  brandName: string;
  productService: string;
  objective: string;
  targetAudience: string;
  industry: string;
  toneOfVoice: string;
  creativeStyle: string;
  brandColors: string[];
  channels: string[];
  socialFormat: string;
  prompt: string;
  caption: string;
  hashtags: string;
  cta: string;
}

const SAMPLE_BRIEFS: SampleBrief[] = [
  {
    id: "hiring",
    badge: "Recruitment",
    icon: "💼",
    title: "Hiring: Senior AI Engineer",
    tagline: "We're hiring a Senior AI Engineer for Bangalore.",
    campaignName: "Bengaluru Senior AI Engineering Talent Acquisition",
    brandName: "Zorvyn AI",
    productService: "Autonomous Multi-Agent Foundation Systems & Core AI Lab",
    objective: "Recruitment & Talent Acquisition",
    targetAudience: "Senior & Principal AI/ML Engineers, Systems Architects in Bangalore",
    industry: "Artificial Intelligence & DeepTech",
    toneOfVoice: "Bold & Visionary",
    creativeStyle: "Cinematic",
    brandColors: ["#0f172a", "#38bdf8", "#f59e0b"],
    channels: ["linkedin", "twitter"],
    socialFormat: "portrait",
    prompt: '/hiring: Prestigious high-impact modern recruitment advertising poster for Senior AI Engineer in Bangalore, prominent bold modern advertising typography headline "WE ARE HIRING IN BANGALORE" and "Senior AI Engineer", sleek glowing glassmorphism neural network layers and holographic nodes floating in volumetric space, Bangalore tech corridor skyline silhouette with ambient amber and cyan illumination, Phase One IQ4 150MP commercial studio photography, 8k resolution, cinematic lighting, no people',
    caption: "🚀 We are building the next frontier of autonomous intelligence right here in Bangalore. Zorvyn AI is hiring a Senior AI Engineer to architect high-throughput neural agents and low-latency inference pipelines. If you thrive on deep algorithmic ownership and venture-scale impact, let's talk. Apply via the link below! 💼✨",
    hashtags: "#Hiring #BangaloreTech #AIEngineer #MachineLearning #TechJobs #BengaluruStartups #ZorvynAI #Careers",
    cta: "Apply directly via the careers link in bio or send your portfolio to careers@metrova.ai",
  },
  {
    id: "thanksgiving",
    badge: "Appreciation",
    icon: "🦃",
    title: "Thanksgiving Gratitude",
    tagline: "Thanksgiving customer appreciation and gratitude.",
    campaignName: "Thanksgiving Customer Gratitude & Co-Innovation",
    brandName: "Zorvyn",
    productService: "Zorvyn AI Social Studio & Enterprise Creative Suite",
    objective: "Customer Appreciation & Community Gratitude",
    targetAudience: "Valued Enterprise Clients, Creators & Community Partners",
    industry: "Creative Software & Technology",
    toneOfVoice: "Warm & Empathetic",
    creativeStyle: "Hyper-realistic Product Photography",
    brandColors: ["#78350f", "#f59e0b", "#fef3c7"],
    channels: ["instagram", "linkedin", "facebook"],
    socialFormat: "square",
    prompt: 'Prestigious luxury commercial Thanksgiving brand appreciation visual, elegant warm metallic gold script headline typography "Grateful For Our Journey Together", warm autumn harvest aesthetic with glowing candlelight, rustic mahogany studio table, delicate organic maple leaves, soft golden hour rim illumination, Hasselblad 100MP commercial studio photography, 8k resolution, no people',
    caption: "🍁 Behind every milestone we have achieved this year are our extraordinary customers, partners, and community. We are deeply grateful for your relentless trust, co-innovation, and partnership. Wishing you and your families a joyous, warm, and fulfilling Thanksgiving from all of us at Zorvyn! 🦃✨",
    hashtags: "#Thanksgiving2026 #GratefulHeart #CustomerAppreciation #HarvestBlessings #PartnershipInAction #Zorvyn",
    cta: "Tag a teammate or partner you are grateful for in the comments below!",
  },
  {
    id: "3dbillboard",
    badge: "Anamorphic",
    icon: "🏙️",
    title: "3D Times Square Billboard",
    tagline: "Create a 3D anamorphic curved billboard in Times Square.",
    campaignName: "Times Square 3D Anamorphic Brand Spectacle",
    brandName: "Zorvyn Global",
    productService: "Autonomous Generative Creative Intelligence Engine",
    objective: "Brand Awareness & Category Dominance",
    targetAudience: "Global Tech Executives, Creative Directors, Media Leaders",
    industry: "High-Tech & Creative Media",
    toneOfVoice: "Bold & Visionary",
    creativeStyle: "3D Anamorphic Billboard",
    brandColors: ["#050505", "#ff7a2e", "#3b82f6"],
    channels: ["instagram", "linkedin", "facebook", "twitter"],
    socialFormat: "landscape",
    prompt: "Spectacular 3D anamorphic curved digital billboard screen wrapping around a modern Times Square skyscraper corner, commercial brand visual breaking out of frame boundaries with striking optical illusion depth, vibrant volumetric neon reflections illuminating wet midnight asphalt streets, realistic cinematic atmosphere, 8k resolution, award-winning commercial advertising photography",
    caption: "🏙️ Taking our brand to the biggest canvas on Earth. Watch our autonomous creative engine illuminate the iconic Times Square skyline with full anamorphic depth. The future of brand storytelling has arrived. 🚀✨",
    hashtags: "#3DBillboard #TimesSquare #OutdoorAdvertising #Anamorphic3D #BrandAwareness #ZorvynGlobal #NextGenMarketing",
    cta: "Watch the full 3D anamorphic showcase breakdown via the link in bio!",
  },
  {
    id: "product_launch",
    badge: "Launch",
    icon: "🚀",
    title: "Product Launch",
    tagline: "Announce our new smart scheduling feature.",
    campaignName: "Zorvyn Smart Autonomous Scheduling Feature Launch",
    brandName: "Zorvyn AI",
    productService: "AI-Powered Predictive Peak-Engagement Social Scheduler",
    objective: "Product Launch & Feature Adoption",
    targetAudience: "Growth Marketers, Social Media Managers, Agency Founders",
    industry: "B2B SaaS / Marketing Technology",
    toneOfVoice: "Professional & Authoritative",
    creativeStyle: "3D Product Advertisement",
    brandColors: ["#1e1b4b", "#6366f1", "#a855f7"],
    channels: ["linkedin", "twitter", "instagram"],
    socialFormat: "square",
    prompt: 'Cutting-edge commercial 3D product advertisement announcing smart scheduling software feature, bold modern illuminated typography "MEET SMART AUTONOMOUS SCHEDULING", sleek holographic floating timeline calendar interface with radiant purple and neon indigo light beams, polished obsidian studio pedestal, soft atmospheric fog, Hasselblad 100mm studio macro photography, 8k resolution, razor-sharp detail',
    caption: "🚀 Eliminate social media scheduling guesswork forever. Introducing Zorvyn Smart Scheduling: our autonomous engine analyzes real-time audience activity across LinkedIn, Instagram, and X to publish your campaigns at the exact second engagement peaks. Scale your distribution today with zero manual friction! ⚡📈",
    hashtags: "#ProductLaunch #SmartScheduling #SocialMediaAutomation #MarTech #Productivity #ZorvynAI #GrowthHacking",
    cta: "Start your free 14-day trial and automate your post scheduling today!",
  },
  {
    id: "brand_awareness",
    badge: "Awareness",
    icon: "💡",
    title: "Brand Awareness",
    tagline: "Introduce our new AI-powered product.",
    campaignName: "Meet Zorvyn: The Autonomous Social Agent",
    brandName: "Zorvyn AI",
    productService: "Enterprise Autonomous Multi-Agent Marketing Platform",
    objective: "Brand Awareness & Category Leadership",
    targetAudience: "CMOs, Brand Directors, Startup Founders & Enterprise Teams",
    industry: "Enterprise AI Software",
    toneOfVoice: "Luxury & Prestigious",
    creativeStyle: "Hyper-realistic Product Photography",
    brandColors: ["#09090b", "#e2e8f0", "#ea580c"],
    channels: ["linkedin", "facebook", "instagram"],
    socialFormat: "square",
    prompt: 'Minimalist luxury commercial brand hero showcase, prominent refined embossed platinum serif typography "THE AUTONOMOUS CREATIVE REVOLUTION", floating sleek frosted matte black hardware token with glowing copper circuit traces, cinematic dark studio pedestal with dramatic rim lighting, soft reflections, Phase One IQ4 150MP studio photography, 8k resolution, immaculate commercial quality, no people',
    caption: "✨ What if your social media campaigns could design, write, and optimize themselves at enterprise standards? Meet Zorvyn AI: the world's first autonomous system acting simultaneously as Senior Strategist, Art Director, and Copywriter. Elevate your brand presence effortlessly. Link in bio! 🎯🌟",
    hashtags: "#BrandAwareness #GenerativeAI #CreativeAutomation #EnterpriseMarketing #ZorvynAI #FutureOfWork",
    cta: "Book an executive demonstration and experience autonomous marketing firsthand.",
  },
  {
    id: "festivals",
    badge: "Festivals",
    icon: "🎉",
    title: "Festival Campaign",
    tagline: "Generate premium festival creatives.",
    campaignName: "Seasonal Festival Brand Greetings Collection",
    brandName: "Zorvyn",
    productService: "Festive Brand Collection & Customer Appreciation",
    objective: "Community Engagement & Brand Goodwill",
    targetAudience: "Global Customers, Community Followers & Regional Partners",
    industry: "Retail / Brand Marketing",
    toneOfVoice: "Warm & Empathetic",
    creativeStyle: "Hyper-realistic Product Photography",
    brandColors: ["#831843", "#f43f5e", "#fbbf24"],
    channels: ["instagram", "facebook", "linkedin"],
    socialFormat: "square",
    prompt: 'Artistic luxury brand commercial Holi greeting card, prominent dynamic artistic metallic 3D typography headline "Happy Holi" and subtitle "Festival of Colors", dynamic freeze-frame explosion of vibrant organic gulal powders in electric magenta, golden yellow, and cyan, clean luxury brand backdrop, soft golden hour studio lighting, ultra-sharp powder texture particles, 8k commercial photography, no people',
    caption: "🌈 Celebrating vibrant innovation, fresh perspectives, and boundless energy! Warmest Holi greetings from all of us at Zorvyn. May your journey be as colorful, joyous, and rewarding as this festival. 🎨✨",
    hashtags: "#Holi2026 #FestivalOfColors #HappyHoli #ColorBurst #BrandGreeting #Zorvyn",
    cta: "Share your colorful moments with us in the comments below!",
  },
];

// Sub-choices for the Festival Campaign
const FESTIVAL_SUB_CHOICES = [
  {
    id: "holi",
    name: "Holi",
    emoji: "🎨",
    prompt: 'Artistic luxury brand commercial Holi greeting card, prominent dynamic artistic metallic 3D typography headline "Happy Holi" and subtitle "Festival of Colors", dynamic freeze-frame explosion of vibrant organic gulal powders in electric magenta, golden yellow, and cyan, clean luxury brand backdrop, soft golden hour studio lighting, ultra-sharp powder texture particles, 8k commercial photography, no people',
    caption: "🌈 Celebrating vibrant innovation, fresh perspectives, and boundless energy! Warmest Holi greetings from all of us at Zorvyn. May your year be as colorful, joyous, and rewarding as this festival. 🎨✨",
    hashtags: "#Holi2026 #FestivalOfColors #HappyHoli #ColorBurst #BrandGreeting #Zorvyn",
    colors: ["#db2777", "#eab308", "#06b6d4"],
    cta: "Share your vibrant moments and tag @metrova.ai to celebrate with us!",
  },
  {
    id: "christmas",
    name: "Christmas",
    emoji: "🎄",
    prompt: 'Sleek luxury brand commercial holiday greeting card, prominent elegant champagne gold script typography "Merry Christmas", frosted pine branches, elegant gold ribbon tied around minimalist matte gift packaging, soft warm fireplace bokeh, Phase One 8k commercial photography, no people',
    caption: "🎄 Warmest season's greetings from all of us at Zorvyn! May your holiday season be filled with peace, boundless joy, and cozy moments with loved ones. Thank you for being a cherished part of our journey. 🌟🎁",
    hashtags: "#MerryChristmas #SeasonsGreetings #HolidayCheer #BrandAppreciation #Zorvyn",
    colors: ["#14532d", "#dc2626", "#fbbf24"],
    cta: "Warmest holiday blessings from all of us at Zorvyn to you and your family!",
  },
  {
    id: "newyear",
    name: "New Year 2026",
    emoji: "🎆",
    prompt: 'Spectacular luxury brand New Year greeting card, prominent bold luxury illuminated metallic 3D typography "Happy New Year 2026" and subtext "New Horizons & Breakthrough Milestones", illuminated metropolitan skyline towers, golden celebratory sparkles and champagne gold light rays, luxury corporate architectural facade, 8k commercial photography, no people',
    caption: "🚀 Stepping into 2026 with bold vision, transformative technology, and relentless ambition. Wishing our global partners, clients, and community a breakthrough new year filled with golden prosperity! 🥂✨",
    hashtags: "#NewYear2026 #HappyNewYear #BreakthroughYear #InnovationAhead #Zorvyn #NextChapter",
    colors: ["#09090b", "#f59e0b", "#38bdf8"],
    cta: "Here's to breakthrough milestones together in 2026 — Happy New Year!",
  },
  {
    id: "eid",
    name: "Eid Mubarak",
    emoji: "🌙",
    prompt: 'Prestigious corporate Eid Mubarak brand greeting card, prominent prestigious royal gold calligraphy typography "Eid Mubarak" and subtext "Peace, Harmony & Blessings", golden crescent moon with warm starry twilight sky, illuminated royal brass fanous lantern, 8k commercial photography, no people',
    caption: "🌙 Eid Mubarak to our global community, partners, and friends! Wishing you and your loved ones peace, harmony, good health, and abundant blessings on this joyful occasion. 🕊️✨",
    hashtags: "#EidMubarak #BlessedEid #Eid2026 #BrandGreetings #PeaceAndHarmony #Zorvyn",
    colors: ["#064e3b", "#d97706", "#fef3c7"],
    cta: "Eid Mubarak! May this blessed season bring joy, health, and peace to your home.",
  },
  {
    id: "diwali",
    name: "Diwali",
    emoji: "🪔",
    prompt: 'Prestigious luxury brand commercial Diwali greeting card, prominent bold elegant 3D metallic embossed gold typography headline text "Happy Diwali" clearly centered in the composition, illuminated handcrafted golden brass diyas with flickering warm flames, delicate floral marigold rangoli patterns, shimmering golden bokeh, dark obsidian and royal gold accents, elegant commercial brand photography, 8k resolution, no people',
    caption: "✨ Wishing you and your loved ones an auspicious, luminous, and prosperous Diwali! May the divine glow of diyas illuminate your home and business with warmth, boundless joy, and golden success. Happy Diwali from all of us at Zorvyn! 🪔✨",
    hashtags: "#Diwali2026 #HappyDiwali #FestivalOfLights #LuxuryGreeting #BrandGreeting #Deepavali #Zorvyn",
    colors: ["#451a03", "#d97706", "#fbbf24"],
    cta: "Wishing you and your family abundant peace, light, and prosperity this Diwali!",
  },
];

const LOCAL_LANGUAGES = [
  { code: "en", name: "English (Global)", flag: "🌐" },
  { code: "hinglish", name: "Hinglish (India)", flag: "🇮🇳" },
  { code: "hi", name: "हिन्दी (Hindi)", flag: "🇮🇳" },
  { code: "gu", name: "ગુજરાતી (Gujarati)", flag: "🇮🇳" },
  { code: "ta", name: "தமிழ் (Tamil)", flag: "🇮🇳" },
  { code: "ar", name: "العربية (Arabic)", flag: "🇦🇪" },
  { code: "es", name: "Español (Spanish)", flag: "🇪🇸" },
  { code: "fr", name: "Français (French)", flag: "🇫🇷" },
  { code: "de", name: "Deutsch (German)", flag: "🇩🇪" },
];

const CREATIVE_STYLES = [
  { id: "3D Anamorphic Billboard", label: "🏙️ 3D Anamorphic Billboard", desc: "Curved skyscraper display with optical depth" },
  { id: "3D Product Advertisement", label: "📦 3D Product Advertisement", desc: "Crisp commercial 3D render with glowing nodes" },
  { id: "Hyper-realistic Product Photography", label: "📸 Hyper-Realistic Photography", desc: "Phase One 150MP studio camera lighting" },
  { id: "Cinematic", label: "🎬 Cinematic Atmosphere", desc: "Dramatic volumetric rim lighting and depth of field" },
];

export function PromptForm({ onSubmit, busy }: PromptFormProps) {
  // Smart Campaign Brief Fields
  const [selectedBriefId, setSelectedBriefId] = useState<string>("hiring");
  const [campaignName, setCampaignName] = useState<string>("Bengaluru Senior AI Engineering Talent Acquisition");
  const [brandName, setBrandName] = useState<string>("Zorvyn AI");
  const [productService, setProductService] = useState<string>("Autonomous Multi-Agent Foundation Systems");
  const [objective, setObjective] = useState<string>("Recruitment & Talent Acquisition");
  const [targetAudience, setTargetAudience] = useState<string>("Senior & Principal AI/ML Engineers in Bangalore");
  const [industry, setIndustry] = useState<string>("Artificial Intelligence & DeepTech");
  const [prompt, setPrompt] = useState<string>(
    '/hiring: Prestigious high-impact modern recruitment advertising poster for Senior AI Engineer in Bangalore, prominent bold modern advertising typography headline "WE ARE HIRING IN BANGALORE" and "Senior AI Engineer", sleek glowing glassmorphism neural network layers and holographic nodes floating in volumetric space, Bangalore tech corridor skyline silhouette with ambient amber and cyan illumination, Phase One IQ4 150MP commercial studio photography, 8k resolution, cinematic lighting, no people'
  );
  const [toneOfVoice, setToneOfVoice] = useState<string>("Bold & Visionary");
  const [creativeStyle, setCreativeStyle] = useState<string>("Cinematic");
  const [brandColors, setBrandColors] = useState<string[]>(["#0f172a", "#38bdf8", "#f59e0b"]);
  const [cta, setCta] = useState<string>("Apply directly via the careers link in bio or send your portfolio to careers@metrova.ai");
  const [selectedChannels, setSelectedChannels] = useState<string[]>(["linkedin", "twitter"]);
  const [socialFormat, setSocialFormat] = useState<string>("portrait");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  const [scheduledAt, setScheduledAt] = useState<string>("");
  const [scheduleMode, setScheduleMode] = useState<"now" | "schedule">("now");

  // Secondary & Generation Controls
  const [caption, setCaption] = useState<string>(
    "🚀 We are building the next frontier of autonomous intelligence right here in Bangalore. Zorvyn AI is hiring a Senior AI Engineer to architect high-throughput neural agents and low-latency inference pipelines. If you thrive on deep algorithmic ownership and venture-scale impact, let's talk. Apply via the link below! 💼✨"
  );
  const [hashtags, setHashtags] = useState<string>("#Hiring #BangaloreTech #AIEngineer #MachineLearning #TechJobs #BengaluruStartups #ZorvynAI #Careers");
  const [negativePrompt, setNegativePrompt] = useState<string>("");
  const [steps, setSteps] = useState<number>(20);
  const [seed, setSeed] = useState<string>("");
  const [showLogoStudio, setShowLogoStudio] = useState<boolean>(false);
  const [showAdvancedFields, setShowAdvancedFields] = useState<boolean>(false);
  const [activeFestivalTab, setActiveFestivalTab] = useState<string>("holi");

  // AI Enhancer state
  const [enhancing, setEnhancing] = useState<boolean>(false);
  const [enhancedResult, setEnhancedResult] = useState<EnhancePromptResult | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  // 1-Click Brief Selector Handler
  const handleSelectSampleBrief = (brief: SampleBrief) => {
    setSelectedBriefId(brief.id);
    setCampaignName(brief.campaignName);
    setBrandName(brief.brandName);
    setProductService(brief.productService);
    setObjective(brief.objective);
    setTargetAudience(brief.targetAudience);
    setIndustry(brief.industry);
    setToneOfVoice(brief.toneOfVoice);
    setCreativeStyle(brief.creativeStyle);
    setBrandColors(brief.brandColors);
    setSelectedChannels(brief.channels);
    setSocialFormat(brief.socialFormat);
    setPrompt(brief.prompt);
    setCaption(brief.caption);
    setHashtags(brief.hashtags);
    setCta(brief.cta);
    setEnhancedResult(null);
  };

  const handleSelectFestivalSubChoice = (sub: typeof FESTIVAL_SUB_CHOICES[0]) => {
    setActiveFestivalTab(sub.id);
    setSelectedBriefId("festivals");
    setCampaignName(`${sub.name} Festive Brand Greetings Campaign`);
    setObjective("Community Goodwill & Festive Engagement");
    setPrompt(sub.prompt);
    setCaption(sub.caption);
    setHashtags(sub.hashtags);
    setBrandColors(sub.colors);
    setCta(sub.cta);
    setCreativeStyle("Hyper-realistic Product Photography");
    setSocialFormat("square");
  };

  const toggleChannel = (channel: string) => {
    if (selectedChannels.includes(channel)) {
      if (selectedChannels.length > 1) {
        setSelectedChannels(selectedChannels.filter((c) => c !== channel));
      }
    } else {
      setSelectedChannels([...selectedChannels, channel]);
    }
  };

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) return;
    setEnhancing(true);
    try {
      const data = await enhancePromptApi(prompt, selectedChannels, {
        campaign_name: campaignName,
        brand_name: brandName,
        product_service: productService,
        objective: objective,
        target_audience: targetAudience,
        industry: industry,
        brand_tone: toneOfVoice,
        creative_style: creativeStyle,
        brand_colors: brandColors,
        language: selectedLanguage,
      });
      setEnhancedResult(data);
      if (data.enhanced_prompt) {
        setPrompt(data.enhanced_prompt);
      }
      if (data.caption) {
        setCaption(data.caption);
      }
      if (data.hashtags) {
        setHashtags(data.hashtags);
      }
      if (data.negative_prompt && !negativePrompt) {
        setNegativePrompt(data.negative_prompt);
      }
      if (data.cta) {
        setCta(data.cta);
      }
    } catch (err) {
      console.warn("AI Enhance error, using robust client fallbacks", err);
    } finally {
      setEnhancing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || busy) return;

    let width = 1024;
    let height = 1024;
    if (socialFormat === "landscape") {
      width = 1024;
      height = 576;
    } else if (socialFormat === "portrait") {
      width = 832;
      height = 1024;
    }

    const parsedSeed = seed.trim() !== "" ? parseInt(seed.trim(), 10) : undefined;

    let effectivePrompt = prompt.trim();
    if (selectedLanguage !== "en") {
      const langObj = LOCAL_LANGUAGES.find((l) => l.code === selectedLanguage);
      if (langObj) {
        effectivePrompt = `${effectivePrompt} [Language: ${langObj.name}]`;
      }
    }

    const requestPayload: GenerationRequest = {
      prompt: effectivePrompt,
      negative_prompt: negativePrompt.trim() !== "" ? negativePrompt.trim() : undefined,
      width,
      height,
      steps,
      guidance_scale: 7.5,
      seed: parsedSeed !== undefined && !isNaN(parsedSeed) ? parsedSeed : undefined,
      num_images: 1,
      enhance_prompt: true,
      channels: selectedChannels,
      caption: caption.trim() ? caption.trim() : undefined,
      hashtags: hashtags.trim() ? hashtags.trim() : undefined,
      scheduled_at: scheduleMode === "schedule" && scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      social_format: socialFormat,

      // Smart Campaign Brief Fields
      campaign_name: campaignName.trim() || undefined,
      brand_name: brandName.trim() || "Zorvyn AI",
      product_service: productService.trim() || undefined,
      objective: objective.trim() || undefined,
      target_audience: targetAudience.trim() || undefined,
      industry: industry.trim() || undefined,
      tone_of_voice: toneOfVoice,
      creative_style: creativeStyle,
      brand_colors: brandColors,
      cta: cta.trim() || undefined,
    };

    await onSubmit(requestPayload);
  };

  return (
    <form className="form-stack campaign-brief-studio-form" onSubmit={handleSubmit} noValidate>
      {/* ==================================================================== */}
      {/* 1. TOP HEADER: SMART CAMPAIGN BRIEF STUDIO                           */}
      {/* ==================================================================== */}
      <div className="brief-studio-header-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: "1.2rem" }}>🎯</span>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#111827", margin: 0, letterSpacing: "-0.01em" }}>
                Smart Campaign Brief Studio
              </h2>
              <span className="badge-ai-autonomous">Senior Multi-Agent AI</span>
            </div>
            <p style={{ fontSize: "0.82rem", color: "#64748b", margin: "4px 0 0", lineHeight: 1.4 }}>
              Choose a ready-to-use sample brief or configure your custom campaign parameters. Generates creative strategy, visual concept, 8K art, and multi-platform copy in 1 click.
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost"
            style={{ fontSize: "0.76rem", padding: "6px 12px", borderRadius: 8, borderColor: "#cbd5e1", background: showLogoStudio ? "#fff7ed" : "#ffffff", color: "#ea580c", fontWeight: 700 }}
            onClick={() => setShowLogoStudio(!showLogoStudio)}
          >
            {showLogoStudio ? "Hide Logo Studio ▲" : "🏷️ Upload Brand Logo"}
          </button>
        </div>

        {/* Logo Upload Drawer */}
        {showLogoStudio && (
          <div style={{ marginTop: 12, padding: 12, background: "#ffffff", borderRadius: 10, border: "1px solid #fed7aa" }}>
            <LogoUploadSection compact />
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 2. READY-TO-USE SAMPLE CAMPAIGN BRIEFS (6 Cards Required)           */}
      {/* ==================================================================== */}
      <div className="form-group" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
          <label className="form-label" style={{ margin: 0, fontWeight: 700, color: "#334155" }}>
            <span>⚡ Ready-to-Use Sample Campaign Briefs (1-Click Load)</span>
          </label>
          <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>Select any to populate strategic brief</span>
        </div>

        <div className="sample-briefs-grid">
          {SAMPLE_BRIEFS.map((brief) => {
            const isSelected = selectedBriefId === brief.id;
            return (
              <button
                key={brief.id}
                type="button"
                className={`sample-brief-card ${isSelected ? "selected" : ""}`}
                onClick={() => handleSelectSampleBrief(brief)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={{ fontSize: "1.25rem" }}>{brief.icon}</span>
                  <span className="sample-brief-badge">{brief.badge}</span>
                </div>
                <strong className="sample-brief-title">{brief.title}</strong>
                <p className="sample-brief-desc">{brief.tagline}</p>
                <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
                  {brief.brandColors.map((col, idx) => (
                    <span key={idx} style={{ width: 10, height: 10, borderRadius: "50%", background: col, display: "inline-block" }} />
                  ))}
                  <span style={{ fontSize: "0.68rem", color: "#64748b", marginLeft: 4 }}>
                    {brief.creativeStyle.split(" ")[0]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Festival Sub-Choice Tab Selector if "festivals" is chosen */}
        {selectedBriefId === "festivals" && (
          <div className="festival-subchoice-bar" style={{ marginTop: 10 }}>
            <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#8c7a6e", marginBottom: 6 }}>
              Select Festival Occasion:
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {FESTIVAL_SUB_CHOICES.map((fest) => {
                const isActive = activeFestivalTab === fest.id;
                return (
                  <button
                    key={fest.id}
                    type="button"
                    className={`format-pill ${isActive ? "active" : ""}`}
                    onClick={() => handleSelectFestivalSubChoice(fest)}
                    style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                  >
                    <span>{fest.emoji}</span> <span>{fest.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 3. CAMPAIGN BRIEF CORE PARAMETERS (Section 2 of Spec)               */}
      {/* ==================================================================== */}
      <div className="brief-parameters-card">
        <h3 style={{ fontSize: "0.9rem", fontWeight: 800, color: "#1e293b", margin: "0 0 12px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
          Campaign Specifications & Strategic Brief
        </h3>

        {/* Row 1: Campaign Name & Brand Name */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, marginBottom: 12 }}>
          <div>
            <label className="form-mini-label">Campaign Name</label>
            <input
              type="text"
              className="form-input"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. Q1 AI Engineer Hiring Bangalore"
              disabled={busy}
            />
          </div>
          <div>
            <label className="form-mini-label">Brand Name</label>
            <input
              type="text"
              className="form-input"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Zorvyn AI"
              disabled={busy}
            />
          </div>
        </div>

        {/* Row 2: Product / Service & Campaign Objective */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, marginBottom: 12 }}>
          <div>
            <label className="form-mini-label">Product or Service</label>
            <input
              type="text"
              className="form-input"
              value={productService}
              onChange={(e) => setProductService(e.target.value)}
              placeholder="e.g. Autonomous Foundation Neural Models"
              disabled={busy}
            />
          </div>
          <div>
            <label className="form-mini-label">Campaign Objective</label>
            <select
              className="form-input"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              disabled={busy}
            >
              <option value="Recruitment & Talent Acquisition">💼 Recruitment & Hiring</option>
              <option value="Customer Appreciation & Gratitude">🦃 Customer Appreciation & Gratitude</option>
              <option value="Product Launch & Feature Adoption">🚀 Product Launch</option>
              <option value="Brand Awareness & Category Leadership">💡 Brand Awareness</option>
              <option value="Community Engagement & Festive Wishes">🎉 Festival & Community Wishes</option>
              <option value="High-Converting Direct Response & Sales">📈 Lead Generation & Sales</option>
            </select>
          </div>
        </div>

        {/* Row 3: Target Audience & Industry */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, marginBottom: 12 }}>
          <div>
            <label className="form-mini-label">Target Audience</label>
            <input
              type="text"
              className="form-input"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g. Senior AI/ML Engineers in Bangalore"
              disabled={busy}
            />
          </div>
          <div>
            <label className="form-mini-label">Industry</label>
            <input
              type="text"
              className="form-input"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. Artificial Intelligence & DeepTech"
              disabled={busy}
            />
          </div>
        </div>

        {/* Row 4: Tone of Voice & Creative Style */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, marginBottom: 12 }}>
          <div>
            <label className="form-mini-label">Tone of Voice</label>
            <select
              className="form-input"
              value={toneOfVoice}
              onChange={(e) => setToneOfVoice(e.target.value)}
              disabled={busy}
            >
              <option value="Bold & Visionary">🔥 Bold & Visionary</option>
              <option value="Professional & Authoritative">👔 Professional & Authoritative</option>
              <option value="Warm & Empathetic">💛 Warm & Empathetic</option>
              <option value="Luxury & Prestigious">✨ Luxury & Prestigious</option>
              <option value="Playful & Creative">🎨 Playful & Creative</option>
            </select>
          </div>
          <div>
            <label className="form-mini-label">Creative Visual Style</label>
            <select
              className="form-input"
              value={creativeStyle}
              onChange={(e) => setCreativeStyle(e.target.value)}
              disabled={busy}
            >
              {CREATIVE_STYLES.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 5: Brand Colors & Call-to-Action (CTA) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, marginBottom: 8 }}>
          <div>
            <label className="form-mini-label">Brand Palette Colors</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              {brandColors.map((col, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", gap: 4, background: "#f8fafc", padding: "3px 8px", borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <span style={{ width: 14, height: 14, borderRadius: "50%", background: col, border: "1px solid rgba(0,0,0,0.1)" }} />
                  <span style={{ fontSize: "0.72rem", fontFamily: "monospace", color: "#334155" }}>{col}</span>
                </div>
              ))}
              <button
                type="button"
                className="btn-ghost"
                style={{ fontSize: "0.7rem", padding: "3px 8px" }}
                onClick={() => {
                  const pal = ["#1e293b", "#3b82f6", "#10b981"];
                  setBrandColors(pal);
                }}
              >
                Reset
              </button>
            </div>
          </div>
          <div>
            <label className="form-mini-label">Primary Call to Action (CTA)</label>
            <input
              type="text"
              className="form-input"
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              placeholder="e.g. Apply directly via the careers link in bio"
              disabled={busy}
            />
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 4. PLATFORMS & CANVAS ASPECT RATIO                                   */}
      {/* ==================================================================== */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 12, marginBottom: 12 }}>
        {/* Target Channels */}
        <div className="form-group" style={{ margin: 0 }}>
          <label className="form-label" style={{ marginBottom: 6 }}>
            <span>Target Social Channels</span>
            <span className="form-hint">Selected networks</span>
          </label>
          <div className="channel-selector-row">
            <button
              type="button"
              className={`channel-pill ${selectedChannels.includes("linkedin") ? "active linkedin" : ""}`}
              onClick={() => toggleChannel("linkedin")}
            >
              <LinkedInIcon size={16} />
              <span>LinkedIn</span>
            </button>
            <button
              type="button"
              className={`channel-pill ${selectedChannels.includes("instagram") ? "active instagram" : ""}`}
              onClick={() => toggleChannel("instagram")}
            >
              <InstagramIcon size={16} />
              <span>Instagram</span>
            </button>
            <button
              type="button"
              className={`channel-pill ${selectedChannels.includes("facebook") ? "active facebook" : ""}`}
              onClick={() => toggleChannel("facebook")}
            >
              <FacebookIcon size={16} />
              <span>Facebook</span>
            </button>
            <button
              type="button"
              className={`channel-pill ${selectedChannels.includes("twitter") ? "active" : ""}`}
              onClick={() => toggleChannel("twitter")}
              style={{
                background: selectedChannels.includes("twitter") ? "#0f172a" : undefined,
                color: selectedChannels.includes("twitter") ? "#fff" : undefined,
              }}
            >
              <span style={{ fontWeight: 800 }}>𝕏</span>
              <span>Twitter</span>
            </button>
          </div>
        </div>

        {/* Media Aspect Ratio */}
        <div className="form-group" style={{ margin: 0 }}>
          <label className="form-label" style={{ marginBottom: 6 }}>
            <span>Canvas Aspect Ratio</span>
            <span className="form-hint">Standard dimensions</span>
          </label>
          <div className="format-selector-row">
            <button
              type="button"
              className={`format-pill ${socialFormat === "square" ? "active" : ""}`}
              onClick={() => setSocialFormat("square")}
            >
              <strong>Square 1:1</strong>
              <span>1024×1024 Feed</span>
            </button>
            <button
              type="button"
              className={`format-pill ${socialFormat === "portrait" ? "active" : ""}`}
              onClick={() => setSocialFormat("portrait")}
            >
              <strong>Portrait 4:5</strong>
              <span>832×1024 IG/Post</span>
            </button>
            <button
              type="button"
              className={`format-pill ${socialFormat === "landscape" ? "active" : ""}`}
              onClick={() => setSocialFormat("landscape")}
            >
              <strong>Landscape 16:9</strong>
              <span>1024×576 Banner</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 5. CAMPAIGN PROMPT / 8K DIFFUSION DIRECTIVE                          */}
      {/* ==================================================================== */}
      <div className="form-group" style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 8 }}>
          <label htmlFor="campaign-prompt-input" className="form-label" style={{ margin: 0 }}>
            <span>
              AI Visual & Strategic Prompt <span style={{ color: "#dc2626" }}>*</span>
            </span>
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="form-hint">{prompt.length} / 1000 chars</span>
            <button
              type="button"
              className="btn-accent-sm"
              disabled={busy || enhancing || !prompt.trim()}
              onClick={handleEnhancePrompt}
              style={{
                fontSize: "0.76rem",
                padding: "4px 12px",
                borderRadius: 999,
                background: "linear-gradient(135deg, #ff7a2e 0%, #dc5309 100%)",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(220, 83, 9, 0.25)",
              }}
              title="Synthesize 8K commercial diffusion prompt with on-brand lighting & textures"
            >
              <span>{enhancing ? "⏳" : "✨"}</span>
              <span>{enhancing ? "Enhancing..." : "AI Enhance"}</span>
            </button>
          </div>
        </div>

        <textarea
          id="campaign-prompt-input"
          name="prompt"
          className="form-textarea"
          rows={3}
          placeholder="Describe your desired campaign visuals, layout, lighting, and core advertising objective..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={busy}
          required
          minLength={3}
          maxLength={1200}
        />

        {/* Enhanced Directive Card */}
        {enhancedResult && (
          <div className="enhanced-preview-card" style={{ marginTop: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span>✨</span>
                <strong style={{ fontSize: "0.8rem", color: "#dc5309", textTransform: "uppercase" }}>
                  AI Synthesized Visual Directive
                </strong>
                <span className="badge-verified">Verified Safe</span>
              </div>
              <button
                type="button"
                className="btn-ghost"
                style={{ fontSize: "0.72rem", padding: "2px 8px" }}
                onClick={() => {
                  navigator.clipboard.writeText(enhancedResult.enhanced_prompt);
                  setCopiedPrompt(true);
                  setTimeout(() => setCopiedPrompt(false), 2000);
                }}
              >
                {copiedPrompt ? "✓ Copied" : "📋 Copy Prompt"}
              </button>
            </div>
            <p style={{ fontSize: "0.82rem", color: "#1d140e", lineHeight: 1.5, margin: 0, fontStyle: "italic" }}>
              &ldquo;{enhancedResult.enhanced_prompt}&rdquo;
            </p>
            {enhancedResult.creative_strategy && (
              <div style={{ marginTop: 6, fontSize: "0.76rem", color: "#64748b" }}>
                <strong>Creative Strategy:</strong> {enhancedResult.creative_strategy}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 6. ADVANCED & SCHEDULING CONTROLS (Collapsible)                       */}
      {/* ==================================================================== */}
      <div style={{ marginBottom: 12 }}>
        <button
          type="button"
          className="btn-ghost"
          style={{ fontSize: "0.78rem", padding: "4px 8px", color: "#64748b", textDecoration: "underline" }}
          onClick={() => setShowAdvancedFields(!showAdvancedFields)}
        >
          {showAdvancedFields ? "Hide Advanced Settings ▲" : "Show Advanced Parameters (Language, Seed, Schedule) ▼"}
        </button>

        {showAdvancedFields && (
          <div style={{ marginTop: 8, padding: 12, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: 10 }}>
              <div>
                <label className="form-mini-label">Language Localization</label>
                <select
                  className="form-input"
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                >
                  {LOCAL_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.flag} {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-mini-label">Seed (Deterministic)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Optional RNG seed"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                />
              </div>
              <div>
                <label className="form-mini-label">Publishing Schedule</label>
                <select
                  className="form-input"
                  value={scheduleMode}
                  onChange={(e) => setScheduleMode(e.target.value as any)}
                >
                  <option value="now">⚡ Generate & Stage Immediately</option>
                  <option value="schedule">📅 Schedule for Specific Date/Time</option>
                </select>
              </div>
            </div>

            {scheduleMode === "schedule" && (
              <div style={{ marginTop: 8 }}>
                <label className="form-mini-label">Target Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 7. ONE-CLICK GENERATE CAMPAIGN SUBMISSION BUTTON                    */}
      {/* ==================================================================== */}
      <button
        type="submit"
        className="btn-primary-large submit-campaign-btn"
        disabled={busy || !prompt.trim()}
      >
        <Sparkles size={18} color="#ffffff" />
        <span>{busy ? "Synthesizing Multi-Agent Campaign..." : "Generate Full Campaign (1-Click Strategy + 8K Visuals + Platform Copy)"}</span>
      </button>

      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 8, fontSize: "0.72rem", color: "#64748b" }}>
        <span>✓ 8K Commercial Diffusion</span>
        <span>✓ Zero AI Watermarks</span>
        <span>✓ Platform-Native Copywriting</span>
        <span>✓ 100% Brand Color Fidelity</span>
      </div>
    </form>
  );
}
