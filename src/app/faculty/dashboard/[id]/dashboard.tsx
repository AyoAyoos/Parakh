"use client";
import { CircleCheckIcon, Layers3Icon, SlidersHorizontalIcon, UsersIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ClusterPlot } from "@/components/charts/ClusterPlot";
import { GroupSizeChart, MatchLegend, ScoreChart } from "@/components/charts/GroupCharts";
import { ClusterReviewCard, type Action } from "@/components/grading/ClusterReviewCard";
import { send } from "@/components/post";
import { kindOf, type MatchKind } from "@/components/site/match";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageTour } from "@/components/tour/tour";
import { LANG_INFO, LANGS, languageSummary, type Lang } from "@/lib/languages";
import type { Answer, Group, Question } from "./types";

type Filter = "todo" | "done" | "all";

const TOUR = [
  { title: "Marking a question", body: "Review responses to one question at a time. Compare answers in each group before deciding on marks." },
  { target: "question-tabs", title: "One question at a time", body: "Switch questions here. The numbers show how many answers you have marked out of how many came in." },
  { target: "question", title: "The question and your reference answer", body: "Switch the language to see the question the way students read it." },
  { target: "next-step", title: "What to do next", body: "Check how many groups still need marks and whether new answers need grouping." },
  { target: "stats", title: "Review estimate", body: "This counts one representative per group plus answers to inspect individually. Open any group to check its members." },
  { target: "group-btn", title: "Group the answers", body: "Click this after new answers come in. Marks you have already given are always kept. Open “Grouping settings” to make groups bigger or tighter." },
  { target: "map", title: "The answer map", body: "Each dot is a response in a 2D projection. Colour shows the group's similarity to your reference answer, and shape shows the language." },
  { target: "groups", title: "Mark each group", body: "Read the representative answer, pick the marks, and apply them to the whole group. Open “Review answers” to change one student's mark or move an answer that does not fit." },
];

function Stat({ label, value, hint, children }: { label: string; value: number; hint: string; children?: React.ReactNode }) {
  return (
    <div className={children ? "max-sm:col-span-2" : "min-w-0"}>
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
        <strong className="text-2xl font-semibold text-foreground tabular-nums">{value}</strong>
        {hint}
        {children}
      </dd>
    </div>
  );
}

