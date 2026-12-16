"use client";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { MATCH, type MatchKind } from "@/components/site/match";

export function MatchLegend({ kinds }: { kinds: MatchKind[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Colour key">
      {kinds.map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: MATCH[k].color }} />
          {MATCH[k].title}
        </li>
      ))}
      <li className="flex items-center gap-1.5">● Hindi</li>
      <li className="flex items-center gap-1.5">▲ Marathi</li>
      <li className="flex items-center gap-1.5">■ English</li>
    </ul>
  );
}

const sizeConfig = { answers: { label: "Answers" } } satisfies ChartConfig;

/** Biggest groups first: a big orange bar is a misconception many students share. */
export function GroupSizeChart({ data }: {
  data: { name: string; answers: number; kind: MatchKind; languages: string }[];
}) {
  const rows = data.map((d) => ({ ...d, fill: MATCH[d.kind].color }));
  return (
    <ChartContainer config={sizeConfig} className="aspect-auto h-64 w-full">
      <BarChart data={rows} margin={{ left: -16, right: 8, top: 8 }} barCategoryGap={6}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
        <ChartTooltip
          cursor={{ fill: "var(--muted)" }}
          content={
            <ChartTooltipContent
              hideIndicator
              labelFormatter={(_, p) => {
                const d = p?.[0]?.payload as (typeof rows)[number] | undefined;
                return d ? `${d.name} · ${MATCH[d.kind].title}` : "";
              }}
              formatter={(_, __, item) => {
                const d = item.payload as (typeof rows)[number];
                return <span>{d.answers} answers ({d.languages})</span>;
              }}
            />
          }
        />
        <Bar dataKey="answers" radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}

const scoreConfig = { students: { label: "Students", color: "var(--primary)" } } satisfies ChartConfig;

export function ScoreChart({ marks, maxMarks }: { marks: number[]; maxMarks: number }) {
  const values = new Set(marks);
  for (let m = 0; m <= maxMarks && maxMarks <= 20; m++) values.add(m);
  const data = [...values].sort((a, b) => a - b).map((m) => ({ mark: `${m}`, students: marks.filter((x) => x === m).length }));
  return (
    <ChartContainer config={scoreConfig} className="aspect-auto h-48 w-full">
      <BarChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mark" tickLine={false} axisLine={false} fontSize={11} tickFormatter={(m) => `${m} marks`} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
        <ChartTooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltipContent labelFormatter={(m) => `${m} marks`} />} />
        <Bar dataKey="students" fill="var(--color-students)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}
