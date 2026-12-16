"use client";
import { CircleCheckIcon, Layers3Icon, SlidersHorizontalIcon, UsersIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ClusterPlot } from "@/components/charts/ClusterPlot";
import { GroupSizeChart, MatchLegend, ScoreChart } from "@/components/charts/GroupCharts";
import { ClusterReviewCard, type Action } from "@/components/grading/ClusterReviewCard";
import { send } from "@/components/post";
import CountUp from "@/components/reactbits/CountUp";
import { kindOf, type MatchKind } from "@/components/site/match";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Answer, Group, Question } from "./types";

type Filter = "todo" | "done" | "all";

function Stat({ label, value, hint, children }: { label: string; value: number; hint: string; children?: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{label}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="text-4xl font-semibold tracking-tight tabular-nums"><CountUp to={value} duration={1.2} /></p>
        {children}
        <p className="text-sm text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

export function Dashboard({ question, groups, answers, defaultThreshold }: {
  question: Question; groups: Group[]; answers: Answer[]; defaultThreshold: number;
}) {
  const router = useRouter();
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
  const hindi = answers.filter((a) => a.language === "hi").length;
  const left = ordered.filter((g) => !isDone(g)).length;
  const shown = ordered.filter((g) => filter === "all" || (filter === "done") === isDone(g));
  const usedKinds = [...new Set(kinds.values())];

  function pick(groupId: number) {
    const target = ordered.find((g) => g.id === groupId);
    if (target && filter !== "all" && (filter === "done") !== isDone(target)) setFilter("all");
    setHovered(groupId);
    requestAnimationFrame(() => document.getElementById(`group-${groupId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const regroup = () =>
    act("/api/cluster", { questionId: question.id, method, threshold: 1 - strictness / 100 }, "Answers grouped. Marks you already gave are kept.");

  const next = !answers.length
    ? { title: "Waiting for students", text: "Nobody has answered this question yet. Share the Student page with your class." }
    : !groups.length || ungrouped
      ? { title: "Step 1 · Group the answers", text: ungrouped && groups.length ? `${ungrouped} new answer(s) came in. Group again to include them.` : "Click “Group answers” to sort similar answers together." }
      : left
        ? { title: `Step 2 · Mark each group (${left} left)`, text: "Read the typical answer, pick the marks, and apply them to the whole group. Open “Check all answers” to fix any that don’t belong." }
        : { title: "All answers are marked", text: "Nice work. You can still change any mark below." };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardDescription>Question</CardDescription>
          <CardTitle className="text-xl leading-relaxed">{question.prompt}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-[1fr_auto]">
          <div className="flex flex-col gap-1">
            <p><span className="text-muted-foreground">Model answer: </span>{question.reference}</p>
            {question.rubric && <p><span className="text-muted-foreground">Marking notes: </span>{question.rubric}</p>}
          </div>
          <p className="text-muted-foreground">Out of <b className="text-foreground">{question.maxMarks}</b> marks</p>
        </CardContent>
      </Card>

      <Alert>
        {left === 0 && groups.length && !ungrouped ? <CircleCheckIcon /> : <Layers3Icon />}
        <AlertTitle>{next.title}</AlertTitle>
        <AlertDescription>{next.text}</AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Student answers" value={answers.length} hint={`${hindi} in Hindi · ${answers.length - hindi} in Marathi`} />
        <Stat label="Answers you need to read" value={groups.length ? toRead : answers.length} hint={groups.length ? `instead of all ${answers.length}, thanks to grouping` : "Group the answers to read fewer"} />
        <Stat label="Answers marked" value={graded} hint={`of ${answers.length}`}>
          <Progress value={answers.length ? (graded / answers.length) * 100 : 0} aria-label="Marking progress" />
        </Stat>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" disabled={working || !answers.length} onClick={regroup}>
              {working ? <Spinner data-icon="inline-start" /> : <Layers3Icon data-icon="inline-start" />}
              {working ? "Working…" : groups.length ? "Group answers again" : "Group answers"}
            </Button>
            <p className="text-sm text-muted-foreground">Regrouping never removes marks you have given.</p>
          </div>
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm"><SlidersHorizontalIcon data-icon="inline-start" />Grouping settings</Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <FieldGroup className="mt-3 grid gap-6 rounded-lg border p-4 md:grid-cols-2">
                <Field>
                  <FieldTitle id="method-label">How to group</FieldTitle>
                  <ToggleGroup type="single" variant="outline" spacing={2} className="flex-wrap" aria-labelledby="method-label" value={method} onValueChange={(v) => v && setMethod(v)}>
                    <ToggleGroupItem value="agglomerative">Put every answer in a group</ToggleGroupItem>
                    <ToggleGroupItem value="dbscan">Set unusual answers aside</ToggleGroupItem>
                  </ToggleGroup>
                  <FieldDescription>
                    “Set aside” puts rare answers in a separate list to mark one by one.
                  </FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="strictness">How alike must answers be? ({strictness}%)</FieldLabel>
                  <Slider id="strictness" min={5} max={95} step={5} value={[strictness]} onValueChange={([v]) => setStrictness(v)} />
                  <div className="flex justify-between text-xs text-muted-foreground"><span>Fewer, bigger groups</span><span>More, tighter groups</span></div>
                </Field>
              </FieldGroup>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {groups.length > 0 && (
        <>
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>Answer map</CardTitle>
                <CardDescription>Each mark is one student. Similar answers sit close together. Click one to jump to its group.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ClusterPlot
                  highlight={hovered} onHighlight={setHovered} onPick={pick}
                  points={answers.filter((a) => a.point && a.clusterId !== null).map((a) => ({
                    id: a.id, x: a.point![0], y: a.point![1], kind: kinds.get(a.clusterId!) ?? "unique",
                    groupId: a.clusterId, groupName: names.get(a.clusterId!) ?? "", language: a.language, text: a.text,
                  }))}
                />
                <MatchLegend kinds={usedKinds} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Biggest groups</CardTitle>
                <CardDescription>A tall orange bar is a mistake many students share: worth teaching again.</CardDescription>
              </CardHeader>
              <CardContent>
                <GroupSizeChart data={ordered.filter((g) => !g.isNoise).slice(0, 8).map((g, i) => {
                  const m = membersOf(g.id);
                  const hi = m.filter((a) => a.language === "hi").length;
                  return { name: `G${i + 1}`, answers: m.length, kind: kinds.get(g.id)!, hindi: hi, marathi: m.length - hi };
                })} />
              </CardContent>
            </Card>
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

          <section aria-labelledby="groups-heading" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="groups-heading" className="text-xl font-semibold">Answer groups</h2>
              <ToggleGroup type="single" variant="outline" aria-label="Show groups" value={filter} onValueChange={(v) => v && setFilter(v as Filter)}>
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
            <EmptyTitle>No answers yet</EmptyTitle>
            <EmptyDescription>Students answer from the “I’m a student” page. Their answers will appear here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}
