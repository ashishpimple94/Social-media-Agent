import type { BrandKitData } from "./brandKitStorage";
import type { HiringBrief } from "./api";
import { marketingTopicsFor } from "./marketingTopics";

export const PROMPT_PLATFORMS = {
  linkedin: { label: "LinkedIn", presetId: "linkedin_post" },
  instagram: { label: "Instagram", presetId: "instagram_post" },
  facebook: { label: "Facebook", presetId: "facebook_post" },
} as const;

export type PromptPlatform = keyof typeof PROMPT_PLATFORMS;

export interface DashboardPrompt {
  id: string;
  title: string;
  prompt: string;
  platform: PromptPlatform;
  topicId?: string;
  subId?: string;
  hiring?: HiringBrief;
}

const CATEGORY_IDEAS: Record<string, [string, string, PromptPlatform, string][]> = {
  festivals: [
    ["diwali", "Diwali lights and gratitude", "instagram", "Create a warm Diwali greeting with diyas, a short headline, and a thank-you to customers."],
    ["christmas", "Festive thank-you card", "facebook", "Design a Christmas thank-you card with soft lighting and a short seasonal message for customers."],
    ["newyear", "New Year goals carousel", "linkedin", "Draft a New Year swipe-through post with one reflection and one forward-looking question. Keep the cover headline short."],
  ],
  business: [
    ["brand_awareness", "Behind the brand", "linkedin", "Create a behind-the-scenes post explaining one decision that shapes the brand. Use approved facts and finish with a question."],
    ["announcements", "One feature in action", "instagram", "Show one approved product feature in action with a simple problem-and-solution visual."],
    ["customer_appreciation", "Customer appreciation spotlight", "facebook", "Write a customer thank-you post with a warm, photo-led design. Use a testimonial only if approved wording is available."],
  ],
  food: [
    ["coffee_shop", "Behind the counter", "instagram", "Show the making of a signature drink using a preparation close-up and one short on-image headline."],
    ["restaurant_promos", "Menu spotlight", "facebook", "Spotlight one approved menu item with a hero image and a caption describing its ingredients or flavor."],
    ["food_photography", "From ingredient to plate", "linkedin", "Create a maker story about the ingredients and craft behind one approved dish. Use a process-focused visual."],
  ],
  fashion: [
    ["streetwear", "One piece, three ways", "instagram", "Create a styling carousel cover showing three ways to style one item from the current collection."],
    ["skincare", "Routine in three steps", "facebook", "Show a simple product routine using approved directions and a clean numbered layout."],
    ["luxury_fashion", "Material and craftsmanship", "linkedin", "Tell the story of one material used in the collection with a close-up texture visual and approved sourcing details."],
  ],
  tech: [
    ["ai_systems", "AI workflow walkthrough", "linkedin", "Explain one practical AI workflow as three steps with an editorial diagram and an example grounded in approved product facts."],
    ["saas_products", "Feature before and after", "instagram", "Show a split-screen before and after for one workflow, using a contrast in steps instead of invented performance numbers."],
    ["mobile_apps", "One tap product demo", "facebook", "Illustrate one common app action with a simple phone mockup and a caption describing the approved feature."],
  ],
  education: [
    ["tips_resources", "Saveable study checklist", "instagram", "Create a three-step study checklist with a readable cover and one actionable tip in the caption."],
    ["online_courses", "What you'll learn", "linkedin", "Introduce a real course with one approved learning outcome and a visual preview of the topic."],
    ["language_learning", "Word of the week", "facebook", "Teach one practical phrase using a readable visual, translation, and an example sentence."],
  ],
  fitness: [
    ["gym_promo", "Beginner movement guide", "instagram", "Create a beginner movement guide with a simple setup visual and accessible exercise cues."],
    ["yoga_wellness", "Mindful movement break", "facebook", "Design a calm visual for a short movement break and invite people to move at their own pace."],
    ["running", "Running routine checklist", "linkedin", "Share a practical checklist for preparing for an easy run, with a clear, saveable visual."],
  ],
  realestate: [
    ["property_promos", "Three details on a property tour", "instagram", "Build a property tour cover highlighting three verified features. Use available property imagery or label concept art as illustrative."],
    ["interior_design", "Room design breakdown", "facebook", "Show a room design idea with a close-up of a material and a caption explaining one design choice."],
    ["modern_homes", "Design decision in focus", "linkedin", "Explain one verified architectural detail using an annotated visual and a short caption about its purpose."],
  ],
  travel: [
    ["tourism_campaigns", "One-day itinerary", "instagram", "Create a saveable one-day itinerary cover with three stops drawn from the destination information provided."],
    ["luxury_hotels", "A stay from check-in to checkout", "facebook", "Show what a guest can expect during a stay using verified amenities and a warm hospitality visual."],
    ["mountain_adventures", "Trip preparation checklist", "linkedin", "Share a short trip preparation checklist using the verified trip details and a landscape-led image."],
  ],
  motivation: [
    ["productivity", "One small habit", "instagram", "Share a small habit for improving focus with a minimal, high-contrast visual and an actionable caption."],
    ["resilience", "A lesson from a setback", "linkedin", "Create a reflection prompt about a setback and one takeaway. Use a real story only if supplied."],
    ["quotes", "Weekly reflection question", "facebook", "Make an original reflection card with one question and ask followers how they would answer it."],
  ],
};

