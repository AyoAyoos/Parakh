"use client";
import { CheckIcon, ChevronDownIcon, QuoteIcon } from "lucide-react";
import { useState } from "react";
import type { Answer, Group } from "@/app/faculty/dashboard/[id]/types";
import ClickSpark from "@/components/reactbits/ClickSpark";
import { MATCH, type MatchKind } from "@/components/site/match";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export type Action =
  | { action: "gradeCluster"; clusterId: number; marks: string }
  | { action: "gradeOne"; submissionId: number; marks: string }
  | { action: "move"; submissionId: number; clusterId: number };

const lang = (l: "hi" | "mr") => (l === "hi" ? "Hindi" : "Marathi");

export function ClusterReviewCard({ group, kind, name, members, maxMarks, targets, busy, active, onHover, onAction }: {
  group: Group; kind: MatchKind; name: string; members: Answer[]; maxMarks: number;
  targets: { id: number; name: string }[]; busy: boolean; active: boolean;
  onHover: (id: number | null) => void; onAction: (body: Action, message: string) => void;
}) {
  const marked = members.filter((m) => m.verified);
  const common = marked.length === members.length && new Set(marked.map((m) => m.marks)).size === 1 ? marked[0]?.marks : null;
  const [marks, setMarks] = useState(common !== null && common !== undefined ? String(common) : "");
  const [open, setOpen] = useState(group.isNoise);
  const example = members.find((m) => m.id === group.representativeId);
  const quick = Number.isInteger(maxMarks) && maxMarks <= 10;
  const done = marked.length === members.length;
  const meta = MATCH[kind];
  const hindi = members.filter((m) => m.language === "hi").length;

  return (
    <Card
      id={`group-${group.id}`}
      onPointerEnter={() => onHover(group.id)}
      onPointerLeave={() => onHover(null)}
      className={cn("scroll-mt-24 border-l-4 transition-shadow", active && "ring-2 ring-ring")}
      style={{ borderLeftColor: meta.color }}
    >
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {name}
          <Badge variant="outline">
            <meta.icon data-icon="inline-start" style={{ color: meta.color }} />
            {meta.title}
          </Badge>
        </CardTitle>
        <CardDescription>
          {members.length} answer{members.length === 1 ? "" : "s"} · {hindi} Hindi · {members.length - hindi} Marathi. {meta.help}
        </CardDescription>
        <CardAction>
          {done ? (
            <Badge><CheckIcon data-icon="inline-start" />{common !== null ? `${common} marks` : "Marked"}</Badge>
          ) : (
            <Badge variant="secondary">{marked.length ? `${marked.length}/${members.length} marked` : "To mark"}</Badge>
          )}
        </CardAction>
      </CardHeader>

      {!group.isNoise && (
        <CardContent className="flex flex-col gap-4">
          {example && (
            <figure className="flex gap-3 rounded-lg bg-muted/60 p-4">
              <QuoteIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex flex-col gap-1">
                <figcaption className="text-xs text-muted-foreground">Typical answer in this group ({lang(example.language)})</figcaption>
                <blockquote lang={example.language} className="text-lg">{example.text}</blockquote>
              </div>
            </figure>
          )}
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              onAction({ action: "gradeCluster", clusterId: group.id, marks }, `Gave ${marks} marks to ${name}`);
            }}
          >
            <Field>
              <FieldLabel htmlFor={quick ? undefined : `marks-${group.id}`} id={`marks-label-${group.id}`}>
                How many marks does this answer deserve?
              </FieldLabel>
              {quick ? (
                <ToggleGroup
                  type="single" variant="outline" spacing={2} className="flex-wrap" aria-labelledby={`marks-label-${group.id}`}
                  value={marks} onValueChange={(v) => v && setMarks(v)}
                >
                  {Array.from({ length: maxMarks + 1 }, (_, m) => (
                    <ToggleGroupItem key={m} value={String(m)} className="min-w-12">{m}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              ) : (
                <Input id={`marks-${group.id}`} type="number" min={0} max={maxMarks} step={0.5} className="max-w-32" value={marks} onChange={(e) => setMarks(e.target.value)} />
              )}
              <FieldDescription>
                Applies to every answer in the group except ones you marked one by one.
                {group.suggestedMarks !== null && !marks && (
                  <> You gave <Button type="button" variant="link" className="h-auto p-0" onClick={() => setMarks(String(group.suggestedMarks))}>{group.suggestedMarks} marks</Button> to similar answers before.</>
                )}
              </FieldDescription>
            </Field>
            <div className="w-fit">
              <ClickSpark sparkColor={["#6366f1", "#00b894"]} sparkCount={10}>
                <Button type="submit" disabled={busy || marks === ""}>
                  <CheckIcon data-icon="inline-start" />
                  {marks === "" ? "Choose marks first" : `Give ${marks} marks to ${members.length} answer${members.length === 1 ? "" : "s"}`}
                </Button>
              </ClickSpark>
            </div>
          </form>
        </CardContent>
      )}

      <CardFooter className="flex-col items-stretch">
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="self-start">
              <ChevronDownIcon data-icon="inline-start" className={cn("transition-transform", open && "rotate-180")} />
              {open ? "Hide answers" : `Check all ${members.length} answers`}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Answer</TableHead>
                  <TableHead className="w-24">Marks</TableHead>
                  <TableHead className="w-40">Wrong group? Move</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="whitespace-normal">
                      <p lang={m.language}>{m.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.studentId.slice(0, 10)} · {lang(m.language)} · similarity {m.similarity?.toFixed(2) ?? "–"}
                        {m.override && " · marked on its own"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Input
                        key={`${m.id}:${m.marks}`} type="number" min={0} max={maxMarks} step={0.5}
                        defaultValue={m.marks ?? ""} placeholder="–" aria-label={`Marks for answer by ${m.studentId}`}
                        onBlur={(e) => e.target.value !== "" && Number(e.target.value) !== m.marks &&
                          onAction({ action: "gradeOne", submissionId: m.id, marks: e.target.value }, "Mark saved")}
                      />
                    </TableCell>
                    <TableCell>
                      <NativeSelect
                        aria-label="Move to another group" value={group.id} disabled={busy}
                        onChange={(e) => onAction({ action: "move", submissionId: m.id, clusterId: Number(e.target.value) }, "Answer moved")}
                      >
                        {targets.map((t) => <NativeSelectOption key={t.id} value={t.id}>{t.name}</NativeSelectOption>)}
                      </NativeSelect>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CollapsibleContent>
        </Collapsible>
      </CardFooter>
    </Card>
  );
}
