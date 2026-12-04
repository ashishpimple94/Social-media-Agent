import type { TopicSubcategory } from "./promptCategories";

type Theme = [id: string, name: string, headline: string, visual: string, caption: string, hashtags: string];

const THEMES: Record<string, Theme[]> = {
  festivals: [
    ["lunar_new_year", "Lunar New Year", "WISHING YOU A JOYFUL NEW YEAR", "Red paper cutouts, gold linework and hanging lanterns, balanced editorial composition", "Wishing everyone celebrating a joyful Lunar New Year and a meaningful start to the season.", "#LunarNewYear #SeasonalGreetings"],
    ["pongal", "Pongal", "HAPPY PONGAL", "South Indian harvest scene with sugarcane, a clay Pongal pot, and geometric kolam details in warm daylight", "Warm wishes to everyone celebrating Pongal. May this harvest season bring gratitude and time together.", "#Pongal #HarvestFestival"],
    ["onam", "Onam", "HAPPY ONAM", "A colorful circular pookalam floral arrangement with a brass lamp and Kerala-inspired details", "Wishing a happy Onam to everyone celebrating with family, friends, and community.", "#Onam #FestivalGreetings"],
    ["ganesh_chaturthi", "Ganesh Chaturthi", "HAPPY GANESH CHATURTHI", "Respectful festive still life with marigolds, modak sweets and warmly lit decorative accents", "Warm wishes to everyone celebrating Ganesh Chaturthi.", "#GaneshChaturthi #FestivalGreetings"],
    ["navratri", "Navratri & Garba", "HAPPY NAVRATRI", "Festive editorial scene with colorful dandiya sticks, textile patterns, and warm lights", "Wishing everyone celebrating a joyful Navratri.", "#Navratri #Garba"],
    ["raksha_bandhan", "Raksha Bandhan", "HAPPY RAKSHA BANDHAN", "A handcrafted rakhi on textured paper with simple floral details and soft daylight", "Celebrating the bonds between siblings and wishing everyone a happy Raksha Bandhan.", "#RakshaBandhan #FestivalGreetings"],
    ["mid_autumn", "Mid-Autumn Festival", "HAPPY MID-AUTUMN FESTIVAL", "Mooncakes, paper lanterns and a full moon motif with dusk-colored accents", "Wishing everyone celebrating a peaceful Mid-Autumn Festival and time to reconnect.", "#MidAutumnFestival #SeasonalGreetings"],
    ["vesak", "Vesak", "PEACEFUL VESAK", "Quiet composition with lotus flowers, warm lantern light and generous breathing space", "Wishing a peaceful and reflective Vesak to everyone observing.", "#Vesak #SeasonalGreetings"],
    ["international_womens_day", "International Women’s Day", "INTERNATIONAL WOMEN’S DAY", "Contemporary editorial poster with interlocking geometric shapes and room for a short message", "Today we recognize the contributions of women across our workplaces and communities.", "#InternationalWomensDay #IWD"],
    ["community_celebration", "Community Appreciation", "THANK YOU FOR BEING PART OF OUR COMMUNITY", "Warm illustration with overlapping paper shapes, festive lights and a simple centered type treatment", "Thank you to everyone who takes the time to read, share, and be part of our community.", "#CommunityAppreciation #ThankYou"],
  ],
  business: [
    ["company_hiring", "We're Hiring", "JOIN OUR TEAM", "Clean recruitment announcement with a strong headline, open space for the role title, and brand accents; no invented vacancy details", "Explore our current openings to find a role that fits your skills and interests.", "#Hiring #Careers"],
    ["team_spotlight", "Team Spotlight", "MEET THE TEAM", "Editorial team spotlight cover with a modular layout, nameplate space, and brand accents", "Get to know the people and the work behind the brand.", "#TeamSpotlight #CompanyCulture"],
    ["customer_story", "Customer Story", "CUSTOMER STORY", "Editorial case-study cover with abstract quotation marks and room for an approved quote; no fabricated metrics or logos", "A customer story is a chance to share the challenge, the approach, and what the team learned.", "#CustomerStory #B2BMarketing"],
    ["product_launch", "Product Launch", "PRODUCT LAUNCH", "Modern product introduction graphic with a clean focal area and space for the approved product name", "Here’s a closer look at what we’re building and who it’s for.", "#ProductLaunch #ProductMarketing"],
    ["industry_insight", "Industry Insight", "ONE IDEA WORTH DISCUSSING", "LinkedIn editorial visual with a single oversized question and a minimal abstract accent", "What is one change in your industry that deserves a closer look?", "#IndustryInsights #ThoughtLeadership"],
    ["partner_spotlight", "Partner Spotlight", "PARTNER SPOTLIGHT", "Two balanced graphic elements suggesting collaboration, with space for approved brand marks", "Good partnerships start with a shared problem worth solving. What do you look for in a partner?", "#Partnerships #BusinessCollaboration"],
    ["webinar_invitation", "Webinar Invitation", "JOIN THE CONVERSATION", "Professional event invitation with space for the approved title, date, and RSVP details", "What question would you bring to a conversation about this topic?", "#Webinar #IndustryEvents"],
    ["behind_the_brand", "Behind the Brand", "BEHIND THE BRAND", "Photo-led editorial cover inspired by a working studio, with understated brand accents and a short headline", "Here’s a look at the decisions and people that shape the work we share.", "#BehindTheBrand #CompanyCulture"],
  ],
  tech: [
    ["ai_workflow_demo", "AI Workflow Demo", "SEE THE WORKFLOW", "Three-step visual with input, AI-assisted draft, and human review, with short labels and no performance numbers", "What changes when you add AI to one step of your workflow? Here’s a practical way to map the process.", "#AIWorkflow #AIMarketing"],
    ["ai_agent_explainer", "AI Agents Explained", "WHAT DOES AN AI AGENT DO?", "Minimal diagram showing a goal, tools, and review, with clean linework and clear text hierarchy", "Think about one repeatable task: what would an AI agent need to finish it reliably?", "#AIAgents #AIExplained"],
    ["prompt_before_after", "Prompt Before & After", "MAKE THE BRIEF CLEARER", "Split-screen visual that contrasts a short prompt with a structured brief, using concise on-image text", "Try adding three things to your next prompt: the audience, the output, and what should stay consistent.", "#PromptWriting #AIMarketing"],
    ["brand_rag", "Brand Knowledge & RAG", "GIVE AI THE RIGHT BRAND FACTS", "Two inputs labeled Brand Guide and Product FAQ feed into a draft preview; clean orange accents and crisp typography", "A brand guide gives your AI direction. Approved product facts give it something specific to work with.", "#RAG #BrandKnowledge #AIMarketing"],
    ["ai_brand_voice", "Brand Voice with AI", "MAKE THE DRAFT SOUND LIKE YOUR BRAND", "Editorial layout comparing two clearly labeled tone samples with a balanced monochrome palette", "Pick three words that describe your brand voice. Use them to review your next AI-assisted caption.", "#BrandVoice #AIMarketing"],
    ["ai_creative_testing", "AI Creative Testing", "TEST ONE THING AT A TIME", "Two side-by-side concept panels with one clearly highlighted variable and no invented results", "Before testing two creative ideas, decide which variable you’re changing and what outcome you’ll measure.", "#CreativeTesting #MarketingExperiment"],
    ["ai_content_repurposing", "AI Content Repurposing", "ONE IDEA, MULTIPLE FORMATS", "Single source idea branching into LinkedIn, Instagram and newsletter format cards with simple hierarchy", "Take one approved message and adapt its opening, length, and visual format for each channel.", "#ContentRepurposing #AIMarketing"],
    ["ai_search_content", "AI Search Content", "ANSWER THE REAL CUSTOMER QUESTION", "A customer question as the visual headline with a concise answer area and neutral editorial styling", "Start with a question your customers already ask. Give a direct answer and show where the facts come from.", "#ContentStrategy #AISearch"],
    ["human_review_ai", "Human Review for AI Content", "REVIEW BEFORE YOU PUBLISH", "Checklist layout covering facts, tone, visual, and approval with restrained accent colors", "A quick review can catch mismatched facts, off-brand language, and unclear calls to action before a post goes live.", "#ResponsibleAI #ContentReview"],
    ["ai_marketing_case_study", "AI Marketing Case Study", "WHAT DID THE EXPERIMENT TEACH US?", "Editorial case-study cover with three labeled sections: problem, approach, lesson; no numbers without supplied data", "When you share an AI marketing case study, explain the original problem and what you learned from the experiment.", "#AIMarketing #CaseStudy"],
  ],
};

export function marketingTopicsFor(category: string): TopicSubcategory[] {
  const festival = category === "festivals";
  return (THEMES[category] ?? []).map(([id, name, headline, visual, caption, hashtags]) => ({
    id,
    name,
    emoji: festival ? "✦" : "◇",
    headline,
    tagline: festival ? "Seasonal brand greeting" : "Social marketing topic",
    defaultPrompt: `Create a brand-ready social post for ${name}. ${visual}. Use the exact headline “${headline}”. Leave room for the Brand Kit watermark. Keep lettering readable on mobile.`,
    negativePrompt: "illegible lettering, clutter, extra logos, fabricated statistics",
    recommendedStyle: festival ? "Editorial Fashion" : "Luxury Commercial",
    recommendedPlatform: festival ? "instagram_post" : "linkedin_post",
    palette: festival ? ["#7c2d12", "#d97706", "#fff7ed"] : ["#0f172a", "#ea580c", "#f8fafc"],
    captions: {
      engaging: caption,
      short: caption,
      professional: caption,
      emotional: caption,
      cta: festival ? "Share your good wishes below." : "What would you add?",
    },
    hashtags,
  }));
}
