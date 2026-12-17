/** Replay the existing integration inputs on a fresh local database. No model calls. */
import { existsSync } from "node:fs";
import check from "../../evaluation/hosted-check.json";
import { isLang } from "../lib/languages";
import { assessments, questions, submissions } from "./schema";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith("file:")) {
  throw new Error("The demo requires local SQLite.");
}
const { db } = await import("./index");
await db.transaction(async (tx) => {
  if ((await tx.select({ id: assessments.id }).from(assessments).limit(1)).length) {
    console.log("This database already has assessments. No changes made.");
    return;
  }
  const [test] = await tx.insert(assessments).values({ title: "Sound in a vacuum", subject: "Science" }).returning();
  const [question] = await tx.insert(questions).values({
    assessmentId: test.id, promptText: check.question, translations: { en: check.question },
    referenceAnswer: check.responses[check.referenceIndex].text, maxMarks: 2,
  }).returning();
  for (const { language, text } of check.responses) {
    if (!isLang(language)) throw new Error("Unknown test language");
    await tx.insert(submissions).values({
      questionId: question.id, studentId: "demo-" + language, language, answerText: text,
    });
  }
  console.log("Demo ready. Choose Group answers on the teacher desk.");
});
