"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { isUserAdmin } from "../lib/api";
import { ZorvynMarkSVG } from "./BrandLogo";
import { LinkedInIcon, InstagramIcon, FacebookIcon, TelegramIcon } from "./SocialIcons";
import {
  ChevronDown,
  LayoutDashboard,
  Wand2,
  BookOpen,
  Tag,
  ShieldCheck,
  LogOut,
  Sparkles,
  Briefcase,
  Building2,
  Clock,
  Globe,
  Zap,
  Check,
  Heart,
} from "./Icons";

interface CampaignDemo {
  p: string; // Prompt
  c: string; // Caption
  s: [string, string, string]; // Gradients
  w: string; // Scheduled window
}

const CAMPAIGNS: CampaignDemo[] = [
  {
    p: "Flat-lay of recycled kraft packaging, soft morning light, orange accents, minimal, 4:5",
    c: "Plastic-free packaging is going mainstream. Brands that switched this year saw customers notice first. What would you change in your product?",
    s: ["#ff8a3d", "#ffd8a8", "#ffb347"],
    w: "Tue 9:30 AM",
  },
  {
    p: "Creator filming a reel at a desk, warm studio lamp, bold hook text overlay, shallow depth of field",
    c: "Your first three seconds decide everything. Lead with the payoff, not the intro, and let the story catch up. Save this for your next reel.",
    s: ["#dc5309", "#ffb066", "#ffe2bf"],
    w: "Thu 6:15 PM",
  },
  {
    p: "Small team around a laptop, automation dashboard glowing, clean office, golden hour",
    c: "Small teams are quietly outpacing bigger ones by automating the boring parts. Where could an hour a day come back to you?",
    s: ["#b8430a", "#f7a35c", "#ffd29a"],
    w: "Wed 8:00 AM",
  },
];

