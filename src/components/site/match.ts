export type MatchKind = "close" | "partial" | "far" | "unique";

/**
 * One meaning per colour, used by every chart, dot and badge on the dashboard.
 * Each colour is paired with a text label.
 */
export const MATCH: Record<MatchKind, { title: string; help: string; color: string }> = {
  close: {
    title: "High reference similarity",
    help: "The group has higher similarity to the reference. Check each answer as needed before marking.",
    color: "var(--chart-1)",
  },
  partial: {
    title: "Moderate reference similarity",
    help: "Some overlap with the reference. Read the example before marking.",
    color: "var(--chart-3)",
  },
  far: {
    title: "Low reference similarity",
    help: "Review the answers to decide whether they express a different valid answer or a misconception.",
    color: "var(--chart-2)",
  },
  unique: {
    title: "Outliers",
    help: "Answers unlike any other. Mark each one on its own.",
    color: "var(--chart-muted)",
  },
};

export function kindOf(label: string, isNoise: boolean): MatchKind {
  if (isNoise) return "unique";
  if (label.startsWith("Close")) return "close";
  if (label.startsWith("Far")) return "far";
  return "partial";
}
