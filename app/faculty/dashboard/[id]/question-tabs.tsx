"use client";
import { CheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function QuestionTabs({ current, items }: {
  current: number; items: { id: number; answers: number; graded: number }[];
}) {
  const router = useRouter();
  return (
    <Tabs value={String(current)} onValueChange={(v) => router.push(`?q=${v}`, { scroll: false })}>
      <TabsList className="h-auto flex-wrap" data-tour="question-tabs">
        {items.map((q, i) => (
          <TabsTrigger key={q.id} value={String(q.id)} className="gap-1.5">
            Q{i + 1}
            {q.answers > 0 && q.graded === q.answers ? (
              <CheckIcon aria-label="all marked" />
            ) : (
              <span className="text-xs text-muted-foreground">{q.graded}/{q.answers}</span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
