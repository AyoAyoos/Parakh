"use client";
import * as d3 from "d3";
import { useState } from "react";
import { MATCH, type MatchKind } from "@/components/site/match";
import { LANG_INFO, type Lang } from "@/lib/languages";
import { cn } from "@/lib/utils";

export type PlotPoint = {
  id: number; x: number; y: number; kind: MatchKind; groupId: number | null;
  groupName: string; language: Lang; text: string;
};

const W = 560, H = 340, PAD = 18;
const circle = d3.symbol(d3.symbolCircle, 145)()!;
const triangle = d3.symbol(d3.symbolTriangle, 155)()!;
const square = d3.symbol(d3.symbolSquare, 140)()!;
const SHAPE: Record<Lang, string> = { hi: circle, mr: triangle, en: square };

/** 2D map of answers. Colour = how close the group is to the reference; shape = language. */
export function ClusterPlot({ points, highlight, onHighlight, onPick }: {
  points: PlotPoint[]; highlight: number | null;
  onHighlight: (groupId: number | null) => void; onPick: (groupId: number) => void;
}) {
  const [hover, setHover] = useState<PlotPoint | null>(null);
  const x = d3.scaleLinear(d3.extent(points, (p) => p.x) as [number, number], [PAD, W - PAD]);
  const y = d3.scaleLinear(d3.extent(points, (p) => p.y) as [number, number], [H - PAD, PAD]);
  const px = (p: PlotPoint) => (Number.isFinite(x(p.x)) ? x(p.x) : W / 2);
  const py = (p: PlotPoint) => (Number.isFinite(y(p.y)) ? y(p.y) : H / 2);

  return (
    <div className="relative mx-auto w-full max-w-[422px]" onPointerLeave={() => { setHover(null); onHighlight(null); }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto max-h-64 w-full" role="group" aria-label="Answer projection. Select a point to review its group.">
        <rect width={W} height={H} rx={6} className="fill-muted/60" />
        {points.map((p) => {
          const dim = highlight !== null && p.groupId !== highlight;
          return (
            <g
              key={p.id}
              transform={`translate(${px(p).toFixed(1)},${py(p).toFixed(1)})`}
              className="cursor-pointer outline-none focus-visible:[&>circle]:stroke-primary"
              role="button" tabIndex={0}
              aria-label={`${p.groupName}, ${LANG_INFO[p.language].name}, ${MATCH[p.kind].title}, ${p.text}`}
              onFocus={() => { setHover(p); onHighlight(p.groupId); }}
              onBlur={() => { setHover(null); onHighlight(null); }}
              onKeyDown={(e) => {
                if (e.key === "Escape") { setHover(null); onHighlight(null); }
                if ((e.key === "Enter" || e.key === " ") && p.groupId !== null) {
                  e.preventDefault();
                  onPick(p.groupId);
                }
              }}
              onPointerEnter={() => { setHover(p); onHighlight(p.groupId); }}
              onClick={() => p.groupId !== null && onPick(p.groupId)}
            >
              <circle r={17} fill="transparent" />
              <path
                d={SHAPE[p.language]}
                fill={MATCH[p.kind].color}
                stroke="var(--background)"
                strokeWidth={1.5}
                className={cn("transition-opacity", dim ? "opacity-15" : "opacity-90")}
              />
            </g>
          );
        })}
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute z-10 w-64 max-w-full -translate-x-1/2 -translate-y-full rounded-lg border bg-popover p-2 text-xs shadow-md"
          style={{ left: `clamp(8rem, ${(px(hover) / W) * 100}%, 100% - 8rem)`, top: `calc(${(py(hover) / H) * 100}% - 10px)` }}
        >
          <p className="flex items-center gap-1.5 font-medium">
            <span className="size-2 rounded-full" style={{ background: MATCH[hover.kind].color }} />
            {hover.groupName} · {MATCH[hover.kind].title}
          </p>
          <p lang={hover.language} className="mt-1 line-clamp-3 text-sm">{hover.text}</p>
          <p className="mt-1 text-muted-foreground">{LANG_INFO[hover.language].name} · Select to open group</p>
        </div>
      )}
    </div>
  );
}
