import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { Translations } from "../lib/languages";

export const assessments = sqliteTable("assessments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const questions = sqliteTable("questions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  assessmentId: integer("assessment_id").notNull().references(() => assessments.id, { onDelete: "cascade" }),
  promptText: text("prompt_text").notNull(),
  /** The same question in other languages; students can switch between them. */
  translations: text("translations", { mode: "json" }).$type<Translations>(),
  referenceAnswer: text("reference_answer").notNull(),
  rubric: text("rubric").notNull().default(""),
  maxMarks: real("max_marks").notNull(),
  referenceEmbedding: text("reference_embedding", { mode: "json" }).$type<number[]>(),
  embeddingProvider: text("embedding_provider"),
});

export const clusters = sqliteTable("clusters", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  representativeSubmissionId: integer("representative_submission_id"),
  clusterLabel: text("cluster_label").notNull(),
  suggestedMarks: real("suggested_marks"),
  memberCount: integer("member_count").notNull(),
  isNoise: integer("is_noise", { mode: "boolean" }).notNull().default(false),
});

export const submissions = sqliteTable(
  "submissions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
    studentId: text("student_id").notNull(),
    language: text("language", { enum: ["hi", "mr", "en"] }).notNull(),
    answerText: text("answer_text").notNull(),
    embedding: text("embedding", { mode: "json" }).$type<number[]>(),
    embeddingProvider: text("embedding_provider"),
    similarityScore: real("similarity_score"),
    clusterId: integer("cluster_id").references(() => clusters.id, { onDelete: "set null" }),
    assignedMarks: real("assigned_marks"),
    teacherVerified: integer("teacher_verified", { mode: "boolean" }).notNull().default(false),
    isOverride: integer("is_override", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [uniqueIndex("one_answer_per_student").on(t.questionId, t.studentId)],
);