export function Dashboard({ question, groups, answers, defaultThreshold }: {
  question: Question; groups: Group[]; answers: Answer[]; defaultThreshold: number;
}) {
  const router = useRouter();
  const available = LANGS.filter((l) => question.translations[l]?.trim());
  const [shownLang, setShownLang] = useState<Lang | null>(available[0] ?? null);
  const [method, setMethod] = useState("agglomerative");
  const [strictness, setStrictness] = useState(Math.round((1 - defaultThreshold) * 100));
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [hovered, setHovered] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("todo");
  const working = busy || refreshing;

  async function act(url: string, body: unknown, message: string) {
    setBusy(true);
    try {
      await send(url, body);
      toast.success(message);
      startTransition(() => router.refresh());
    } catch (e) {
      toast.error((e as Error).message);
    }
    setBusy(false);
  }

  const membersOf = (id: number) => answers.filter((a) => a.clusterId === id);
  const ordered = [...groups].sort((a, b) => Number(a.isNoise) - Number(b.isNoise) || membersOf(b.id).length - membersOf(a.id).length);
  const names = new Map(ordered.map((g, i) => [g.id, g.isNoise ? "One-off answers" : `Group ${i + 1}`]));
  const kinds = new Map<number, MatchKind>(ordered.map((g) => [g.id, kindOf(g.label, g.isNoise)]));
  const isDone = (g: Group) => membersOf(g.id).every((a) => a.verified);

  const graded = answers.filter((a) => a.verified).length;
  const ungrouped = answers.filter((a) => a.clusterId === null).length;
  const toRead = ordered.reduce((s, g) => s + (g.isNoise ? membersOf(g.id).length : 1), 0) + ungrouped;
  const left = ordered.filter((g) => !isDone(g)).length;
  const shown = ordered.filter((g) => filter === "all" || (filter === "done") === isDone(g));
  const usedKinds = [...new Set(kinds.values())];

  function pick(groupId: number) {
    const target = ordered.find((g) => g.id === groupId);
    if (target && filter !== "all" && (filter === "done") !== isDone(target)) setFilter("all");
    setHovered(groupId);
    requestAnimationFrame(() => {
      const card = document.getElementById(`group-${groupId}`);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    });
  }

  const regroup = () =>
    act("/api/cluster", { questionId: question.id, method, threshold: (100 - strictness) / 100 }, "Answers grouped. Marks you already gave are kept.");

  const next = !answers.length
    ? "Waiting for student answers"
    : !groups.length ? "Group answers to start reviewing"
      : ungrouped ? `${ungrouped} new answer${ungrouped === 1 ? "" : "s"} to group`
      : left ? `${left} group${left === 1 ? "" : "s"} left to mark` : "All answers marked";

  return (
    <div className="flex min-w-0 flex-col gap-5" aria-busy={working}>
      <PageTour id="dashboard" steps={TOUR} />
      <section className="rounded-xl border bg-card" aria-label="Question and review progress">
        <div data-tour="question" className="grid gap-4 p-4 sm:p-5 md:grid-cols-2 md:gap-8">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">Question · {question.maxMarks} marks</p>
              {available.length > 1 && (
                <ToggleGroup type="single" value={shownLang ?? ""} onValueChange={(v) => v && setShownLang(v as Lang)}
                  spacing={0} variant="outline" aria-label="Question language">
                  {available.map((l) => <ToggleGroupItem key={l} value={l} lang={l}>{LANG_INFO[l].native}</ToggleGroupItem>)}
                </ToggleGroup>
              )}
            </div>
            <h2 className="text-xl leading-relaxed font-semibold" lang={shownLang ?? undefined}>
              {(shownLang && question.translations[shownLang]) || question.prompt}
            </h2>
          </div>
          <div className="leading-relaxed md:border-l md:pl-7">
            <h3 className="mb-2 text-sm font-medium text-muted-foreground">Reference answer</h3>
            <p className="whitespace-pre-wrap leading-7">{question.reference}</p>
            {question.rubric && <p className="mt-2 text-sm text-muted-foreground">Marking notes · {question.rubric}</p>}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-4 border-t p-4 sm:grid-cols-3 sm:p-5" data-tour="stats">
          <Stat label="Student answers" value={answers.length} hint={languageSummary(answers)} />
          <Stat label="Review estimate" value={groups.length ? toRead : answers.length}
            hint={groups.length ? (toRead === 1 ? "answer to inspect" : "answers to inspect") : "individual answers"} />
          <Stat label="Answers marked" value={graded} hint={`of ${answers.length}`}>
            <Progress className="mt-1" value={answers.length ? (graded / answers.length) * 100 : 0} aria-label="Marking progress" />
          </Stat>
        </dl>
        <Collapsible className="rounded-b-xl border-t bg-muted/60 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-auto max-sm:w-full" data-tour="next-step" role="status">
              <p className="font-semibold">{next}</p>
              {answers.length > 0 && <p className="text-sm text-muted-foreground">
                {groups.length ? "Regrouping preserves existing marks." : "Choose a grouping method in settings."}
              </p>}
            </div>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="max-sm:px-2">
                <SlidersHorizontalIcon data-icon="inline-start" />Grouping settings
              </Button>
            </CollapsibleTrigger>
            <Button variant={groups.length && !ungrouped ? "outline" : "default"} disabled={working || !answers.length}
              onClick={regroup} data-tour="group-btn">
              {working ? <Spinner data-icon="inline-start" /> : <Layers3Icon data-icon="inline-start" />}
              {working ? "Working…" : groups.length ? "Regroup" : "Group answers"}
            </Button>
          </div>
          <CollapsibleContent>
            <FieldGroup className="mt-4 grid gap-5 border-t pt-4 md:grid-cols-2">
              <Field>
                <FieldTitle id="method-label">Grouping method</FieldTitle>
                <ToggleGroup type="single" variant="outline" spacing={0} aria-labelledby="method-label"
                  value={method} onValueChange={(v) => v && setMethod(v)}>
                  <ToggleGroupItem value="agglomerative">Agglomerative</ToggleGroupItem>
                  <ToggleGroupItem value="dbscan">DBSCAN</ToggleGroupItem>
                </ToggleGroup>
                <FieldDescription>
                  {method === "dbscan" ? "DBSCAN uses minPts 3. Review isolated answers individually." : "Average linkage can group pairs below the displayed similarity."}
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel id="strictness-label">Grouping strictness · {strictness}%</FieldLabel>
                <Slider id="strictness" aria-labelledby="strictness-label" min={5} max={95} step={5} value={[strictness]} onValueChange={([v]) => setStrictness(v)} />
                <div className="flex justify-between text-xs text-muted-foreground"><span>Larger groups</span><span>Tighter groups</span></div>
                <FieldDescription>Cosine distance threshold · {(1 - strictness / 100).toFixed(2)}</FieldDescription>
              </Field>
              {defaultThreshold === 0.15 && method === "agglomerative" && (
                <FieldDescription className="md:col-span-2">
                  The provisional 85% starting point comes from development data. Check individual answers before assigning marks.
                </FieldDescription>
              )}
            </FieldGroup>
          </CollapsibleContent>
        </Collapsible>
      </section>

      {groups.length > 0 && (
        <>
          <div className="grid gap-5 rounded-xl border bg-card p-4 sm:p-5 lg:grid-cols-5">
            <section className="min-w-0 lg:col-span-3" data-tour="map">
              <h2 className="text-lg font-semibold">Answer map</h2>
              <p className="mb-3 text-sm text-muted-foreground">Select a point in the 2D projection to review its group.</p>
              <div className="flex flex-col gap-3">
                <ClusterPlot
                  highlight={hovered} onHighlight={setHovered} onPick={pick}
                  points={answers.filter((a) => a.point && a.clusterId !== null).map((a) => ({
                    id: a.id, x: a.point![0], y: a.point![1], kind: kinds.get(a.clusterId!) ?? "unique",
                    groupId: a.clusterId, groupName: names.get(a.clusterId!) ?? "", language: a.language, text: a.text,
                  }))}
                />
                <MatchLegend kinds={usedKinds} />
              </div>
            </section>
            <section className="min-w-0 lg:col-span-2 lg:border-l lg:pl-5">
              <h2 className="text-lg font-semibold">Largest groups</h2>
              <p className="mb-3 text-sm text-muted-foreground">Answers per group · Up to 8 groups, excluding outliers</p>
              {ordered.every(g => g.isNoise) ? (
                <p className="py-8 text-muted-foreground">All responses need individual review.</p>
              ) : (
                <GroupSizeChart data={ordered.filter((g) => !g.isNoise).slice(0, 8).map((g, i) => {
                  const m = membersOf(g.id);
                  return { name: `G${i + 1}`, answers: m.length, kind: kinds.get(g.id)!, languages: languageSummary(m) };
                })} />
              )}
            </section>
          </div>
          {graded > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Marks given so far</CardTitle>
                <CardDescription>How many students got each mark on this question.</CardDescription>
              </CardHeader>
              <CardContent>
                <ScoreChart maxMarks={question.maxMarks} marks={answers.flatMap((a) => (a.verified && a.marks !== null ? [a.marks] : []))} />
              </CardContent>
            </Card>
          )}

          <section aria-labelledby="groups-heading" className="flex flex-col gap-4" data-tour="groups">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="groups-heading" className="text-xl font-semibold">Answer groups</h2>
                <p className="text-sm text-muted-foreground">Similar responses can differ in correctness. Check members before marking.</p>
              </div>
              <ToggleGroup type="single" variant="outline" spacing={0} aria-label="Show groups" value={filter} onValueChange={(v) => v && setFilter(v as Filter)}>
                <ToggleGroupItem value="todo">To mark ({left})</ToggleGroupItem>
                <ToggleGroupItem value="done">Marked ({ordered.length - left})</ToggleGroupItem>
                <ToggleGroupItem value="all">All ({ordered.length})</ToggleGroupItem>
              </ToggleGroup>
            </div>
            {shown.length === 0 && (
              <Empty className="border bg-background">
                <EmptyHeader>
                  <EmptyMedia variant="icon">{filter === "todo" ? <CircleCheckIcon /> : <UsersIcon />}</EmptyMedia>
                  <EmptyTitle>{filter === "todo" ? "Nothing left to mark" : "No groups marked yet"}</EmptyTitle>
                  <EmptyDescription>{filter === "todo" ? "Every group on this question has marks." : "Groups appear here once you give them marks."}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            {shown.map((g) => (
              <ClusterReviewCard
                key={g.id} group={g} kind={kinds.get(g.id)!} name={names.get(g.id)!} maxMarks={question.maxMarks}
                members={membersOf(g.id)} busy={working} active={hovered === g.id} onHover={setHovered}
                targets={ordered.map((t) => ({ id: t.id, name: names.get(t.id)! }))}
                onAction={(body: Action, message) => act("/api/grades", body, message)}
              />
            ))}
          </section>
        </>
      )}

      {!answers.length && (
        <Empty className="border bg-background">
          <EmptyHeader>
            <EmptyMedia variant="icon"><UsersIcon /></EmptyMedia>
            <EmptyTitle>Ready for responses</EmptyTitle>
            <EmptyDescription>Ask students to choose this test on the Student page. Their answers will appear here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}
