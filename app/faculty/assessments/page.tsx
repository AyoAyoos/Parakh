"use client";
import { ArrowLeftIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { send } from "@/components/post";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

type Draft = { key: number; promptText: string; referenceAnswer: string; rubric: string; maxMarks: string };
const blank = (key: number): Draft => ({ key, promptText: "", referenceAnswer: "", rubric: "", maxMarks: "2" });

export default function NewAssessment() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Science");
  const [items, setItems] = useState<Draft[]>(() => [blank(0)]);
  const nextKey = useRef(1);
  const [busy, setBusy] = useState(false);
  const update = (key: number, field: keyof Draft, value: string) =>
    setItems(items.map((q) => (q.key === key ? { ...q, [field]: value } : q)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { id } = await send("/api/assessments", { title, subject, questions: items });
      toast.success("Test created. Students can answer it now.");
      router.push(`/faculty/dashboard/${id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-3xl flex-col gap-6">
      <Button asChild variant="ghost" className="self-start">
        <Link href="/faculty"><ArrowLeftIcon data-icon="inline-start" />Teacher desk</Link>
      </Button>
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Create a test</h1>
        <p className="text-muted-foreground">Questions can be in Hindi or Marathi. Students never see your model answers.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Test details</CardTitle></CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Field>
              <FieldLabel htmlFor="title">Test name</FieldLabel>
              <Input id="title" required maxLength={200} placeholder="e.g. Class 8 · Light and vision" value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="subject">Subject</FieldLabel>
              <Input id="subject" required maxLength={100} value={subject} onChange={(e) => setSubject(e.target.value)} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      {items.map((q, i) => (
        <Card key={q.key}>
          <CardHeader>
            <CardTitle>Question {i + 1}</CardTitle>
            <CardDescription>Answers are compared with your model answer to sort them into groups.</CardDescription>
            {items.length > 1 && (
              <CardAction>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove question ${i + 1}`} onClick={() => setItems(items.filter((x) => x.key !== q.key))}>
                  <Trash2Icon />
                </Button>
              </CardAction>
            )}
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor={`p${q.key}`}>Question</FieldLabel>
                <Textarea id={`p${q.key}`} required rows={2} placeholder="कीड़ों की आंखों को संयुक्त आंखें क्यों कहा जाता है?" value={q.promptText} onChange={(e) => update(q.key, "promptText", e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor={`r${q.key}`}>Model answer</FieldLabel>
                <Textarea id={`r${q.key}`} required rows={2} placeholder="उनकी आंखों में हजारों लेंस होते हैं" value={q.referenceAnswer} onChange={(e) => update(q.key, "referenceAnswer", e.target.value)} />
                <FieldDescription>Hidden from students. Keep it short and to the point.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor={`b${q.key}`}>Marking notes (optional)</FieldLabel>
                <Textarea id={`b${q.key}`} rows={2} placeholder="e.g. 1 mark for “many lenses”, 1 mark for “thousands”" value={q.rubric} onChange={(e) => update(q.key, "rubric", e.target.value)} />
                <FieldDescription>Shown to you while marking, as a reminder.</FieldDescription>
              </Field>
              <Field className="max-w-40">
                <FieldLabel htmlFor={`m${q.key}`}>Marks</FieldLabel>
                <Input id={`m${q.key}`} type="number" min={1} max={100} required value={q.maxMarks} onChange={(e) => update(q.key, "maxMarks", e.target.value)} />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      ))}

      <div className="flex flex-wrap justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => setItems([...items, blank(nextKey.current++)])}>
          <PlusIcon data-icon="inline-start" />Add another question
        </Button>
        <Button type="submit" size="lg" disabled={busy}>
          {busy && <Spinner data-icon="inline-start" />}
          {busy ? "Saving…" : `Create test with ${items.length} question${items.length === 1 ? "" : "s"}`}
        </Button>
      </div>
    </form>
  );
}
