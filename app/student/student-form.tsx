"use client";
import { CircleCheckIcon, ClipboardListIcon, SendIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ClickSpark from "@/components/reactbits/ClickSpark";
import { send } from "@/components/post";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Assessment = { id: number; title: string; questions: { id: number; promptText: string; maxMarks: number }[] };

export function StudentForm({ assessments }: { assessments: Assessment[] }) {
  const [selected, setSelected] = useState(String(assessments[0]?.id ?? ""));
  const [studentId, setStudentId] = useState("");
  const [language, setLanguage] = useState<"hi" | "mr">("hi");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ saved: number; skipped: number } | null>(null);

  // Remember the student ID on this device so it does not need retyping.
  useEffect(() => setStudentId(localStorage.getItem("parakh-student-id") ?? ""), []);

  const current = assessments.find((a) => String(a.id) === selected);
  if (!current)
    return (
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon"><ClipboardListIcon /></EmptyMedia>
          <EmptyTitle>No tests yet</EmptyTitle>
          <EmptyDescription>Your teacher has not created a test. Check back later.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );

  const answered = current.questions.filter((q) => answers[q.id]?.trim()).length;
  const total = current.questions.length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId.trim()) return toast.error("Please enter your student ID first.");
    setBusy(true);
    try {
      const filled = current!.questions.filter((q) => answers[q.id]?.trim()).map((q) => ({ questionId: q.id, answerText: answers[q.id] }));
      const result = await send("/api/submissions", { studentId, language, answers: filled });
      localStorage.setItem("parakh-student-id", studentId.trim());
      setDone(result);
      setAnswers({});
    } catch (err) {
      toast.error((err as Error).message);
    }
    setBusy(false);
  }

  if (done)
    return (
      <Empty className="mx-auto max-w-xl border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon"><CircleCheckIcon /></EmptyMedia>
          <EmptyTitle>Answers sent!</EmptyTitle>
          <EmptyDescription>
            {done.saved} answer{done.saved === 1 ? "" : "s"} saved for <b>{studentId}</b>. Your teacher will mark them.
            {done.skipped > 0 && ` ${done.skipped} answer(s) were already marked, so they were not changed.`}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={() => setDone(null)}>Answer another test</Button>
        </EmptyContent>
      </Empty>
    );

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Answer a test</h1>
        <p className="text-muted-foreground">Write in your own words. There is no time limit, and you can leave a question blank.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step 1 · About you</CardTitle>
          <CardDescription>Tell us who you are and which language you will write in.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="assessment">Test</FieldLabel>
              <Select value={selected} onValueChange={(v) => { setSelected(v); setAnswers({}); }}>
                <SelectTrigger id="assessment" className="w-full"><SelectValue placeholder="Choose a test" /></SelectTrigger>
                <SelectContent position="popper">
                  <SelectGroup>
                    {assessments.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.title}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="student-id">Student ID</FieldLabel>
              <Input id="student-id" required autoComplete="off" placeholder="e.g. STU1024" value={studentId} onChange={(e) => setStudentId(e.target.value)} />
              <FieldDescription>Use the same ID every time so your teacher can find your work.</FieldDescription>
            </Field>
            <Field>
              <FieldTitle id="language-label">Language</FieldTitle>
              <ToggleGroup
                type="single" variant="outline" spacing={2} aria-labelledby="language-label"
                value={language} onValueChange={(v) => v && setLanguage(v as "hi" | "mr")}
              >
                <ToggleGroupItem value="hi" lang="hi">हिन्दी · Hindi</ToggleGroupItem>
                <ToggleGroupItem value="mr" lang="mr">मराठी · Marathi</ToggleGroupItem>
              </ToggleGroup>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Step 2 · Your answers</CardTitle>
          <CardDescription>{answered} of {total} answered</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <Progress value={(answered / total) * 100} aria-label="Questions answered" />
          <FieldGroup>
            {current.questions.map((q, i) => (
              <Field key={q.id}>
                <FieldLabel htmlFor={`q${q.id}`} className="flex items-start gap-2 text-base">
                  <Badge variant={answers[q.id]?.trim() ? "default" : "outline"}>Q{i + 1}</Badge>
                  <span className="flex-1">{q.promptText}</span>
                  <span className="text-xs font-normal text-muted-foreground">{q.maxMarks} marks</span>
                </FieldLabel>
                <Textarea
                  id={`q${q.id}`} lang={language} rows={3} maxLength={2000}
                  placeholder={language === "hi" ? "यहाँ अपना उत्तर लिखें…" : "येथे तुमचे उत्तर लिहा…"}
                  value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                />
              </Field>
            ))}
          </FieldGroup>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {answered === 0 ? "Answer at least one question to send." : `Ready to send ${answered} answer${answered === 1 ? "" : "s"}.`}
          </p>
          <div className="w-fit">
            <ClickSpark sparkColor={["#6366f1", "#22d3ee"]} sparkCount={10}>
              <Button type="submit" size="lg" disabled={busy || answered === 0}>
                {busy ? <Spinner data-icon="inline-start" /> : <SendIcon data-icon="inline-start" />}
                {busy ? "Sending…" : "Send answers"}
              </Button>
            </ClickSpark>
          </div>
        </CardFooter>
      </Card>
    </form>
  );
}
