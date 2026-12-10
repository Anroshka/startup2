import { z } from "zod";

export const resumeRanking = z.object({
  priority: z.array(z.number().int()).max(24),
}).strict();

export function resumeEvidence(resume: string) {
  return resume.split(/\r?\n+/).map((part) => part.trim()).filter(Boolean);
}

export function renderVerifiedResume(
  candidate: { role: string; skills: string },
  evidence: string[],
  response: unknown,
) {
  const ranking = resumeRanking.safeParse(response);
  const supported = ranking.success
    ? ranking.data.priority.filter((index) => index >= 0 && index < evidence.length)
    : [];
  const order = new Set([...supported, ...evidence.keys()]);
  const sections = [candidate.role];
  if (candidate.skills.trim()) sections.push("Навыки\n" + candidate.skills);
  if (evidence.length) {
    sections.push("Опыт и проекты\n" + [...order].map((index) => evidence[index]).join("\n"));
  }
  return sections.join("\n\n");
}
