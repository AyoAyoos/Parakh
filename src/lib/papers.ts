import { existsSync, readFileSync } from "node:fs";
import type { Lang } from "./languages";

export type PaperQuestion = {
  prompt: Record<Lang, string>;
  referenceAnswer: string;
  rubric: string;
  maxMarks: number;
};
export type Paper = { id: string; title: string; subject: string; blurb: string; questions: PaperQuestion[] };

// These templates overlap licensed prompts. Only open the local copy on request.
export function localPapers(): Paper[] {
  const path = "evaluation/data/papers.json";
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : [];
}

/** Strip punctuation and spaces so the same question matches across small wording differences. */
export const normalise = (s: string) => s.normalize("NFC").replace(/[\s?।.,!-]/g, "");

/** Every known translation, looked up by any of its versions. */
export function findTranslations(text: string, papers: Paper[]) {
  const key = normalise(text);
  for (const p of papers)
    for (const q of p.questions)
      if (Object.values(q.prompt).some((t) => normalise(t) === key)) return q.prompt;
  return null;
}
