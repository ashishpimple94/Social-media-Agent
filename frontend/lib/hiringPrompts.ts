import type { HiringBrief } from "./api";
import type { DashboardPrompt } from "./dashboardPrompts";

export type HiringOpening = Omit<HiringBrief, "angle" | "use_brand_kit"> & { id: string };

function hiringTopic(department: string) {
  if (/engineer|technology|software|\bit\b|data|developer/i.test(department)) return "Show the engineering work";
  if (/human resources|\bhr\b|people|talent/i.test(department)) return "Focus on skills-first hiring";
  if (/sales|growth|marketing|customer/i.test(department)) return "Spotlight customer impact";
  return "Introduce the team";
}

export function buildHiringPrompts(opening: HiringOpening, feed: "company" | "topics"): DashboardPrompt[] {
  const { id, ...details } = opening;
  const ideas: { title: string; angle: HiringBrief["angle"]; visual: string }[] = feed === "company"
    ? [{ title: `Hiring ${details.role}`, angle: "opening", visual: "Use a clear recruitment announcement with a prominent role title." }]
    : [
      { title: hiringTopic(details.department), angle: "team-spotlight", visual: "Use a team-focused editorial layout with subtle visual cues from the department." },
      { title: "How to apply", angle: "candidate-tips", visual: "Use a clean application callout and make the role title easy to read." },
    ];

  return ideas.map(({ title, angle, visual }) => ({
    id: `${id}-${angle}`,
    platform: "linkedin",
    title,
    hiring: { ...details, angle },
    prompt: `Create a LinkedIn hiring visual for ${details.company}. Headline: “We’re hiring: ${details.role}”. Department: ${details.department}. Location or work mode: ${details.location}. ${visual} Leave room for the company logo.`,
  }));
}
