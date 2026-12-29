import type { JobResponse } from "./api";

export type CaptionTone = "engaging" | "short" | "professional" | "emotional";
export type ApprovalSelection = { jobId: string; imageIndex: number; tone: CaptionTone };

export function generatedCaption(job: JobResponse, tone: CaptionTone): string {
  const base = job.caption || "";
  if (!base.trim()) return "";
  const cta = job.cta ? `\n\n👉 ${job.cta}` : "";
  switch (tone) {
    case "short": return `${base.split(".")[0]}. ✨${cta}`;
    case "professional": return `At ${job.request.brand_name || "Zorvyn AI"}, we architect category-defining experiences.\n\n${base}${cta}`;
    case "emotional": return `Built for those who pour their heart into their craft. ❤️\n\n${base}${cta}`;
    default: return base + cta;
  }
}
