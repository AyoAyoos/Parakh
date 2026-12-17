"use client";
import { CheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export function QuestionTabs({ current, items }: {
  current: number; items: { id: number; answers: number; graded: number }[];
}) {
  const router = useRouter();
  return (
    <ToggleGroup type="single" value={String(current)} spacing={1} aria-label="Question and marking progress"
      onValueChange={(v) => v && router.push(`?q=${v}`, { scroll: false })}
      className="max-w-full flex-wrap" data-tour="question-tabs">
      {items.map((q, i) => (
        <ToggleGroupItem key={q.id} value={String(q.id)}
          aria-label={`Question ${i + 1}, ${q.graded} of ${q.answers} marked`}
          className="h-13 w-[3.75rem] flex-col gap-0 border border-transparent bg-card px-1 text-sm tabular-nums sm:w-16">
          Q{i + 1}
          {q.answers > 0 && q.graded === q.answers ? (
            <CheckIcon aria-hidden="true" className="text-emerald-700" />
          ) : (
            <span className="text-xs font-normal text-muted-foreground">{q.graded}/{q.answers}</span>
          )}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
