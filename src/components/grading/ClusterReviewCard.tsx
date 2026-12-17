"use client";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import type { Answer, Group } from "@/app/faculty/dashboard/[id]/types";
import { MATCH, type MatchKind } from "@/components/site/match";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { LANG_INFO, languageSummary, type Lang } from "@/lib/languages";
import { cn } from "@/lib/utils";

export type Action =
  | { action: "gradeCluster"; clusterId: number; marks: string }
  | { action: "gradeOne"; submissionId: number; marks: string }
  | { action: "move"; submissionId: number; clusterId: number };

const lang = (l: Lang) => LANG_INFO[l].name;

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

  return (
    <Card
      id={`group-${group.id}`} tabIndex={-1} role="region" aria-label={name}
      onPointerEnter={() => onHover(group.id)}
      onPointerLeave={() => onHover(null)}
      className={cn("scroll-mt-2 transition-shadow", active && "ring-2 ring-ring")}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4">
        <h3 className="text-base font-semibold">{name}</h3>
        <span className="text-muted-foreground">{members.length} answer{members.length === 1 ? "" : "s"} · {languageSummary(members)}</span>
        <span className="inline-flex items-center gap-2" title={meta.help}>
          <span className="size-2.5 rounded-sm" style={{ background: meta.color }} />
          {meta.title}
        </span>
        <span className={cn("flex items-center gap-1 font-medium sm:ml-auto", done ? "text-emerald-800" : "text-muted-foreground")}>
          {done && <CheckIcon className="size-4" aria-hidden="true" />}
          {done ? (common != null ? `Marked · ${common} / ${maxMarks}` : "Marked") :
            marked.length ? `${marked.length} of ${members.length} marked` : "To mark"}
        </span>
      </div>

      {group.isNoise ? (
        <CardContent>{meta.help}</CardContent>
      ) : (
        <CardContent className="grid gap-4 md:grid-cols-[minmax(0,1fr)_20rem] md:gap-8">
          {example && (
            <figure>
              <figcaption className="mb-1 text-sm text-muted-foreground">Representative answer · {lang(example.language)}</figcaption>
              <blockquote lang={example.language} className="text-lg leading-relaxed whitespace-pre-wrap">{example.text}</blockquote>
            </figure>
          )}
          <form
            className="flex min-w-0 flex-col gap-3 md:border-l md:pl-5"
            onSubmit={(e) => {
              e.preventDefault();
              onAction({ action: "gradeCluster", clusterId: group.id, marks }, `Gave ${marks} marks to ${name}`);
            }}
          >
            <Field>
              <FieldLabel htmlFor={quick ? undefined : `marks-${group.id}`} id={`marks-label-${group.id}`}>
                Group marks out of {maxMarks}
              </FieldLabel>
              {quick ? (
                <ToggleGroup
                  type="single" variant="outline" spacing={2} className="flex-wrap" aria-labelledby={`marks-label-${group.id}`}
                  value={marks} onValueChange={(v) => v && setMarks(v)}
                >
                  {Array.from({ length: maxMarks + 1 }, (_, m) => (
                    <ToggleGroupItem key={m} value={String(m)} className="min-w-10">{m}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              ) : (
                <Input id={`marks-${group.id}`} type="number" min={0} max={maxMarks} step={0.5} className="max-w-32" value={marks} onChange={(e) => setMarks(e.target.value)} />
              )}
              <FieldDescription>
                Individual marks are preserved.
                {group.suggestedMarks !== null && !marks && (
                  <> You gave <Button type="button" variant="link" className="h-auto p-0" onClick={() => setMarks(String(group.suggestedMarks))}>{group.suggestedMarks} marks</Button> to similar answers before.</>
                )}
              </FieldDescription>
            </Field>
            <Button type="submit" disabled={busy || marks === ""} className="self-start">
              {marks === "" ? "Apply group marks" : `Apply ${marks} to group`}
            </Button>
          </form>
        </CardContent>
      )}

      <CardFooter className="flex-col items-stretch bg-transparent py-2">
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="self-start">
              <ChevronDownIcon data-icon="inline-start" className={cn("transition-transform", open && "rotate-180")} />
              {open ? "Hide answers" : `Review answers (${members.length})`}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Table className="review-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Answer</TableHead>
                  <TableHead className="w-24">Marks</TableHead>
                  <TableHead className="w-40">Move to group</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="whitespace-normal">
                      <p lang={m.language} className="text-base leading-relaxed whitespace-pre-wrap">{m.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.studentId.slice(0, 10)} · {lang(m.language)} · Reference similarity {m.similarity?.toFixed(2) ?? "–"}
                        {m.override ? <strong className="text-primary"> · Individual mark</strong> : m.verified ? " · Group mark" : " · To mark"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <span className="mb-1 block text-xs sm:hidden">Marks</span>
                      <Input
                        key={`${m.id}:${m.marks}`} type="number" min={0} max={maxMarks} step={0.5}
                        defaultValue={m.marks ?? ""} placeholder="–" aria-label={`Marks for answer by ${m.studentId}`}
                        onBlur={(e) => e.target.value !== "" && Number(e.target.value) !== m.marks &&
                          onAction({ action: "gradeOne", submissionId: m.id, marks: e.target.value }, "Mark saved")}
                      />
                    </TableCell>
                    <TableCell>
                      <span className="mb-1 block text-xs sm:hidden">Move to group</span>
                      <NativeSelect
                        aria-label={`Move answer by ${m.studentId} to another group`} value={group.id} disabled={busy}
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
