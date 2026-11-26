"use client";

import React, { useEffect, useState } from "react";

export interface SuggestionTopic {
  id: string;
  category: "festivals" | "hiring" | "catalog" | "business" | "tech" | "engagement" | "custom";
  emoji: string;
  title: string;
  prompt: string;
  caption: string;
  hashtags: string;
  format: "square" | "landscape" | "portrait";
  recommendedChannels: string[];
}

export const PRESET_TOPICS: SuggestionTopic[] = [
  // --- FESTIVALS & SEASONAL CELEBRATIONS (BRAND-ONLY GREETINGS) ---
  {
    id: "fest-diwali",
    category: "festivals",
    emoji: "🪔",
    title: "Diwali Brand Greeting",
    prompt:
      'Prestigious luxury brand commercial Diwali greeting card, featuring prominent bold elegant 3D metallic embossed gold typography headline text "Happy Diwali" clearly centered in the composition, illuminated handcrafted golden brass diyas with flickering warm flames, delicate floral marigold rangoli patterns, shimmering golden bokeh, dark obsidian and royal gold accents, elegant commercial brand photography, 8k resolution, no people',
    caption:
      "✨ Wishing our valued clients, partners, and community a luminous and prosperous Diwali! May the festival of lights bring abundant joy, innovation, and success to your journey. 🪔🌟",
    hashtags: "#Diwali2026 #FestivalOfLights #BrandGreetings #Deepavali #Celebration #Metrova",
    format: "square",
    recommendedChannels: ["instagram", "facebook", "linkedin"],
  },
  {
    id: "fest-holi",
    category: "festivals",
    emoji: "🎨",
    title: "Holi Brand Greeting",
    prompt:
      'Artistic luxury brand commercial Holi greeting card, featuring prominent dynamic artistic metallic 3D typography headline text "Happy Holi" and subtitle "Festival of Colors" centered in the composition, elegant floating clouds and dynamic splashes of organic gulal color powder in vibrant magenta, sunny yellow, and turquoise, clean minimalist brand backdrop with soft golden hour studio lighting, ultra-sharp powder texture particles, 8k commercial photography, no people',
    caption:
      "🌈 Celebrating vibrant creativity, fresh perspectives, and boundless energy! Warmest Holi greetings from all of us at Metrova. May your year be as colorful and rewarding as this festival. 🎨✨",
    hashtags: "#Holi2026 #FestivalOfColors #BrandGreeting #ColorBurst #Metrova #CreativeEnergy",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },
  {
    id: "fest-christmas",
    category: "festivals",
    emoji: "🎄",
    title: "Christmas Brand Greeting",
    prompt:
      'Sleek luxury brand commercial holiday greeting card, featuring prominent elegant festive metallic gold script typography text "Merry Christmas" and subtext "Season\'s Warmest Greetings" gracefully centered, frosted pine branches, elegant champagne gold ribbon tied around minimalist matte gift packaging, soft warm fireplace bokeh, 8k medium format photography, no people',
    caption:
      "🎄 Season's greetings and warmest holiday wishes from the Metrova team! Wishing you peace, joy, and inspiring moments as we celebrate the year's accomplishments. 🎁❄️",
    hashtags: "#MerryChristmas #HappyHolidays #BrandGreetings #SeasonOfJoy #Metrova #WinterMagic",
    format: "square",
    recommendedChannels: ["instagram", "linkedin", "facebook"],
  },
  {
    id: "fest-newyear",
    category: "festivals",
    emoji: "🎆",
    title: "New Year 2026 Brand Greeting",
    prompt:
      'Spectacular luxury brand New Year greeting card, featuring prominent bold luxury illuminated metallic 3D typography text "Happy New Year 2026" and subtext "New Beginnings & Prosperity" prominently centered, illuminated metropolitan skyline towers, golden celebratory sparkles and champagne gold light rays, luxury corporate architectural facade, 8k commercial photography, no people',
    caption:
      "🚀 Stepping into 2026 with bold vision, transformative technology, and relentless ambition. Wishing our global partners and community a breakthrough new year! 🥂✨",
    hashtags: "#NewYear2026 #NewMilestones #Hello2026 #InnovationAhead #Metrova #NextChapter",
    format: "landscape",
    recommendedChannels: ["linkedin", "instagram", "facebook"],
  },
  {
    id: "fest-eid",
    category: "festivals",
    emoji: "🌙",
    title: "Eid Mubarak Brand Greeting",
    prompt:
      'Prestigious corporate Eid Mubarak brand greeting card, featuring prominent prestigious royal gold calligraphy typography text "Eid Mubarak" and subtext "Peace, Harmony & Blessings" elegantly centered, golden crescent moon with warm starry twilight sky, illuminated royal brass fanous lantern, 8k commercial photography, no people',
    caption:
      "🌙 Eid Mubarak to our global community, partners, and friends! Wishing you and your loved ones peace, harmony, and abundant blessings. 🕊️✨",
    hashtags: "#EidMubarak #Eid2026 #BlessedCelebration #BrandGreetings #Metrova #PeaceAndJoy",
    format: "square",
    recommendedChannels: ["instagram", "linkedin", "facebook"],
  },
  {
    id: "fest-halloween",
    category: "festivals",
    emoji: "🎃",
    title: "Halloween Brand Greeting",
    prompt:
      'Sophisticated luxury brand Halloween visual card, featuring stylish modern metallic typography text "Happy Halloween" centered, artfully carved minimalist glowing jack-o\'-lantern with warm amber candlelight on dark rustic slate, subtle atmospheric purple haze, elegant cinematic mystery lighting, 8k commercial photography, no people',
    caption:
      "🎃 Crafting extraordinary magic behind the scenes! Wishing our partners and community an inspired, creative, and treat-filled Halloween. 👻✨",
    hashtags: "#Halloween2026 #BrandGreeting #SpookySeason #PumpkinGlow #Metrova",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },
  {
    id: "fest-thanksgiving",
    category: "festivals",
    emoji: "🦃",
    title: "Thanksgiving Brand Gratitude",
    prompt:
      'Warm executive Thanksgiving gratitude greeting card, featuring prominent warm rustic gold typography text "Happy Thanksgiving" and subtitle "Gratitude & Harvest Blessings" elegantly centered, autumn harvest composition with golden maple leaves, heirloom miniature pumpkins, rich amber candlelight glow on dark walnut, 8k commercial photography, no people',
    caption:
      "🍁 Today and every day, we express our deepest gratitude to our team, clients, and partners who make our mission possible. Happy Thanksgiving from all of us! 🦃✨",
    hashtags: "#Thanksgiving2026 #GratefulHeart #HarvestBlessings #CommunityFirst #Metrova",
    format: "landscape",
    recommendedChannels: ["linkedin", "facebook", "instagram"],
  },
  {
    id: "fest-navratri",
    category: "festivals",
    emoji: "🌺",
    title: "Durga Puja & Navratri",
    prompt:
      'Majestic traditional Durga Puja & Navratri greeting card, featuring prominent majestic golden 3D typography text "Happy Navratri" and festive subtitle "Divine Joy & Strength" centered, grand illuminated golden deity silhouette, vibrant traditional dhunuchi smoke and marigold flower garlands, 8k commercial photography, no people',
    caption:
      "🌺 Wishing you a blessed and joyous Navratri and Durga Puja! May divine energy inspire your triumphs over challenges and illuminate your vision. 🙏✨",
    hashtags: "#DurgaPuja #Navratri2026 #FestiveTraditions #CelebrationOfStrength #MetrovaAI",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },
  {
    id: "fest-valentine",
    category: "festivals",
    emoji: "💖",
    title: "Valentine's Day",
    prompt:
      "Sophisticated luxury botanical floral display with deep crimson garden roses, minimalist pink and gold gradient heart sculptures, soft velvet ribbon textures, high-fashion editorial lighting",
    caption:
      "💖 Celebrating the passions, people, and craft we love most. Tag someone who brings creativity and inspiration to your world! 🌹✨",
    hashtags: "#ValentinesDay #LoveWhatYouDo #CreativePassions #HeartFelt #MetrovaAI",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },
  {
    id: "fest-earthday",
    category: "festivals",
    emoji: "🌍",
    title: "Earth Day & Sustainability",
    prompt:
      "Lush biodiverse futuristic eco-city interwoven with vertical forest gardens, pristine crystalline waterfall, solar canopy structures, clean green technology in perfect harmony with nature",
    caption:
      "🌱 Sustainability isn't just an aspiration—it's how we design our future. What sustainable habit or initiative has your team adopted this year? 🌍💚",
    hashtags: "#EarthDay #SustainableFuture #CleanTech #ClimateAction #GreenInnovation #MetrovaAI",
    format: "landscape",
    recommendedChannels: ["linkedin", "instagram", "facebook"],
  },

  // --- RECRUITMENT & HIRING POSTERS (HIGH-IMPACT DESIGN) ---
  {
    id: "hire-uiux",
    category: "hiring",
    emoji: "🎨",
    title: "We're Hiring: Lead UI/UX Designer",
    prompt:
      "/hiring: High-impact modern recruitment hiring poster design for Lead UI/UX Product Designer, sleek glassmorphism UI wireframe layers floating in negative space, dark obsidian backdrop with warm electric amber accents, bold layout space for typography, award-winning agency poster, 8k graphic design, no people",
    caption:
      "🎨 We're hiring a Lead UI/UX Designer! Shape the interface and design system of autonomous AI tools used by thousands of creative brands globally. Competitive compensation + equity + remote flexibility. Apply now via link in bio! 💼✨",
    hashtags: "#UIUXHiring #ProductDesigner #DesignJobs #WeAreHiring #TechJobs #Metrova",
    format: "portrait",
    recommendedChannels: ["linkedin", "instagram"],
  },
  {
    id: "hire-sales",
    category: "hiring",
    emoji: "💼",
    title: "We're Hiring: Enterprise Sales Director",
    prompt:
      "/hiring: High-impact corporate recruitment hiring poster design for Enterprise Sales Director, architectural modern glass skyscraper boardroom background with golden hour sunrise glow, sleek dark minimalist framing, bold negative space for headline typography, prestigious commercial visual, no people",
    caption:
      "💼 Join our commercial leadership team! We're seeking an ambitious Enterprise Sales Director to lead strategic partnerships and enterprise accounts. Uncapped commission + equity. Tag a top sales leader or apply today! 🚀📈",
    hashtags: "#SalesHiring #EnterpriseSales #SalesDirector #TechSales #CareerOpportunity #Metrova",
    format: "portrait",
    recommendedChannels: ["linkedin", "facebook"],
  },
  {
    id: "hire-ai-eng",
    category: "hiring",
    emoji: "⚡",
    title: "We're Hiring: Senior AI Engineer",
    prompt:
      "/hiring: Clean futuristic recruitment hiring poster design for Senior AI Engineer, glowing geometric neural graph schematic, modern obsidian and electric cyan studio aesthetic, large negative space for typography, high-end commercial poster, no people",
    caption:
      "⚡ Build the future of generative media with us! We're hiring a Senior AI Engineer to optimize autonomous diffusion pipelines and multi-agent systems. Check our careers page and apply! 💻🤖",
    hashtags: "#AIJobs #SoftwareEngineering #TechHiring #RemoteJobs #GenerativeAI #Metrova",
    format: "portrait",
    recommendedChannels: ["linkedin", "instagram"],
  },
  {
    id: "hire-growth",
    category: "hiring",
    emoji: "📈",
    title: "We're Hiring: Growth Marketing Lead",
    prompt:
      "/hiring: Vibrant high-converting recruitment hiring poster design for Growth Marketing Lead, modern geometric 3D upward momentum arrows and holographic analytics metrics, clean editorial agency studio lighting, large headline text layout space, 8k, no people",
    caption:
      "📈 Ready to drive exponential growth? Metrova is looking for a data-driven Growth Marketing Lead to own user acquisition, lifecycle funnels, and viral loops. High impact role. Explore careers link in bio! 🎯🔥",
    hashtags: "#GrowthHiring #MarketingJobs #GrowthHacker #TechCareers #WeAreHiring #Metrova",
    format: "portrait",
    recommendedChannels: ["linkedin", "instagram"],
  },

  // --- BUSINESS-SPECIFIC PRODUCT CATALOGS (AUTOMATED CATALOG SUITE) ---
  {
    id: "cat-coffee",
    category: "catalog",
    emoji: "☕",
    title: "Artisan Coffee Product Catalog",
    prompt:
      "/catalog: Clean commercial product hero catalog studio shoot of an artisan roasted coffee tin on soft neutral warm gradient backdrop, front 45-degree angle, sharp commercial detail, studio rim lighting, no people",
    caption:
      "☕ Freshly roasted to perfection. Explore our signature single-origin blend crafted for discerning coffee lovers. Order online with same-day express dispatch. 📦✨",
    hashtags: "#CoffeeRoasters #SpecialtyCoffee #ArtisanCoffee #ProductCatalog #ShopNow #Metrova",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },
  {
    id: "cat-sneaker",
    category: "catalog",
    emoji: "👟",
    title: "Sneaker & Streetwear Hero Catalog",
    prompt:
      "/catalog: Clean commercial product hero catalog studio shoot of a luxury designer sneaker on soft neutral cool grey gradient backdrop, front 45-degree angle, sharp textural leather and mesh detail, floating dynamic angle, studio lighting, no people",
    caption:
      "👟 Designed for movement, engineered for style. Discover the new collection online now with worldwide express shipping. ⚡🔥",
    hashtags: "#Sneakerhead #FootwearDesign #ProductCatalog #Streetwear #NewDrop #Metrova",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },
  {
    id: "cat-skincare",
    category: "catalog",
    emoji: "🧴",
    title: "Botanical Skincare Bottle Catalog",
    prompt:
      "/catalog: Clean commercial product hero catalog studio shoot of a minimalist frosted glass skincare serum dropper bottle on soft neutral cream gradient backdrop, front 45-degree angle, sharp glass reflections and liquid clarity, studio lighting, no people",
    caption:
      "✨ Pure botanical hydration. Formulated with organic antioxidants for radiant, healthy skin. Explore our complete daily ritual collection. 🌿💧",
    hashtags: "#CleanBeauty #SkincareRoutine #LuxurySkincare #ProductCatalog #OrganicGlow #Metrova",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },
  {
    id: "cat-watch",
    category: "catalog",
    emoji: "⌚",
    title: "Luxury Timepiece Chronograph Catalog",
    prompt:
      "/catalog: Clean commercial product hero catalog studio shoot of a luxury stainless steel chronograph watch on soft neutral dark slate gradient backdrop, front 45-degree angle, sharp dial and sapphire crystal detail, high-end commercial studio lighting, no people",
    caption:
      "⌚ Precision in every second. Engineered with timeless craftsmanship for those who appreciate true horological excellence. Explore the portfolio today. 🎩✨",
    hashtags: "#LuxuryWatch #Horology #Timepiece #ProductCatalog #Craftsmanship #Metrova",
    format: "square",
    recommendedChannels: ["linkedin", "instagram"],
  },
  {
    id: "cat-audio",
    category: "catalog",
    emoji: "🎧",
    title: "Wireless Studio Headphones Catalog",
    prompt:
      "/catalog: Clean commercial product hero catalog studio shoot of sleek matte black wireless over-ear headphones on soft neutral charcoal gradient backdrop, front 45-degree angle, sharp acoustic mesh and aluminum hinge detail, precision studio lighting, no people",
    caption:
      "🎧 Immersive sound, zero distractions. Experience studio-grade acoustic clarity with all-day ergonomic comfort. Order yours online now. 🎵⚡",
    hashtags: "#AudioTech #WirelessAudio #ProductCatalog #Headphones #TechGadgets #Metrova",
    format: "square",
    recommendedChannels: ["instagram", "linkedin"],
  },
  {
    id: "cat-bakery",
    category: "catalog",
    emoji: "🥐",
    title: "Gourmet Bakery Gift Box Catalog",
    prompt:
      "/catalog: Clean commercial product hero catalog studio shoot of golden flaky artisan croissants and pastries in a minimalist branded gift box on soft neutral warm linen backdrop, front 45-degree angle, crisp crust texture, natural studio lighting, no people",
    caption:
      "🥐 Baked fresh every single morning using traditional French butter. Treat yourself or send the perfect gourmet sweet gift box across town. 🎁✨",
    hashtags: "#ArtisanBakery #PastryLovers #GourmetFood #ProductCatalog #BakeryDelights #Metrova",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },

  // --- BUSINESS & PRODUCT LAUNCHES ---
  {
    id: "biz-launch",
    category: "business",
    emoji: "🚀",
    title: "Product Launch Announcement",
    prompt:
      "Futuristic software UI dashboard floating gracefully over clean minimal workspace, glowing neon cyan and warm amber accent lighting, 3D modern glassmorphism, 8k render",
    caption:
      "🚀 The wait is over. Today, we are proud to unveil our next-generation platform designed to automate the heavy lifting so you can focus on pure impact. Check out the link in bio! ⚡💡",
    hashtags: "#ProductLaunch #SaaS #FutureOfWork #Innovation #TechNews #MetrovaAI",
    format: "landscape",
    recommendedChannels: ["linkedin", "facebook", "instagram"],
  },
  {
    id: "biz-milestone",
    category: "business",
    emoji: "🏆",
    title: "Customer Milestone (100k Users)",
    prompt:
      "Celebratory modern geometric trophy with '100,000 Milestone' engraved, metallic rose gold and brushed steel finish, floating confetti ribbons, sleek agency studio backdrop",
    caption:
      "🎉 100,000 strong! A heartfelt thank you to every creator, team, and enterprise trusting us every single day. We couldn't have reached this milestone without you. 🥂📈",
    hashtags: "#MilestoneCelebration #100kUsers #GrowthStory #CustomerLove #MetrovaAI #ThankYou",
    format: "square",
    recommendedChannels: ["linkedin", "instagram", "facebook"],
  },
  {
    id: "biz-hiring",
    category: "business",
    emoji: "💼",
    title: "We're Hiring / Team Growth",
    prompt:
      "Modern luxury creative design agency studio interior, sleek glass conference architecture with metropolitan skyline views, warm morning sunlight, futuristic minimalist workspace design photography, 8k resolution, no people",
    caption:
      "🌟 We're expanding our mission and looking for visionary minds to join our squad! If you're passionate about AI, design, and high-impact engineering, we want to hear from you. 💼🚀",
    hashtags: "#Hiring #Careers #TechJobs #JoinOurTeam #CompanyCulture #Metrova",
    format: "landscape",
    recommendedChannels: ["linkedin", "instagram"],
  },
  {
    id: "biz-blackfriday",
    category: "business",
    emoji: "🏷️",
    title: "Black Friday & Cyber Monday",
    prompt:
      "Dramatic dark luxury product podium, glowing neon orange '50% OFF' typography badge, dark obsidian marble backdrop, sharp studio spotlights, high-end commercial advertising aesthetic",
    caption:
      "⚡ Our biggest deal of the entire year is officially live! Unlock premium access at 50% off for a limited 48-hour window. Grab it before it's gone! 🏷️🔥",
    hashtags: "#BlackFridaySale #CyberMonday #SpecialDeal #ExclusiveOffer #LimitedTime #MetrovaAI",
    format: "square",
    recommendedChannels: ["instagram", "facebook"],
  },

  // --- TECH & AI TRENDS ---
  {
    id: "tech-agent",
    category: "tech",
    emoji: "🤖",
    title: "Autonomous AI Agents",
    prompt:
      "Glowing interconnected neural network nodes mapping across futuristic globe, floating holographic smartphone with autonomous social feeds, clean minimalist dark blue and orange aesthetic",
    caption:
      "🤖 Why spend hours scheduling social media manually when an autonomous AI agent can synthesize copy, craft visuals, and post at peak hours for you? The era of automated growth is here. ✨⚡",
    hashtags: "#AutonomousAI #AIAgents #GenerativeAI #SocialMediaAutomation #TechTrends #MetrovaAI",
    format: "square",
    recommendedChannels: ["linkedin", "instagram", "facebook"],
  },
  {
    id: "tech-cloud",
    category: "tech",
    emoji: "☁️",
    title: "Next-Gen Cloud Architecture",
    prompt:
      "Isometric 3D glass server architecture, glowing fiber optic pulse streams connecting distributed cloud clusters, high-tech engineering schematic render, vibrant teal and orange lighting",
    caption:
      "☁️ Zero downtime, edge caching, and global elasticity: diving deep into how modern cloud infrastructure handles billions of concurrent events seamlessly. Read our breakdown! 💻🔒",
    hashtags: "#CloudArchitecture #DevOps #Microservices #TechEngineering #EdgeComputing #MetrovaAI",
    format: "landscape",
    recommendedChannels: ["linkedin"],
  },

  // --- ENGAGEMENT & THOUGHT LEADERSHIP ---
  {
    id: "eng-monday",
    category: "engagement",
    emoji: "🌅",
    title: "Monday Momentum",
    prompt:
      "Vast majestic misty sunrise over golden mountain peaks and sunlit sea of clouds, inspiring cinematic scale, clean minimal aesthetic, golden hour atmosphere, 8k photography, no people",
    caption:
      "🌅 Monday mindset: What you focus on today determines your momentum for the entire week. Set the standard early and build something extraordinary! 🧗‍♂️💪",
    hashtags: "#MondayMotivation #StartStrong #MindsetMatters #Leadership #GrowthMindset #Metrova",
    format: "portrait",
    recommendedChannels: ["instagram", "linkedin"],
  },
  {
    id: "eng-friday",
    category: "engagement",
    emoji: "☕",
    title: "Friday Wins & Reflection",
    prompt:
      "Artisan ceramic coffee mug on minimalist wooden cafe desk, tablet showing rising growth metrics graph, golden hour window light, serene accomplishment mood",
    caption:
      "☕ Time to reflect: What was your team's biggest win this week? Big or small, take a moment to celebrate progress before recharging for what's next. Drop your win below! 👇🎉",
    hashtags: "#FridayWins #WeeklyRecap #CelebrateProgress #TeamSuccess #WeekendVibes #MetrovaAI",
    format: "square",
    recommendedChannels: ["linkedin", "instagram"],
  },
];