export function buildCategoryPrompts(brandKit: BrandKitData, topicId: string): DashboardPrompt[] {
  const brand = brandKit.brandName.trim() || "your brand";
  return (CATEGORY_IDEAS[topicId] ?? []).map(([subId, title, platform, brief]) => ({
    id: `${topicId}-${subId}`,
    topicId,
    subId,
    title,
    platform,
    prompt: `Create a ${PROMPT_PLATFORMS[platform].label} post for ${brand}. ${brief} Use the brand's visual direction.`,
  }));
}

export function buildMarketingPrompts(categoryId: string): DashboardPrompt[] {
  return marketingTopicsFor(categoryId).map((topic) => ({
    id: `${categoryId}-${topic.id}`,
    topicId: categoryId,
    subId: topic.id,
    title: topic.name,
    platform: topic.recommendedPlatform === "instagram_post" ? "instagram" : "linkedin",
    prompt: topic.defaultPrompt,
  }));
}

function faqTopics(faq: string): string[] {
  const topics = new Set<string>();
  for (const block of faq.split(/\n[ \t]*\n/)) {
    const questions = Array.from(
      block.matchAll(/^\s*Q(?:uestion)?:\s*([^\n]+)\s*\n\s*A(?:nswer)?:[ \t]*\S/gim),
      (match) => match[1].trim()
    );
    if (questions.length) {
      questions.forEach((question) => topics.add(question));
    } else {
      for (const line of block.split("\n")) {
        const topic = line.trim().replace(/^[-*]\s+/, "");
        if (topic && !/^(?:#|Q(?:uestion)?:|A(?:nswer)?:)/i.test(topic) && !topic.endsWith("?")) {
          topics.add(topic);
        }
      }
    }
  }
  return Array.from(topics).slice(0, 24);
}

export function buildDashboardPrompts(brandKit: BrandKitData, faq: string): DashboardPrompt[] {
  const brand = brandKit.brandName.trim() || "your brand";
  const audience = brandKit.targetAudience.trim() || "your customers";
  const industry = brandKit.industry.trim() || "your industry";

  const ideas: [string, PromptPlatform, string][] = [
    ["Introduce your brand", "linkedin", `Introduce ${brand} to ${audience}. Focus on who the brand serves and what it offers, using approved brand facts.`],
    ["Ask your audience", "instagram", `Ask ${audience} one open question about what they value when choosing a brand like ${brand}.`],
    ["Answer a common question", "facebook", `Answer a common customer question about ${brand} using the Product FAQ. If there is no relevant answer, invite customers to share their questions.`],
    ["Share a practical tip", "linkedin", `Share one practical tip for ${audience} related to ${industry}. Explain how to apply it in one step.`],
    ["Create a saveable checklist", "instagram", `Create a three-point visual checklist to help ${audience} make a decision about ${industry}.`],
    ["Welcome new followers", "facebook", `Welcome new followers to ${brand} and ask what they would like to hear about next.`],
    ["Explain what to look for", "linkedin", `Explain one thing ${audience} should look for when evaluating options in ${industry}. End with a question.`],
    ["Make a quick poll", "instagram", `Create an A-or-B poll for ${audience} about their preferences in ${industry}. Ask them to vote in the comments.`],
    ["Share a simple explainer", "facebook", `Explain one common concept from ${industry} in plain language for ${audience}.`],
    ["Start an industry conversation", "linkedin", `Write a discussion starter for ${audience} about one everyday challenge in ${industry}. Ask how others approach it.`],
    ["Teach a term", "instagram", `Create a one-slide visual defining a useful term from ${industry} for ${audience}. Keep the on-image text short.`],
    ["Ask for feedback", "facebook", `Ask followers of ${brand} which topics or practical tips they want to see in upcoming posts.`],
  ];

  const general = ideas.map(([title, platform, brief], index) => ({
    id: `idea-${index}`,
    title,
    platform,
    prompt: `Create a ${PROMPT_PLATFORMS[platform].label} post for ${brand}. ${brief}`,
  }));
  const platforms = Object.keys(PROMPT_PLATFORMS) as PromptPlatform[];
  const topical = faqTopics(faq).map((topic, index) => {
    const platform = platforms[index % platforms.length];
    const title = topic.length > 90 ? `${topic.slice(0, 87).trimEnd()}…` : topic;
    return {
      id: `faq-${index}`,
      title,
      platform,
      prompt: `Create a ${PROMPT_PLATFORMS[platform].label} post for ${brand} about this Product FAQ topic: ${topic.slice(0, 500)}. Use the approved answer and keep the visual easy to read.`,
    };
  });
  return [...topical.slice(0, 2), ...general.slice(0, 2), ...topical.slice(2), ...general.slice(2)];
}
