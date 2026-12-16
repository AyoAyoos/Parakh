/**
 * Adds the ready-made multilingual question papers (lib/papers.ts) as tests students can take,
 * and fills in Marathi and English versions for any stored question that matches one of them.
 * Safe to run more than once.
 */
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export async function seedPapers() {
  const { eq } = await import("drizzle-orm");
  const { db } = await import("./index");
  const { assessments, questions } = await import("./schema");
  const { PAPERS, findTranslations } = await import("../lib/papers");

  for (const paper of PAPERS) {
    if (await db.query.assessments.findFirst({ where: eq(assessments.title, paper.title) })) continue;
    const [a] = await db.insert(assessments).values({ title: paper.title, subject: paper.subject }).returning();
    await db.insert(questions).values(paper.questions.map((q) => ({
      assessmentId: a.id,
      promptText: q.prompt.hi,
      translations: q.prompt,
      referenceAnswer: q.referenceAnswer,
      rubric: q.rubric,
      maxMarks: q.maxMarks,
    })));
    console.log(`Added paper: ${paper.title} (${paper.questions.length} questions in Hindi, Marathi and English)`);
  }

  let filled = 0;
  for (const q of await db.select().from(questions)) {
    if (q.translations && Object.keys(q.translations).length > 1) continue;
    const t = findTranslations(q.promptText);
    if (!t) continue;
    await db.update(questions).set({ translations: t }).where(eq(questions.id, q.id));
    filled++;
  }
  if (filled) console.log(`Added Marathi and English versions to ${filled} existing question(s).`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("db/seed-papers.ts"))
  seedPapers().catch((e) => { console.error(e.message); process.exit(1); });