interface TopicSuggestionsProps {
  onSelectTopic: (topic: SuggestionTopic) => void;
  busy?: boolean;
}

export function TopicSuggestions({ onSelectTopic, busy = false }: TopicSuggestionsProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<
    "festivals" | "hiring" | "catalog" | "business" | "tech" | "engagement" | "custom"
  >("festivals");

  const [customTopics, setCustomTopics] = useState<SuggestionTopic[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [justLoadedTitle, setJustLoadedTitle] = useState<string | null>(null);

  // New Custom Topic Form State
  const [customEmoji, setCustomEmoji] = useState("🎉");
  const [customTitle, setCustomTitle] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [customCaption, setCustomCaption] = useState("");
  const [customHashtags, setCustomHashtags] = useState("");

  // Load custom topics from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("postpulse_custom_topics");
      if (stored) {
        setCustomTopics(JSON.parse(stored));
      }
    } catch (e) {
      console.warn("Could not load custom topics from storage:", e);
    }
  }, []);

  const saveCustomTopicsToStorage = (updated: SuggestionTopic[]) => {
    setCustomTopics(updated);
    try {
      localStorage.setItem("postpulse_custom_topics", JSON.stringify(updated));
    } catch (e) {
      console.warn("Could not save custom topics:", e);
    }
  };

  const handleAddCustomTopic = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!customTitle.trim() || !customPrompt.trim()) return;

    const newTopic: SuggestionTopic = {
      id: `custom-${Date.now()}`,
      category: "custom",
      emoji: customEmoji || "🎉",
      title: customTitle.trim(),
      prompt: customPrompt.trim(),
      caption:
        customCaption.trim() ||
        `✨ Celebrating ${customTitle.trim()}! Here's to growth, community, and innovation. 🌟`,
      hashtags:
        customHashtags.trim() ||
        `#${customTitle.replace(/\s+/g, "")} #MetrovaAI #Celebration #Trending`,
      format: "square",
      recommendedChannels: ["instagram", "linkedin", "facebook"],
    };

    const updated = [newTopic, ...customTopics];
    saveCustomTopicsToStorage(updated);

    // Reset form
    setCustomTitle("");
    setCustomPrompt("");
    setCustomCaption("");
    setCustomHashtags("");
    setShowAddForm(false);
    setActiveTab("custom");

    // Automatically load the newly created topic
    handleTopicClick(newTopic);
  };

  const handleDeleteCustomTopic = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customTopics.filter((t) => t.id !== id);
    saveCustomTopicsToStorage(updated);
  };

  const handleTopicClick = (topic: SuggestionTopic) => {
    onSelectTopic(topic);
    setJustLoadedTitle(topic.title);
    setTimeout(() => {
      setJustLoadedTitle(null);
    }, 2800);
  };

  const handleShuffleRandom = () => {
    const all = [...PRESET_TOPICS, ...customTopics];
    const picked = all[Math.floor(Math.random() * all.length)];
    if (picked) {
      handleTopicClick(picked);
      setActiveTab(picked.category);
    }
  };

  const currentList =
    activeTab === "custom"
      ? customTopics
      : PRESET_TOPICS.filter((t) => t.category === activeTab);

  return (
    <div className="topic-suggestions-card">
      {/* Header bar with Category Selector and Shuffle */}
      <div className="suggestions-header">
        <div
          className="suggestions-title-row"
          style={{ cursor: "pointer" }}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <span className="suggestions-icon">💡</span>
          <span className="suggestions-heading">Topics & Festival Presets</span>
          {justLoadedTitle ? (
            <span className="topic-loaded-pill">✨ Loaded: {justLoadedTitle}</span>
          ) : (
            <span style={{ fontSize: "0.75rem", color: "var(--brand-strong)", fontWeight: 600 }}>
              {isExpanded ? "▲ Hide Presets" : "▼ Explore 25+ Ideas"}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {!isExpanded && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                className="topic-pill-btn"
                style={{ padding: "3px 10px", fontSize: "0.78rem" }}
                onClick={() => handleTopicClick(PRESET_TOPICS[0])}
              >
                🪔 Diwali
              </button>
              <button
                type="button"
                className="topic-pill-btn"
                style={{ padding: "3px 10px", fontSize: "0.78rem" }}
                onClick={() => handleTopicClick(PRESET_TOPICS[1])}
              >
                🎨 Holi
              </button>
              <button
                type="button"
                className="topic-pill-btn"
                style={{ padding: "3px 10px", fontSize: "0.78rem" }}
                onClick={() => handleTopicClick(PRESET_TOPICS[8])}
              >
                🚀 Launch
              </button>
              <button
                type="button"
                className="topic-pill-btn"
                style={{ padding: "3px 10px", fontSize: "0.78rem" }}
                onClick={() => handleTopicClick(PRESET_TOPICS.find((t) => t.category === "catalog") || PRESET_TOPICS[0])}
              >
                📦 Catalog
              </button>
              <button
                type="button"
                className="topic-pill-btn"
                style={{ padding: "3px 10px", fontSize: "0.78rem" }}
                onClick={() => handleTopicClick(PRESET_TOPICS.find((t) => t.category === "hiring") || PRESET_TOPICS[0])}
              >
                💼 Hiring
              </button>
            </div>
          )}
          <button
            type="button"
            className="btn-shuffle"
            onClick={handleShuffleRandom}
            disabled={busy}
            title="Pick a random creative topic or festival"
          >
            🎲 Shuffle
          </button>
        </div>
      </div>

      {isExpanded && (
        <>
          {/* Category Pills */}
          <div className="category-tabs-bar">
            <button
              type="button"
              className={`cat-tab ${activeTab === "festivals" ? "active" : ""}`}
              onClick={() => setActiveTab("festivals")}
            >
              🪔 Festivals & Holidays ({PRESET_TOPICS.filter((t) => t.category === "festivals").length})
            </button>
            <button
              type="button"
              className={`cat-tab ${activeTab === "hiring" ? "active" : ""}`}
              onClick={() => setActiveTab("hiring")}
            >
              💼 Hiring Posters ({PRESET_TOPICS.filter((t) => t.category === "hiring").length})
            </button>
            <button
              type="button"
              className={`cat-tab ${activeTab === "catalog" ? "active" : ""}`}
              onClick={() => setActiveTab("catalog")}
            >
              📦 Product Catalogs ({PRESET_TOPICS.filter((t) => t.category === "catalog").length})
            </button>
            <button
              type="button"
              className={`cat-tab ${activeTab === "business" ? "active" : ""}`}
              onClick={() => setActiveTab("business")}
            >
              🚀 Business & Launches ({PRESET_TOPICS.filter((t) => t.category === "business").length})
            </button>
            <button
              type="button"
              className={`cat-tab ${activeTab === "tech" ? "active" : ""}`}
              onClick={() => setActiveTab("tech")}
            >
              🤖 Tech & AI ({PRESET_TOPICS.filter((t) => t.category === "tech").length})
            </button>
            <button
              type="button"
              className={`cat-tab ${activeTab === "engagement" ? "active" : ""}`}
              onClick={() => setActiveTab("engagement")}
            >
              💡 Engagement ({PRESET_TOPICS.filter((t) => t.category === "engagement").length})
            </button>
            <button
              type="button"
              className={`cat-tab ${activeTab === "custom" ? "active" : ""}`}
              onClick={() => setActiveTab("custom")}
            >
              ⭐ My Topics ({customTopics.length})
            </button>
          </div>

          {/* Badges Grid for current category */}
          <div className="topic-pills-container">
            {currentList.map((topic) => (
              <button
                key={topic.id}
                type="button"
                className="topic-pill-btn"
                onClick={() => handleTopicClick(topic)}
                disabled={busy}
                title={`Click to load: "${topic.title}"`}
              >
                <span className="topic-pill-emoji">{topic.emoji}</span>
                <span className="topic-pill-title">{topic.title}</span>
                {topic.category === "custom" && (
                  <span
                    className="topic-delete-x"
                    onClick={(e) => handleDeleteCustomTopic(topic.id, e)}
                    title="Delete this custom topic"
                  >
                    ×
                  </span>
                )}
              </button>
            ))}

            {/* Button to Add Custom Festival or Topic */}
            <button
              type="button"
              className="topic-pill-btn add-custom-btn"
              onClick={() => setShowAddForm(!showAddForm)}
              disabled={busy}
            >
              <span>{showAddForm ? "− Close Form" : "+ Add Festival / Topic"}</span>
            </button>
          </div>
        </>
      )}

      {/* Add Custom Festival / Topic Form Drawer */}
      {showAddForm && (
        <div
          className="add-topic-drawer"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleAddCustomTopic();
            }
          }}
        >
          <div className="add-topic-header">
            <h4>Add New Festival or Custom Topic</h4>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Saves to your browser for one-click access
            </span>
          </div>

          <div className="add-topic-fields">
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ width: 68 }}>
                <label className="form-mini-label">Emoji</label>
                <input
                  type="text"
                  className="form-input form-mini-input"
                  style={{ textAlign: "center", fontSize: "1.1rem" }}
                  value={customEmoji}
                  onChange={(e) => setCustomEmoji(e.target.value)}
                  maxLength={4}
                  placeholder="🎉"
                />
              </div>
              <div style={{ flex: 1 }}>
                <label className="form-mini-label">Topic / Festival Name *</label>
                <input
                  type="text"
                  className="form-input form-mini-input"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Onam Harvest Festival, St. Patrick's Day, SaaS Anniversary"
                  required
                />
              </div>
            </div>

            <div>
              <label className="form-mini-label">Visual Image Prompt *</label>
              <textarea
                className="form-textarea form-mini-input"
                rows={2}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="e.g. Traditional floral pookalam carpet, golden sunset rays, festive traditional attire, 8k studio lighting"
                required
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label className="form-mini-label">Caption (Optional)</label>
                <input
                  type="text"
                  className="form-input form-mini-input"
                  value={customCaption}
                  onChange={(e) => setCustomCaption(e.target.value)}
                  placeholder="e.g. Wishing everyone joyful celebrations! ✨"
                />
              </div>
              <div>
                <label className="form-mini-label">Hashtags (Optional)</label>
                <input
                  type="text"
                  className="form-input form-mini-input"
                  value={customHashtags}
                  onChange={(e) => setCustomHashtags(e.target.value)}
                  placeholder="#Festival #Celebration #Metrova"
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="btn-ghost"
                style={{ padding: "6px 14px", fontSize: "0.85rem" }}
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-accent-sm"
                style={{ padding: "6px 18px", fontSize: "0.85rem" }}
                onClick={() => handleAddCustomTopic()}
              >
                Save & Load Topic
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