export function LandingPage() {
  const { user, isAuthenticated, logout } = useAuth();

  // Studio Simulation State
  const canvasRef = useRef<HTMLDivElement>(null);
  const cellsRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const pcRef = useRef<HTMLSpanElement>(null);
  const tmRef = useRef<HTMLTimeElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const trkRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  // Feature Showcase States
  const [selectedBrief, setSelectedBrief] = useState<"hiring" | "thanksgiving" | "billboard" | "scheduling">("hiring");
  const [selectedChannel, setSelectedChannel] = useState<"linkedin" | "instagram" | "facebook" | "telegram">("linkedin");
  const [selectedLang, setSelectedLang] = useState<string>("Hinglish");
  const [selectedCmd, setSelectedCmd] = useState<string>("/festive");
  const [autopilotApproved, setAutopilotApproved] = useState<boolean>(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState<boolean>(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const [subscriberEmail, setSubscriberEmail] = useState<string>("");
  const [subscribed, setSubscribed] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close profile dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setProfileDropdownOpen(false);
      }
    }
    if (profileDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileDropdownOpen]);

  // Auto-running Studio loop
  useEffect(() => {
    let isCancelled = false;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const cellsContainer = cellsRef.current;
    if (cellsContainer && cellsContainer.children.length === 0) {
      for (let i = 0; i < 50; i++) {
        cellsContainer.appendChild(document.createElement("i"));
      }
    }

    const typeWriter = async (el: HTMLElement | null, text: string, speed = 18) => {
      if (!el) return;
      let accum = "";
      for (let k = 0; k < text.length; k++) {
        if (isCancelled) return;
        accum += text[k];
        el.innerHTML = accum + '<span class="caret"></span>';
        await wait(speed);
      }
      if (!isCancelled) el.textContent = text;
    };

    const setStatus = (label: string, isOk = false) => {
      if (!statusRef.current) return;
      statusRef.current.textContent = label;
      statusRef.current.className = `sp${isOk ? " ok" : ""}`;
    };

    const generateSimulation = async () => {
      const cv = canvasRef.current;
      const cs = cellsRef.current?.children;
      if (!cv || !cs) return;

      const order: number[] = [];
      for (let k = 0; k < 50; k++) order.push(k);
      order.sort(() => Math.random() - 0.5);

      for (let k = 0; k < 50; k++) {
        if (isCancelled) return;
        cs[order[k]]?.classList.add("h");
        const progress = (k + 1) / 50;
        if (pcRef.current) pcRef.current.textContent = Math.round(progress * 100) + "%";
        cv.style.setProperty("--bl", (16 * (1 - progress)).toFixed(1));
        await wait(50);
      }
    };

    let campaignIndex = 0;

    const runLoop = async () => {
      while (!isCancelled) {
        const campaign = CAMPAIGNS[campaignIndex % CAMPAIGNS.length];
        campaignIndex++;

        // Reset elements
        const trkBars = trkRef.current?.querySelectorAll("b");
        const chipSpans = chipsRef.current?.querySelectorAll("span");
        const cs = cellsRef.current?.children;

        trkBars?.forEach((b) => b.classList.remove("on"));
        chipSpans?.forEach((c) => c.classList.remove("on"));
        if (cs) {
          for (let i = 0; i < cs.length; i++) cs[i]?.classList.remove("h");
        }

        if (promptRef.current) promptRef.current.textContent = "";
        if (captionRef.current) captionRef.current.textContent = "";
        if (tmRef.current) tmRef.current.textContent = "";
        if (pcRef.current) pcRef.current.textContent = "0%";
        if (canvasRef.current) {
          canvasRef.current.style.setProperty("--bl", "16");
          canvasRef.current.style.setProperty("--s1", campaign.s[0]);
          canvasRef.current.style.setProperty("--s2", campaign.s[1]);
          canvasRef.current.style.setProperty("--s3", campaign.s[2]);
        }

        // 1. Reading trends
        setStatus("Reading trends");
        await wait(900);
        if (isCancelled) return;
        trkBars?.[0]?.classList.add("on");

        // 2. Writing prompt
        setStatus("Writing prompt");
        await typeWriter(promptRef.current, campaign.p, 16);
        if (isCancelled) return;
        trkBars?.[1]?.classList.add("on");

        // 3. Generating image
        setStatus("Generating image");
        canvasRef.current?.classList.add("gen");
        await generateSimulation();
        canvasRef.current?.classList.remove("gen");
        if (isCancelled) return;
        trkBars?.[2]?.classList.add("on");

        // 4. Writing caption
        setStatus("Writing caption");
        await typeWriter(captionRef.current, campaign.c, 16);
        if (isCancelled) return;

        // 5. Scheduling
        setStatus("Scheduling");
        if (chipSpans) {
          for (let j = 0; j < chipSpans.length; j++) {
            await wait(350);
            if (isCancelled) return;
            chipSpans[j]?.classList.add("on");
          }
        }
        trkBars?.[3]?.classList.add("on");
        setStatus("Scheduled", true);
        if (tmRef.current) tmRef.current.textContent = campaign.w;

        await wait(3600);
      }
    };

    runLoop();

    return () => {
      isCancelled = true;
    };
  }, []);

  const displayName = user?.full_name || user?.email?.split("@")[0] || "Account";
  const userInitial = displayName.charAt(0).toUpperCase();
  const isAdmin = isUserAdmin(user);
  const tokensRemaining = user?.tokens_remaining ?? (user?.tokens_total ? user.tokens_total - (user.tokens_used || 0) : 2000);
  const tokensTotal = user?.tokens_total ?? 2000;
  const quotaPct = Math.max(0, Math.min(100, Math.round((tokensRemaining / tokensTotal) * 100)));

  // Multi-channel content matrix
  const briefContent = {
    hiring: {
      title: "Hiring Senior AI Engineer for Bangalore R&D center",
      image: "/Hiring_AI_Engineer_in_Bengaluru_.png",
      headline: "AI ENGINEER · BANGALORE",
      subheadline: "Bangalore R&D Center · Hybrid & Remote Friendly",
      linkedin: {
        text: `We're expanding our AI Core Team in Bangalore! We're hiring a Senior AI Engineer to build cutting-edge autonomous generative models and multi-agent workflows.\n\n• Architect scalable GenAI pipelines & fine-tuned LLM agents\n• Collaborate with global product & design leadership\n• Top-tier package, equity & hybrid flexibility`,
        hashtags: "#AIEngineer #BangaloreTech #GenAI #TechCareers #BengaluruJobs",
        cta: "Apply via link in post",
      },
      instagram: {
        headline: "Join the AI Core Team · Bangalore",
        text: `Ready to build the future of agentic AI? We are hiring Senior AI Engineers in Bangalore. Work with state-of-the-art LLMs, multi-agent swarms, and high-scale infra. Tap link in bio to apply!`,
        hashtags: "#AIEngineer #BangaloreTech #GenAI #TechCareers #Bengaluru",
        cta: "Link in bio to apply",
      },
      facebook: {
        text: `We're hiring Senior AI Engineers for our Bangalore R&D center! Come build next-generation autonomous AI platforms with Zorvyn.`,
        hashtags: "#BangaloreTech #AIEngineers #Hiring #TechCommunity",
        cta: "Comment or DM to connect",
      },
      telegram: {
        text: `🚀 FLASH: Zorvyn AI Lab is hiring Senior AI Engineers in Bangalore. Apply directly via portal or DM team leads.`,
        hashtags: "#JobAlert #BangaloreTech #AIEngineer",
        cta: "Apply via link",
      },
    },
    thanksgiving: {
      title: "Thanksgiving customer appreciation & gratitude",
      image: "/images/thanksgiving_thankyou_card.png",
      headline: "GRATEFUL FOR YOU",
      subheadline: "Happy Thanksgiving from Zorvyn AI",
      linkedin: {
        text: `This Thanksgiving, a simple thank you to the customers who trusted us this year. Here are three things you taught us along the way.\n\n1. High-converting creative is about genuine brand resonance\n2. Pure vector logos build brand trust\n3. Autonomous multi-channel scheduling gives hours back to teams`,
        hashtags: "#Thanksgiving #Gratitude #CustomerFirst #Zorvyn #ZorvynAI",
        cta: "Read full note",
      },
      instagram: {
        headline: "Season's Greetings · Grateful for you",
        text: `This Thanksgiving we are grateful for every one of you. Thank you for being part of our story this year. ✨`,
        hashtags: "#Thanksgiving #Grateful #ThankYou #FestiveVibes",
        cta: "Link in bio",
      },
      facebook: {
        text: `Happy Thanksgiving from all of us! Thank you for being part of our story this year. Enjoy special festive templates all weekend!`,
        hashtags: "#HappyThanksgiving #Grateful #CustomerLove",
        cta: "Learn more",
      },
      telegram: {
        text: `✨ Happy Thanksgiving from all of us at Zorvyn & Zorvyn AI. Thank you for building with us!`,
        hashtags: "#Thanksgiving #Community",
        cta: "View updates",
      },
    },
    billboard: {
      title: "3D Anamorphic Curved Billboard in Times Square",
      image: "/images/billboard_times_square.png",
      headline: "3D ANAMORPHIC BILLBOARD",
      subheadline: "Live in Times Square & Shibuya",
      linkedin: {
        text: `Traditional billboards are static. Next-generation 3D anamorphic curved screens achieve 4.8x higher eyeball conversion. Here's our launch campaign synthesized in 4K.`,
        hashtags: "#3DBillboard #OOH #Innovation #DigitalBillboard #TimesSquare",
        cta: "Watch 8K reveal",
      },
      instagram: {
        headline: "Live in Times Square & Shibuya",
        text: `Stop the scroll in real life. Our 3D curved digital billboard is now live in Times Square & Shibuya. 🏙️✨`,
        hashtags: "#3DBillboard #OOH #DigitalBillboard #TimesSquare",
        cta: "Watch reel in bio",
      },
      facebook: {
        text: `Witness the future of physical advertising. Our 3D anamorphic digital screen campaign went live today in Times Square!`,
        hashtags: "#3DBillboard #TimesSquare #Innovation",
        cta: "Watch video",
      },
      telegram: {
        text: `🏙️ Live reveal: 3D anamorphic curved billboard screen in Times Square. 4K visual synthesis powered by Zorvyn AI.`,
        hashtags: "#Billboard #LiveNow",
        cta: "Watch clip",
      },
    },
    scheduling: {
      title: "Announce our new smart scheduling feature",
      image: "/images/smart_scheduling_preview.png",
      headline: "POST AT THE PERFECT TIME",
      subheadline: "Smart Scheduling Engine · AI Optimization",
      linkedin: {
        text: `Stop guessing when to post ⏰ Smart Scheduling finds the moment your followers are online.\n\nOur models analyze global engagement clusters to publish at the exact peak window for each network, increasing reach by up to 42%.`,
        hashtags: "#NewFeature #SocialMediaTips #Productivity #AIAgents #Zorvyn",
        cta: "Read full announcement",
      },
      instagram: {
        headline: "Post at the perfect time",
        text: `Stop guessing when to post ⏰ Smart Scheduling finds the moment your followers are online. Tap the link in bio to automate your calendar!`,
        hashtags: "#NewFeature #SocialMediaTips #ContentCreator #ZorvynAI",
        cta: "Try it in bio",
      },
      facebook: {
        text: `Say goodbye to manual posting! Zorvyn AI calculates when your followers are browsing and queues your updates automatically. What time do you usually post?`,
        hashtags: "#SmartScheduling #SocialTips #ZorvynAI",
        cta: "Learn more",
      },
      telegram: {
        text: `⏰ Smart Scheduling is live! Queue updates automatically across all your social channels.`,
        hashtags: "#NewFeature #Update",
        cta: "Try now",
      },
    },
  };

  const languageSamples: Record<string, { copy: string; tags: string }> = {
    Hinglish: {
      copy: "Iss Diwali celebrate karo with our special festive drinks! 20% off all week at Zorvyn Café. Miss mat karna! ✨",
      tags: "#DiwaliSpecial #OfferHinglish #HappyDiwali #ZorvynAI",
    },
    हिन्दी: {
      copy: "इस दिवाली हमारे स्पेशल फेस्टिव ड्रिंक्स के साथ जश्न मनाएं! पूरे हफ्ते ज़ोर्विन कैफे में 20% की विशेष छूट। हम आपका इंतजार कर रहे हैं! ✨",
      tags: "#दिवाली #स्पेशलऑफर #त्योहार #शुभदीपावली #ZorvynAI",
    },
    ગુજરાતી: {
      copy: "આ દિવાળીએ અમારા સ્પેશિયલ ઉત્સવના પીણાં સાથે ઉજવો! ઝોર્વિન કાફેમાં આખા અઠવાડિયામાં 20% ડિસ્કાઉન્ટ. અમે તમારી રાહ જોઈ રહ્યા છીએ! ✨",
      tags: "#દિવાળી #ઓફર #સુભદિવાળી #ZorvynAI",
    },
    தமிழ்: {
      copy: "இந்த தீபாவளியை எங்கள் சிறப்பு பண்டிகை பானங்களுடன் கொண்டாடுங்கள்! சோர்வின் கஃபேயில் வாரம் முழுவதும் 20% தள்ளுபடி. ✨",
      tags: "#தீபாவளி #சிறப்புசலுகை #மகிழ்ச்சி #CafeLife",
    },
    العربية: {
      copy: "احتفل بعيد ديوالي مع مشروباتنا الاحتفالية الخاصة! خصم 20% طوال الأسبوع في مقهى يور براند. بانتظاركم دائماً! ✨",
      tags: "#عرض_خاص #ديوالي #مقهى_الحياة #عروض_الموسم",
    },
    Español: {
      copy: "¡Ilumina tu Diwali con nuestras bebidas festivas! 20% de descuento toda la semana en Your Brand Café. ¡Te esperamos! ✨",
      tags: "#Diwali #OfertaEspecial #HappyDiwali #CafeLife",
    },
    "+46 more": {
      copy: "Zorvyn AI natively supports 52 global and regional languages. Your product names, numbers, and links stay untouched while captions resonate culturally.",
      tags: "#GlobalReach #52Languages #MultilingualAI #Zorvyn",
    },
  };

  const commandDetails: Record<string, { name: string; desc: string; format: string }> = {
    "/festive": {
      name: "Festive Season",
      desc: "Your product dressed up for the next festival: /festive Diwali, Eid, or Christmas.",
      format: "1:1 Square",
    },
    "/3dbillboard": {
      name: "3D Billboard",
      desc: "Anamorphic 3D curved billboard projection over futuristic Tokyo Shibuya crossing.",
      format: "16:9 Landscape",
    },
    "/metaad": {
      name: "Meta Ad",
      desc: "High-CTR paid social layout with bold typography hook and product focus.",
      format: "4:5 / 1:1 Feed",
    },
    "/premiumshowcase": {
      name: "Premium Showcase",
      desc: "Luxury studio spotlights with dark obsidian marble reflections and metallic finish.",
      format: "1:1 Square",
    },
    "/lifestyle": {
      name: "Lifestyle Shoot",
      desc: "Authentic in-the-wild photography in warm morning sunlit cafe workspace.",
      format: "9:16 Portrait",
    },
    "/catalog": {
      name: "Clean Catalog",
      desc: "Pure white e-commerce product cutout with soft realistic drop shadow.",
      format: "1:1 Square",
    },
  };

  const faqs = [
    {
      q: "What is Zorvyn AI?",
      a: "Zorvyn AI is an autonomous social media agent by Zorvyn. It reads your brand guidelines, monitors what is trending in your industry, crafts native captions and visuals for Instagram, LinkedIn, and Facebook, and schedules them for peak engagement.",
    },
    {
      q: "How does Zorvyn AI learn my brand?",
      a: "Simply add your website URL. Zorvyn AI extracts your brand colors, logo, products, and tone of voice. Every generated post follows this exact profile, which you can fine-tune at any time.",
    },
    {
      q: "Which social media platforms are supported?",
      a: "Zorvyn AI natively formats, sizes, and schedules content for LinkedIn, Instagram (Feed, Stories, Reels), and Facebook. Each platform receives customized copy and hashtags tailored to its specific audience.",
    },
    {
      q: "Will Autopilot post without asking me?",
      a: "Never without your consent. Autopilot prepares your content calendar 2 to 14 days in advance and sends you a review link via Slack, Telegram, or email. You tap Approve, Edit, or Skip with one touch.",
    },
    {
      q: "Will Zorvyn AI change or redraw my logo?",
      a: "No. The AI never redraws your logo. Your actual high-resolution logo file is placed on top of campaign visuals in the exact position and scale you specify.",
    },
    {
      q: "Can my team review posts before they are published?",
      a: "Yes. Zorvyn AI supports multi-user collaboration with draft queues, review notifications, and role-based approvals so stakeholders can sign off before publication.",
    },
    {
      q: "Do I need design or copywriting skills?",
      a: "None. You provide a single sentence or prompt, and the AI handles the copywriting, hashtag research, and visual generation automatically.",
    },
  ];

  return (
    <div className="landing-body">
      {/* Navigation Header */}
      <header>
        <div className="wrap">
          <nav>
            <Link className="logo" href="#top" aria-label="Zorvyn AI home" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <span className="mark" style={{ background: "transparent", border: "none", width: "auto", height: "auto", display: "inline-flex", alignItems: "center" }}>
                <ZorvynMarkSVG size={34} />
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 6, lineHeight: 1 }}>
                <span
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 700,
                    fontSize: "24px",
                    color: "var(--ink)",
                    letterSpacing: "-0.5px",
                  }}
                >
                  Zorvyn
                </span>
                <span
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 700,
                    fontSize: "13px",
                    color: "#14141A",
                    background: "#F97316",
                    padding: "3px 8px",
                    borderRadius: "6px",
                  }}
                >
                  AI
                </span>
                <span
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 600,
                    fontSize: "10px",
                    color: "#ea580c",
                    background: "rgba(234, 88, 12, 0.08)",
                    border: "1px solid rgba(234, 88, 12, 0.25)",
                    padding: "2px 6px",
                    borderRadius: "999px",
                    letterSpacing: "0.5px",
                    textTransform: "uppercase",
                    lineHeight: 1.4,
                  }}
                >
                  Beta
                </span>
              </div>
            </Link>

            <div className="links">
              <a href="#channels">Channels</a>
              <a href="#languages">Languages</a>
              <a href="#studio">Image Studio</a>
              <a href="#autopilot">Autopilot</a>
              <a href="#brands">Brands</a>
              <a href="#faq">FAQ</a>
            </div>

            <div className="nav-right">
              {mounted && isAuthenticated && user ? (
                <>
                  <Link className="landing-studio-btn" href="/dashboard">
                    <span>Go to Studio</span>
                    <span className="btn-arrow">→</span>
                  </Link>

                  <div className="nav-profile-relative" ref={profileDropdownRef}>
                    <button
                      type="button"
                      className={`nav-user-pill-btn ${profileDropdownOpen ? "active" : ""}`}
                      onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                      aria-expanded={profileDropdownOpen}
                      aria-label="User profile and account settings"
                    >
                      <div className="nav-user-avatar-wrap">
                        <span className="nav-user-avatar">{userInitial}</span>
                        <span className="nav-status-beacon" />
                      </div>
                      <span className="nav-user-name">{displayName}</span>
                      <span className="nav-user-credit-pill" style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        padding: "2px 7px",
                        borderRadius: 100,
                        fontSize: 11,
                        fontWeight: 700,
                        background: "rgba(234, 88, 12, 0.15)",
                        color: "#ea580c",
                        border: "1px solid rgba(234, 88, 12, 0.3)",
                      }}>
                        <Zap size={10} color="#ea580c" />
                        <span>{tokensRemaining.toLocaleString()}</span>
                      </span>
                      {isAdmin && (
                        <span className="nav-user-role-badge admin">
                          Admin
                        </span>
                      )}
                      <ChevronDown size={13} className={`nav-chevron ${profileDropdownOpen ? "open" : ""}`} />
                    </button>

                    {profileDropdownOpen && (
                      <div className="nav-landing-dropdown" role="menu">
                        <div className="dropdown-user-header">
                          <div className="nav-user-avatar-wrap large">
                            <span className="nav-user-avatar large">{userInitial}</span>
                            <span className="nav-status-beacon" />
                          </div>
                          <div className="dropdown-user-meta">
                            <div className="dropdown-name-row">
                              <span className="dropdown-user-name">{displayName}</span>
                              <span className={`nav-user-role-badge ${isAdmin ? "admin" : "pro"}`}>
                                {isAdmin ? (
                                  <>
                                    <ShieldCheck size={11} style={{ display: "inline-block", verticalAlign: "middle", marginRight: 3 }} />
                                    <span>Admin</span>
                                  </>
                                ) : (
                                  <>
                                    <Sparkles size={11} style={{ display: "inline-block", verticalAlign: "middle", marginRight: 3 }} />
                                    <span>Pro</span>
                                  </>
                                )}
                              </span>
                            </div>
                            <span className="dropdown-user-email">{user.email}</span>
                          </div>
                        </div>

                        {/* Tokenized Diffusion Credits Card */}
                        <div style={{
                          margin: "8px 12px 10px",
                          padding: "10px 12px",
                          background: "rgba(255, 255, 255, 0.03)",
                          border: "1px solid rgba(255, 255, 255, 0.08)",
                          borderRadius: "10px",
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", fontWeight: 600, color: "#ea580c" }}>
                              <Zap size={12} color="#ea580c" />
                              <span>Diffusion Credits</span>
                            </div>
                            <span style={{ fontSize: "11px", fontWeight: 700, color: "#fff" }}>
                              {tokensRemaining.toLocaleString()} / {tokensTotal.toLocaleString()}
                            </span>
                          </div>
                          <div style={{ height: "5px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden", marginBottom: "6px" }}>
                            <div style={{
                              height: "100%",
                              width: `${quotaPct}%`,
                              background: "linear-gradient(90deg, #ea580c, #f97316)",
                              borderRadius: "3px",
                            }} />
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10px", color: "rgba(255,255,255,0.5)" }}>
                            <span>⚡ 10 tokens / visual generation</span>
                            <span style={{ color: "#34d399", fontWeight: 500 }}>Active</span>
                          </div>
                        </div>

                        <div className="dropdown-menu-list">
                          <Link
                            href="/dashboard"
                            className="dropdown-menu-item"
                            onClick={() => setProfileDropdownOpen(false)}
                          >
                            <div className="menu-icon-gem orange">
                              <LayoutDashboard size={15} />
                            </div>
                            <div className="menu-item-text">
                              <span className="menu-title">Command Dashboard</span>
                              <span className="menu-sub">Executive metrics & live activity</span>
                            </div>
                          </Link>

                          <Link
                            href="/dashboard"
                            className="dropdown-menu-item"
                            onClick={() => setProfileDropdownOpen(false)}
                          >
                            <div className="menu-icon-gem accent">
                              <Wand2 size={15} />
                            </div>
                            <div className="menu-item-text">
                              <span className="menu-title">AI Creative Studio</span>
                              <span className="menu-sub">Generate 8K visuals & captions</span>
                            </div>
                          </Link>

                          <Link
                            href="/dashboard"
                            className="dropdown-menu-item"
                            onClick={() => setProfileDropdownOpen(false)}
                          >
                            <div className="menu-icon-gem blue">
                              <BookOpen size={15} />
                            </div>
                            <div className="menu-item-text">
                              <span className="menu-title">Prompt Library</span>
                              <span className="menu-sub">70+ curated brand prompts</span>
                            </div>
                          </Link>

                          {isAdmin && (
                            <Link
                              href="/admin"
                              className="dropdown-menu-item"
                              onClick={() => setProfileDropdownOpen(false)}
                            >
                              <div className="menu-icon-gem red">
                                <ShieldCheck size={15} />
                              </div>
                              <div className="menu-item-text">
                                <span className="menu-title">Enterprise Admin Suite</span>
                                <span className="menu-sub">Security, RBAC, telemetry & audits</span>
                              </div>
                            </Link>
                          )}
                        </div>

                        <div className="dropdown-footer">
                          <button
                            type="button"
                            className="dropdown-logout-btn"
                            onClick={() => {
                              setProfileDropdownOpen(false);
                              logout();
                            }}
                          >
                            <LogOut size={15} />
                            <span>Sign Out of Session</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Link className="btn ghost s nav-btn-desktop" href="/login">
                    Sign In
                  </Link>
                  <Link className="landing-studio-btn" href="/signup">
                    <span>Create Account</span>
                    <span className="btn-arrow">→</span>
                  </Link>
                </>
              )}

              {/* Mobile Hamburger Toggle Button */}
              <button
                type="button"
                className={`hamburger-btn ${mobileMenuOpen ? "open" : ""}`}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle navigation menu"
              >
                <span className="hamburger-bar" />
                <span className="hamburger-bar" />
                <span className="hamburger-bar" />
              </button>
            </div>
          </nav>
        </div>

        {/* Mobile Slide-down Drawer */}
        {mobileMenuOpen && (
          <>
            <div
              className="mobile-drawer-backdrop"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="mobile-drawer">
              <div className="mobile-nav-links">
                <a
                  className="mobile-nav-link"
                  href="#channels"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>Channels</span>
                  <span>→</span>
                </a>
                <a
                  className="mobile-nav-link"
                  href="#languages"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>52 Languages</span>
                  <span>→</span>
                </a>
                <a
                  className="mobile-nav-link"
                  href="#studio"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>Image Studio</span>
                  <span>→</span>
                </a>
                <a
                  className="mobile-nav-link"
                  href="#autopilot"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>Autopilot Calendar</span>
                  <span>→</span>
                </a>
                <a
                  className="mobile-nav-link"
                  href="#brands"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>Brand Guardrails</span>
                  <span>→</span>
                </a>
                <a
                  className="mobile-nav-link"
                  href="#faq"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>FAQ</span>
                  <span>→</span>
                </a>
              </div>

              <div className="mobile-nav-auth">
                {mounted && isAuthenticated && user ? (
                  <>
                    <div className="mobile-user-card">
                      <div className="nav-user-avatar-wrap">
                        <span className="nav-user-avatar large">{userInitial}</span>
                        <span className="nav-status-beacon" />
                      </div>
                      <div className="mobile-user-info">
                        <div className="mobile-user-name-row">
                          <span className="mobile-user-name">{displayName}</span>
                          <span className={`nav-user-role-badge ${isAdmin ? "admin" : "pro"}`}>
                            {isAdmin ? "Admin" : "Pro"}
                          </span>
                        </div>
                        <span className="mobile-user-email">{user.email}</span>
                      </div>
                    </div>

                    <Link
                      className="btn p"
                      href="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      style={{ width: "100%", justifyContent: "center", marginBottom: 8 }}
                    >
                      Open Studio Dashboard →
                    </Link>

                    {isAdmin && (
                      <Link
                        className="btn o mobile-admin-link"
                        href="/admin"
                        onClick={() => setMobileMenuOpen(false)}
                        style={{
                          width: "100%",
                          justifyContent: "center",
                          marginBottom: 8,
                          border: "1px solid rgba(249, 115, 22, 0.4)",
                          background: "rgba(249, 115, 22, 0.1)",
                          color: "#ea580c",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          fontWeight: 700,
                          padding: "10px 16px",
                          borderRadius: 10,
                          textDecoration: "none",
                        }}
                      >
                        <ShieldCheck size={16} />
                        <span>Enterprise Admin Suite</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="btn ghost"
                      style={{ width: "100%", justifyContent: "center", color: "#e11d48" }}
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      className="btn p"
                      href="/signup"
                      onClick={() => setMobileMenuOpen(false)}
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      Create Account
                    </Link>
                    <Link
                      className="btn o"
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      Sign In
                    </Link>
                  </>
                )}
                <div style={{ textAlign: "center", marginTop: 8 }}>
                  <span className="footer-status-pill">
                    <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 6px #10b981", marginRight: 6, verticalAlign: "middle" }} /> Autonomous Agent Engine v2.4 Online
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </header>

      {/* Main Hero & Studio Demo */}
      <main id="top">
        <div className="wrap">
          <div className="hero">
            <div>
              <h1>Social media that posts itself.</h1>
              <p className="l">
                Zorvyn AI finds what’s trending in your niche, writes the caption,
                creates the image and schedules it to Instagram, Facebook and LinkedIn.
              </p>
              <div className="cta">
                {mounted && isAuthenticated ? (
                  <Link className="btn p" href="/dashboard">
                    Open Studio Dashboard →
                  </Link>
                ) : (
                  <Link className="btn p" href="/signup">
                    Start free trial
                  </Link>
                )}
                <a className="btn o" href="#channels">
                  See how it works
                </a>
              </div>
              <p className="note">
                No design skills needed. You approve, or let it run on auto.
              </p>
            </div>

            <div className="panel">
              <div className="glow">
                <div
                  className="studio"
                  role="img"
                  aria-label="Animated demo: Zorvyn AI writes a prompt, generates an image, writes a caption and schedules the post"
                >
                  <div className="sb">
                    <span className="dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="sn">Zorvyn Studio</span>
                    <span className="sp" ref={statusRef}>
                      Reading trends
                    </span>
                  </div>

                  <div className="trk" ref={trkRef}>
                    <b />
                    <b />
                    <b />
                    <b />
                  </div>

                  <div className="lbl">Image prompt</div>
                  <div className="pt" ref={promptRef} />

                  <div className="canvas" ref={canvasRef} id="cv">
                    <svg
                      viewBox="0 0 320 160"
                      preserveAspectRatio="xMidYMid slice"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" style={{ stopColor: "var(--s1)" }} />
                          <stop offset="1" style={{ stopColor: "var(--s2)" }} />
                        </linearGradient>
                      </defs>
                      <rect width="320" height="160" fill="url(#sk)" />
                      <circle cx="232" cy="58" r="28" style={{ fill: "var(--s3)" }} />
                      <path
                        d="M0 118Q80 78 170 108T320 96V160H0Z"
                        fill="#7a2f08"
                        opacity=".55"
                      />
                      <path
                        d="M0 134Q90 108 190 130T320 122V160H0Z"
                        fill="#3b1503"
                        opacity=".75"
                      />
                      <rect x="46" y="96" width="44" height="34" rx="4" fill="#c97b3a" />
                      <rect x="96" y="106" width="34" height="24" rx="4" fill="#e6a35f" />
                      <rect
                        x="60"
                        y="88"
                        width="16"
                        height="8"
                        rx="2"
                        fill="#fff4ec"
                        opacity=".8"
                      />
                    </svg>
                    <div className="cells" ref={cellsRef} id="cells" />
                    <div className="scan2" />
                    <span className="pc" ref={pcRef}>
                      0%
                    </span>
                  </div>

                  <div className="lbl">Caption</div>
                  <div className="ct" ref={captionRef} />

                  <div className="chips" ref={chipsRef}>
                    <span data-p>Instagram</span>
                    <span data-p>Facebook</span>
                    <span data-p>LinkedIn</span>
                    <time ref={tmRef} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Value Prop Ribbon */}
          <div className="stat-strip">
            <div className="stat-item">
              <span className="stat-num">1</span>
              <span className="stat-label">brief to start</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">3</span>
              <span className="stat-label">platforms per brief</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">6</span>
              <span className="stat-label">studio image commands</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">0</span>
              <span className="stat-label">design skills needed</span>
            </div>
          </div>
        </div>

        {/* Section 1: One Brief, Every Channel */}
        <section id="channels" className="band">
          <div className="wrap">
            <div className="brief-section">
              <div>
                <div className="eyebrow">One brief, every channel</div>
                <h2 className="t">Write once. Native everywhere.</h2>
                <p style={{ color: "var(--mut)", fontSize: "18px", margin: "16px 0 24px" }}>
                  Each platform gets its own version: a thoughtful LinkedIn post, a punchy
                  Instagram caption, a friendly Facebook update. Same message, the right
                  tone and size for each.
                </p>

                <div className="brief-check-list">
                  <div className="brief-check-row">
                    <span className="brief-check-icon">✓</span>
                    <span className="brief-check-text">Captions sized and toned for each network</span>
                  </div>
                  <div className="brief-check-row">
                    <span className="brief-check-icon">✓</span>
                    <span className="brief-check-text">Hashtags chosen per platform, never copy-pasted</span>
                  </div>
                  <div className="brief-check-row">
                    <span className="brief-check-icon">✓</span>
                    <span className="brief-check-text">One image shared across all three, or one for each</span>
                  </div>
                </div>

                <div className="brief-selector-box">
                  <span className="brief-selector-title">
                    Try sample campaign briefs:
                  </span>
                  <button
                    type="button"
                    className={`brief-pill-btn ${selectedBrief === "hiring" ? "active" : ""}`}
                    onClick={() => setSelectedBrief("hiring")}
                  >
                    <span className="brief-pill-label" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <Briefcase size={14} style={{ color: "#38bdf8", flexShrink: 0 }} />
                      <span>“We&apos;re hiring a Senior AI Engineer for Bangalore”</span>
                    </span>
                    <span className="brief-pill-arrow">→</span>
                  </button>
                  <button
                    type="button"
                    className={`brief-pill-btn ${selectedBrief === "thanksgiving" ? "active" : ""}`}
                    onClick={() => setSelectedBrief("thanksgiving")}
                  >
                    <span className="brief-pill-label" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <Sparkles size={14} style={{ color: "#f59e0b", flexShrink: 0 }} />
                      <span>“Thanksgiving customer appreciation & gratitude”</span>
                    </span>
                    <span className="brief-pill-arrow">→</span>
                  </button>
                  <button
                    type="button"
                    className={`brief-pill-btn ${selectedBrief === "billboard" ? "active" : ""}`}
                    onClick={() => setSelectedBrief("billboard")}
                  >
                    <span className="brief-pill-label" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <Building2 size={14} style={{ color: "#a855f7", flexShrink: 0 }} />
                      <span>“3D Anamorphic Curved Billboard in Times Square”</span>
                    </span>
                    <span className="brief-pill-arrow">→</span>
                  </button>
                  <button
                    type="button"
                    className={`brief-pill-btn ${selectedBrief === "scheduling" ? "active" : ""}`}
                    onClick={() => setSelectedBrief("scheduling")}
                  >
                    <span className="brief-pill-label" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <Clock size={14} style={{ color: "#10b981", flexShrink: 0 }} />
                      <span>“Announce our new smart scheduling feature”</span>
                    </span>
                    <span className="brief-pill-arrow">→</span>
                  </button>
                </div>
              </div>

              {/* Interactive Mockup Display */}
              <div>
                <div className="channel-tab-row">
                  <button
                    type="button"
                    className={`channel-tab-btn ${selectedChannel === "linkedin" ? "active" : ""}`}
                    onClick={() => setSelectedChannel("linkedin")}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <LinkedInIcon size={16} />
                    <span>LinkedIn</span>
                  </button>
                  <button
                    type="button"
                    className={`channel-tab-btn ${selectedChannel === "instagram" ? "active" : ""}`}
                    onClick={() => setSelectedChannel("instagram")}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <InstagramIcon size={16} />
                    <span>Instagram</span>
                  </button>
                  <button
                    type="button"
                    className={`channel-tab-btn ${selectedChannel === "facebook" ? "active" : ""}`}
                    onClick={() => setSelectedChannel("facebook")}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <FacebookIcon size={16} />
                    <span>Facebook</span>
                  </button>
                  <button
                    type="button"
                    className={`channel-tab-btn ${selectedChannel === "telegram" ? "active" : ""}`}
                    onClick={() => setSelectedChannel("telegram")}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <TelegramIcon size={16} />
                    <span>Telegram</span>
                  </button>
                </div>

                <div className="mockup-display-card">
                  <div className="mockup-header">
                    <div className="mockup-avatar" style={{ padding: 0, overflow: "hidden", background: "#14141A", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <ZorvynMarkSVG size={26} />
                    </div>
                    <div className="mockup-title-meta">
                      <strong>zorvyn.ai</strong>
                      <span>
                        {selectedChannel === "linkedin"
                          ? "Company · 12,480 followers · 2h"
                          : selectedChannel === "instagram"
                            ? "Original audio"
                            : "Sponsored · Public"}
                      </span>
                    </div>
                    <span className="checks-badge" style={{ marginLeft: "auto" }}>
                      All checks passed ✓
                    </span>
                  </div>

                  {/* Image with Brand Logo and Real Visual Artwork */}
                  <div className="mockup-image-box" key={`${selectedBrief}-${selectedChannel}`} style={{ position: "relative", overflow: "hidden", minHeight: 200, background: "#0f172a" }}>
                    <img
                      src={briefContent[selectedBrief].image}
                      alt={briefContent[selectedBrief].title}
                      loading="lazy"
                      decoding="async"
                      style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }}
                    />
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.3) 60%, transparent 100%)" }} />
                    <div className="mockup-logo-badge zorvyn-brand-watermark" style={{ zIndex: 3, display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 10px", background: "rgba(20, 20, 26, 0.90)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderRadius: 8, border: "1px solid rgba(249, 115, 22, 0.5)", boxShadow: "0 4px 14px rgba(0, 0, 0, 0.5)" }}>
                      <ZorvynMarkSVG size={18} />
                      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "11px", letterSpacing: "1.2px", color: "#FFF7ED" }}>ZORVYN AI</span>
                    </div>
                    <div className="mockup-image-overlay-content">
                      <span className="mockup-headline-text">
                        {briefContent[selectedBrief].headline}
                      </span>
                      <span className="mockup-subheadline-text">
                        {briefContent[selectedBrief].subheadline}
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Caption Body */}
                  <div className="mockup-body-text">
                    {briefContent[selectedBrief][selectedChannel].text}
                  </div>

                  {/* Hashtags */}
                  {"hashtags" in briefContent[selectedBrief][selectedChannel] && (
                    <div className="mockup-hashtags">
                      {briefContent[selectedBrief][selectedChannel].hashtags}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Local Languages */}
        <section id="languages">
          <div className="wrap">
            <div style={{ textAlign: "center", maxWidth: 680, margin: "0 auto" }}>
              <div className="eyebrow">Local languages</div>
              <h2 className="t">Speak your customers&apos; language.</h2>
              <p style={{ color: "var(--mut)", fontSize: "18px", marginTop: "12px" }}>
                Pick a language in Studio and the caption and hashtags are written
                natively in it, not translated word for word. 52 languages supported.
              </p>
            </div>

            {/* Language Pills */}
            <div className="languages-bar" style={{ justifyContent: "center" }}>
              {Object.keys(languageSamples).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`lang-chip-btn ${selectedLang === lang ? "active" : ""}`}
                  onClick={() => setSelectedLang(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>

            {/* Language Preview Card */}
            <div style={{ maxWidth: 640, margin: "0 auto" }}>
              <div className="mockup-display-card">
                <div className="mockup-header">
                  <div className="mockup-avatar" style={{ padding: 0, overflow: "hidden", background: "#14141A", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ZorvynMarkSVG size={26} />
                  </div>
                  <div className="mockup-title-meta">
                    <strong>zorvyn.ai</strong>
                    <span>Diwali Special · 20% off</span>
                  </div>
                  <span className="checks-badge" style={{ marginLeft: "auto" }}>
                    Native {selectedLang}
                  </span>
                </div>

                <div className="mockup-body-text" style={{ fontSize: "16px" }}>
                  {languageSamples[selectedLang].copy}
                </div>

                <div className="mockup-hashtags">
                  {languageSamples[selectedLang].tags}
                </div>

                <div
                  style={{
                    paddingTop: 12,
                    borderTop: "1px solid rgba(255, 150, 70, 0.2)",
                    fontSize: "13px",
                    color: "#c9a48c",
                  }}
                >
                  ✓ Your brand, prices, and links stay untouched
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Image Studio (Slash Commands) */}
        <section id="studio" className="band">
          <div className="wrap">
            <div className="studio-grid-wrap">
              <div>
                <div className="eyebrow">Image studio</div>
                <h2 className="t">One product photo. Six studio shoots.</h2>
                <p style={{ color: "var(--mut)", fontSize: "18px", margin: "16px 0 24px" }}>
                  Attach a photo of your product, type a slash command, and get a ready-made
                  campaign visual in the right size, with your logo placed on top.
                </p>

                <div className="commands-grid">
                  {Object.entries(commandDetails).map(([cmd, item]) => (
                    <button
                      key={cmd}
                      type="button"
                      className={`cmd-btn ${selectedCmd === cmd ? "active" : ""}`}
                      onClick={() => setSelectedCmd(cmd)}
                    >
                      <div>
                        <code>{cmd}</code>
                        <span className="cmd-name">{item.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Slash Command Visual Result */}
              <div>
                <div className="mockup-display-card">
                  <div className="mockup-header">
                    <span style={{ font: "700 13px ui-monospace", color: "#ffb347" }}>
                      headphones.jpg {selectedCmd}
                    </span>
                    <span className="checks-badge" style={{ marginLeft: "auto" }}>
                      Done · logo placed
                    </span>
                  </div>

                  <div
                    className="mockup-image-box"
                    style={{
                      aspectRatio: selectedCmd === "/lifestyle" ? "4/5" : "1/1",
                      position: "relative",
                      overflow: "hidden",
                      background: "#0f172a",
                    }}
                  >
                    <img
                      src={
                        selectedCmd === "/festive"
                          ? "/images/thanksgiving_thankyou_card.png"
                          : selectedCmd === "/3dbillboard"
                            ? "/images/billboard_times_square.png"
                            : selectedCmd === "/catalog"
                              ? "/images/smart_scheduling_preview.png"
                              : selectedCmd === "/premiumshowcase"
                                ? "/images/tech_showcase_preview.png"
                                : selectedCmd === "/metaad"
                                  ? "/images/meta_ad_showcase.png"
                                  : selectedCmd === "/lifestyle"
                                    ? "/images/lifestyle_cafe_shoot.png"
                                    : "/images/thanksgiving_hero_card.png"
                      }
                      alt={commandDetails[selectedCmd].name}
                      loading="lazy"
                      decoding="async"
                      style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }}
                    />
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 50%)" }} />
                    <div className="mockup-logo-badge zorvyn-brand-watermark" style={{ zIndex: 3, display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 10px", background: "rgba(20, 20, 26, 0.90)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderRadius: 8, border: "1px solid rgba(249, 115, 22, 0.5)", boxShadow: "0 4px 14px rgba(0, 0, 0, 0.5)" }}>
                      <ZorvynMarkSVG size={18} />
                      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "11px", letterSpacing: "1.2px", color: "#FFF7ED" }}>ZORVYN AI</span>
                    </div>
                    <div style={{ position: "relative", zIndex: 2, textAlign: "center", padding: 20, marginTop: "auto" }}>
                      <span
                        style={{
                          fontSize: "20px",
                          fontWeight: 800,
                          color: "#ffd29a",
                          display: "block",
                          marginBottom: 4,
                          textShadow: "0 2px 8px rgba(0,0,0,0.9)",
                        }}
                      >
                        {commandDetails[selectedCmd].name.toUpperCase()}
                      </span>
                      <span style={{ fontSize: "12px", color: "#e2e8f0", textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
                        Format: {commandDetails[selectedCmd].format}
                      </span>
                    </div>
                  </div>

                  <div style={{ fontSize: "14px", color: "#ffe9d8" }}>
                    {commandDetails[selectedCmd].desc}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Autopilot Calendar */}
        <section id="autopilot">
          <div className="wrap">
            <div className="autopilot-grid-wrap">
              <div>
                <div className="eyebrow">Autopilot</div>
                <h2 className="t">Your posts, planned and written. You just say yes.</h2>
                <p style={{ color: "var(--mut)", fontSize: "18px", margin: "16px 0 28px" }}>
                  Tell Autopilot how often to post and what about. It plans your next two
                  weeks, writes each post a couple of days ahead, and asks for your OK.
                  Approve from your phone in one tap.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "flex", gap: 12 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: "var(--or)",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: "13px",
                        flexShrink: 0,
                      }}
                    >
                      1
                    </span>
                    <span style={{ fontSize: "15px" }}>
                      <strong>It plans your fortnight:</strong> Tips, offers, industry news,
                      and festivals at the best time for each platform.
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: 12 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: "var(--or)",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: "13px",
                        flexShrink: 0,
                      }}
                    >
                      2
                    </span>
                    <span style={{ fontSize: "15px" }}>
                      <strong>It writes two days ahead:</strong> In your brand voice and
                      language, with an on-brand image checked against safety rules.
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: 12 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: "var(--or)",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: "13px",
                        flexShrink: 0,
                      }}
                    >
                      3
                    </span>
                    <span style={{ fontSize: "15px" }}>
                      <strong>You approve:</strong> Read it, tweak it if you like, tap Approve.
                      Or skip it.
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: 12 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: "var(--or)",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: "13px",
                        flexShrink: 0,
                      }}
                    >
                      4
                    </span>
                    <span style={{ fontSize: "15px" }}>
                      <strong>It posts on time:</strong> Straight to LinkedIn, Instagram and
                      Facebook, organized on your visual calendar.
                    </span>
                  </div>
                </div>
              </div>

              {/* Autopilot Weekly Card */}
              <div className="autopilot-card">
                <div className="autopilot-top-meta">
                  <strong style={{ color: "#fff" }}>Autopilot · This week</strong>
                  <span className="checks-badge">On · 3 posts planned</span>
                </div>

                <div className="week-timeline">
                  <div className="day-col">
                    <span className="day-name">Mon</span>
                    <span style={{ fontSize: "11px", color: "#c9a48c" }}>Trend radar</span>
                  </div>
                  <div className="day-col active-day">
                    <span className="day-name">Tue 9:00</span>
                    <span className="post-slot-pill action-needed">Tip · Needs OK</span>
                  </div>
                  <div className="day-col">
                    <span className="day-name">Wed</span>
                    <span style={{ fontSize: "11px", color: "#c9a48c" }}>Analysis</span>
                  </div>
                  <div className="day-col">
                    <span className="day-name">Thu 11:00</span>
                    <span className="post-slot-pill">Diwali Festive</span>
                  </div>
                  <div className="day-col">
                    <span className="day-name">Fri 10:00</span>
                    <span className="post-slot-pill">Weekend Offer</span>
                  </div>
                </div>

                {/* Single Post Approval Card */}
                <div className="approval-box">
                  <div className="approval-header">
                    <span>LinkedIn · Tue 9:00 AM</span>
                    <span style={{ color: "#ffd29a" }}>OK needed by Tue 3 AM</span>
                  </div>
                  <p style={{ margin: 0, fontSize: "14px", color: "#ffe9d8", lineHeight: 1.5 }}>
                    “Three numbers worth checking every Monday before you plan your week, and
                    what each one tells you about your content reach…”
                  </p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", color: "#c9a48c" }}>
                      Slot: Weekly tips · Checks passed ✓
                    </span>
                    <div className="approval-actions">
                      <button
                        type="button"
                        className="btn-approve"
                        onClick={() => setAutopilotApproved(!autopilotApproved)}
                      >
                        {autopilotApproved ? "✓ Approved!" : "Approve"}
                      </button>
                      <button
                        type="button"
                        className="btn ghost s"
                        style={{ color: "#c9a48c", fontSize: "12px", padding: 0 }}
                      >
                        edit / skip
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "12px",
                    color: "#c9a48c",
                    paddingTop: 8,
                    borderTop: "1px solid rgba(255, 150, 70, 0.2)",
                  }}
                >
                  <span>This week: {autopilotApproved ? "1" : "0"} of 3 posted</span>
                  <span>Images: 4 of 12 this month</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Built for Brands (8 Features) */}
        <section id="brands" className="band">
          <div className="wrap">
            <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto" }}>
              <div className="eyebrow">Built for brands</div>
              <h2 className="t">Everything you need to post with confidence</h2>
              <p style={{ color: "var(--mut)", fontSize: "18px", marginTop: "12px" }}>
                Zorvyn AI learns how your brand looks and sounds, then lets your team
                create, refine, approve, and publish in one place.
              </p>
            </div>

            <div className="brand-features-grid">
              {/* Feature 1 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual">
                  <strong style={{ color: "var(--or)" }}>zorvyn.ai</strong>
                  <span style={{ color: "var(--mut)" }}>Tone: warm, expert · 12 products</span>
                  <span style={{ color: "var(--ok)", fontWeight: 700 }}>✓ Logo & colors found</span>
                </div>
                <h3>Learns from your website</h3>
                <p>
                  Add your website and Zorvyn AI builds your brand profile: products, tone of
                  voice, colors and logo. Every post follows it.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual" style={{ background: "#140c07", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <div className="mockup-logo-badge zorvyn-brand-watermark" style={{ position: "static", display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", background: "rgba(20, 20, 26, 0.90)", border: "1px solid rgba(249, 115, 22, 0.5)", borderRadius: 8 }}>
                    <ZorvynMarkSVG size={18} />
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "11px", letterSpacing: "1.2px", color: "#FFF7ED" }}>ZORVYN AI</span>
                  </div>
                  <span style={{ color: "#c9a48c", fontSize: "11px" }}>
                    Real vector / PNG file placed as is
                  </span>
                </div>
                <h3>Your real logo on every image</h3>
                <p>
                  The AI never redraws your logo. Your actual logo file is placed on each image,
                  so it&apos;s always crisp and correct.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual">
                  <span>“Make the background blue”</span>
                  <span style={{ color: "var(--or)", fontWeight: 700 }}>v1 → v2 · Done, here is version 2</span>
                </div>
                <h3>Refine it in chat</h3>
                <p>
                  Not quite right? Ask for a change in plain words. Every revision is kept in
                  version history so you can go back.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual" style={{ background: "#140c07", color: "#ffe9d8" }}>
                  <span style={{ color: "#5be0a4" }}>✓ Brand profile loaded</span>
                  <span style={{ color: "#ffd29a" }}>✓ 3 trending angles found</span>
                  <span style={{ color: "#ff7a2e" }}>› Writing LinkedIn caption...</span>
                </div>
                <h3>Watch the AI work, live</h3>
                <p>
                  See the research and captions appear as they are written, instead of waiting
                  blindly on a spinner.
                </p>
              </div>

              {/* Feature 5 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual">
                  <strong>Zorvyn Review Request</strong>
                  <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                    <span style={{ background: "#157a4b", color: "#fff", padding: "2px 8px", borderRadius: 4 }}>
                      Approve
                    </span>
                    <span style={{ background: "var(--line)", padding: "2px 8px", borderRadius: 4 }}>
                      Request changes
                    </span>
                  </div>
                </div>
                <h3>Approvals by email & mobile</h3>
                <p>
                  Send a post for review. Your reviewer approves or asks for changes directly
                  from their phone before anything goes live.
                </p>
              </div>

              {/* Feature 6 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual" style={{ gap: 4 }}>
                  <span style={{ fontWeight: 700 }}>Regional Festival Radar:</span>
                  <span style={{ color: "var(--mut)" }}>IN Diwali · UAE National Day · US Thanksgiving</span>
                  <span style={{ color: "var(--mut)" }}>UAE Eid al-Fitr · UK Bonfire · SG Lunar New Year</span>
                </div>
                <h3>Never miss a celebration</h3>
                <p>
                  Zorvyn AI knows the festivals and national days that matter to your audience,
                  suggests timely ideas, and checks regional rules.
                </p>
              </div>

              {/* Feature 7 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual">
                  <span style={{ fontWeight: 700, color: "var(--or)" }}>Calendar & Smart Queue</span>
                  <span style={{ color: "var(--mut)" }}>Best time per platform · Posted on time</span>
                </div>
                <h3>Schedule and publish</h3>
                <p>
                  Line up posts on your connected accounts and let them go out on time
                  automatically.
                </p>
              </div>

              {/* Feature 8 */}
              <div className="brand-feature-card">
                <div className="brand-card-visual" style={{ background: "#1e120b", color: "#ffd29a" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Rival A · Rival B · Rival C</span>
                    <span style={{ color: "#5be0a4", fontWeight: 700 }}>You (+38%)</span>
                  </div>
                  <span style={{ fontSize: "11px", color: "#c9a48c" }}>Opportunity gap detected</span>
                </div>
                <h3>Competitor intelligence (Enterprise)</h3>
                <p>
                  The Analysis Dashboard scans competitor accounts, spots the topics they leave
                  open, and turns them into on-brand counter-content for you.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: How It Works (3 Steps) */}
        <section id="how" className="band">
          <div className="wrap">
            <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto" }}>
              <div className="eyebrow">How it works</div>
              <h2 className="t">From website to published post in three steps</h2>
            </div>

            <div className="steps-three-grid">
              <div className="three-step-card">
                <div className="three-step-num">1</div>
                <h3>Add your website</h3>
                <p>
                  Zorvyn AI reads it and builds your brand profile: voice, colors, products,
                  and logo automatically.
                </p>
              </div>

              <div className="three-step-card">
                <div className="three-step-num">2</div>
                <h3>Describe your post</h3>
                <p>
                  Write one line, or type a slash command. Get captions, hashtags, and images
                  tailored for each platform.
                </p>
              </div>

              <div className="three-step-card">
                <div className="three-step-num">3</div>
                <h3>Review and publish</h3>
                <p>
                  Refine in chat, send it for team approval, then publish or schedule it straight
                  to your accounts.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: FAQ */}
        <section id="faq">
          <div className="wrap">
            <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto" }}>
              <div className="eyebrow">FAQ</div>
              <h2 className="t">Questions about Zorvyn AI</h2>
              <p style={{ color: "var(--mut)", fontSize: "16px", marginTop: "12px" }}>
                Can&apos;t find what you&apos;re looking for? Reach the team at{" "}
                <a href="mailto:hello@metrova.com" style={{ color: "var(--or)", fontWeight: 700 }}>
                  metrova.ai
                </a>
                .
              </p>
            </div>

            <div className="faq-accordion">
              {faqs.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={faq.q} className="faq-item">
                    <button
                      type="button"
                      className="faq-trigger"
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                    >
                      <span>{faq.q}</span>
                      <span style={{ transform: isOpen ? "rotate(45deg)" : "none" }}>+</span>
                    </button>
                    {isOpen && <div className="faq-content">{faq.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 8: Final CTA */}
        <section id="start" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="cta-box">
              <h2>Your next post is one sentence away</h2>
              <p>
                Connect your accounts, set your brand voice, and Zorvyn AI takes it
                from there.
              </p>
              <div className="cta">
                {mounted && isAuthenticated ? (
                  <Link className="btn d" href="/dashboard">
                    Launch Studio Dashboard
                  </Link>
                ) : (
                  <>
                    <Link className="btn d" href="/signup">
                      Start free trial
                    </Link>
                    <Link className="btn l" href="/login">
                      Sign In to Account
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Interactive Enterprise Footer */}
      <footer className="interactive-footer">
        <div className="wrap">
          {/* Top Newsletter & Early Access Row */}
          <div className="footer-newsletter-box">
            <div className="footer-newsletter-info">
              <h3>Stay ahead in autonomous AI social media</h3>
              <p>
                Get weekly prompt engineering guides, viral hook templates, and autonomous agent playbooks curated by Zorvyn.
              </p>
            </div>
            {subscribed ? (
              <div
                style={{
                  background: "rgba(16, 185, 129, 0.15)",
                  border: "1px solid #10b981",
                  borderRadius: 9999,
                  padding: "10px 20px",
                  color: "#34d399",
                  fontWeight: 700,
                  fontSize: "0.9rem",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span>✓</span>
                <span>You&apos;re subscribed! Check your inbox for the v2.4 prompt toolkit.</span>
              </div>
            ) : (
              <form
                className="footer-newsletter-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (subscriberEmail.trim() && subscriberEmail.includes("@")) {
                    setSubscribed(true);
                  }
                }}
              >
                <input
                  type="email"
                  className="footer-newsletter-input"
                  placeholder="Enter your work email"
                  required
                  value={subscriberEmail}
                  onChange={(e) => setSubscriberEmail(e.target.value)}
                />
                <button type="submit" className="footer-newsletter-btn" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <span>Get Updates</span>
                  <Zap size={14} />
                </button>
              </form>
            )}
          </div>

          {/* 5 Column Directory Grid */}
          <div className="footer-grid">
            {/* Brand Col */}
            <div>
              <Link className="logo" href="#top" style={{ color: "#fff", display: "inline-flex", alignItems: "center", gap: 10 }}>
                <span className="mark" style={{ background: "transparent", border: "none", width: "auto", height: "auto", display: "inline-flex", alignItems: "center" }}>
                  <ZorvynMarkSVG size={32} />
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 6, lineHeight: 1 }}>
                  <span
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontWeight: 700,
                      fontSize: "22px",
                      color: "#FFFFFF",
                      letterSpacing: "-0.5px",
                    }}
                  >
                    Zorvyn
                  </span>
                  <span
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontWeight: 700,
                      fontSize: "12px",
                      color: "#14141A",
                      background: "#F97316",
                      padding: "2px 7px",
                      borderRadius: "6px",
                    }}
                  >
                    AI
                  </span>
                </div>
              </Link>
              <p className="footer-brand-bio">
                Autonomous social media agent built for high-growth DTC brands, creative agencies, and global enterprises. Create once, native everywhere.
              </p>
              <div className="footer-social-row">
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon-btn"
                  title="Follow Zorvyn AI on LinkedIn"
                >
                  <LinkedInIcon size={16} />
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon-btn"
                  title="Follow on Instagram"
                >
                  <InstagramIcon size={16} />
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon-btn"
                  title="Follow on Facebook"
                >
                  <FacebookIcon size={16} />
                </a>
                <a
                  href="https://telegram.org"
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon-btn"
                  title="Join Official Telegram Broadcast"
                >
                  <TelegramIcon size={16} />
                </a>
              </div>
            </div>

            {/* Col 1: Product */}
            <div className="footer-col">
              <h4>Product</h4>
              <ul>
                <li><a href="#channels">Omni-Channel Engine</a></li>
                <li><a href="#studio">Image Studio Commands</a></li>
                <li><a href="#autopilot">Autopilot Scheduler</a></li>
                <li><a href="#languages">52 Native Languages</a></li>
                <li><a href="#brands">Brand DNA Extraction</a></li>
                <li><Link href="/admin">Enterprise Admin Console</Link></li>
              </ul>
            </div>

            {/* Col 2: Solutions */}
            <div className="footer-col">
              <h4>Solutions</h4>
              <ul>
                <li><a href="#channels">DTC & E-Commerce Brands</a></li>
                <li><a href="#channels">Agencies & Creative Studios</a></li>
                <li><a href="#channels">Creator Brand Studios</a></li>
                <li><a href="#channels">B2B Thought Leadership</a></li>
                <li><a href="#brands">Regional Festivals Radar</a></li>
                <li><a href="#brands">Competitor Counter-Content</a></li>
              </ul>
            </div>

            {/* Col 3: Resources */}
            <div className="footer-col">
              <h4>Resources</h4>
              <ul>
                <li><a href="/docs" target="_blank" rel="noreferrer">Interactive FastAPI Docs</a></li>
                <li><a href="#faq">Platform FAQ</a></li>
                <li><a href="#studio">Slash Commands Guide</a></li>
                <li><a href="#brands">Brand Safety Guardrails</a></li>
                <li><a href="#autopilot">Fortnight Calendar Planner</a></li>
                <li><Link href="/login">Studio Account Sign In</Link></li>
              </ul>
            </div>

            {/* Col 4: Company */}
            <div className="footer-col">
              <h4>Company</h4>
              <ul>
                <li><a href="#top">About Zorvyn AI</a></li>
                <li><a href="#channels">Careers (Bangalore AI Lab)</a></li>
                <li><a href="#top">Security & SOC-2 Compliance</a></li>
                <li><a href="#top">Privacy Policy</a></li>
                <li><a href="#top">Terms of Service</a></li>
                <li><a href="mailto:hello@metrova.com">Contact Concierge</a></li>
              </ul>
            </div>
          </div>

          {/* Bottom Row */}
          <div className="footer-bottom-bar">
            <div>
              <span>© 2026 ZORVYN AI. Social Media Agent Enterprise Release. All rights reserved.</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span className="footer-status-pill">
                <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 6px #10b981", marginRight: 6, verticalAlign: "middle" }} /> All Systems Operational · Uptime 99.98%
              </span>
              <button
                type="button"
                className="footer-back-to-top"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                ↑ Back to top
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
