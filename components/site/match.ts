import { CircleCheckIcon, CircleHelpIcon, SparklesIcon, TriangleAlertIcon, type LucideIcon } from "lucide-react";

export type MatchKind = "close" | "partial" | "far" | "unique";

/**
 * One meaning per colour, used by every chart, dot and badge on the dashboard.
 * Colours are slots 1-3 of the colour-blind-checked chart palette, plus grey.
 */
export const MATCH: Record<MatchKind, { title: string; help: string; color: string; icon: LucideIcon }> = {
  close: {
    title: "Matches the reference",
    help: "These answers say much the same thing as your reference answer.",
    color: "var(--chart-1)",
    icon: CircleCheckIcon,
  },
  partial: {
    title: "Partly matches",
    help: "Some overlap with the reference. Read the example before marking.",
    color: "var(--chart-3)",
    icon: CircleHelpIcon,
  },
  far: {
    title: "Possible misconception",
    help: "Different from the reference. Often a shared wrong idea worth discussing in class.",
    color: "var(--chart-2)",
    icon: TriangleAlertIcon,
  },
  unique: {
    title: "One-off answers",
    help: "Answers unlike any other. Mark each one on its own.",
    color: "var(--chart-muted)",
    icon: SparklesIcon,
  },
};

export function kindOf(label: string, isNoise: boolean): MatchKind {
  if (isNoise) return "unique";
  if (label.startsWith("Close")) return "close";
  if (label.startsWith("Far")) return "far";
  return "partial";
}
