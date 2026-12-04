import type { BrandKitData } from "./brandKitStorage";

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
