"use client";
import { ArrowLeftIcon, BookOpenCheckIcon, CheckIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { send } from "@/components/post";
import { PageTransition } from "@/components/site/page-transition";
import { PageTour } from "@/components/tour/tour";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { VoiceTextarea } from "@/components/voice/voice-textarea";
import { LANG_INFO, LANGS, type Lang, type Translations } from "@/lib/languages";
import type { Paper } from "@/lib/papers";

type Draft = { key: number; prompts: Translations; tab: Lang; referenceAnswer: string; rubric: string; maxMarks: string };
const blank = (key: number): Draft => ({ key, prompts: {}, tab: "hi", referenceAnswer: "", rubric: "", maxMarks: "2" });

const PLACEHOLDER: Record<Lang, string> = {
  hi: "प्रश्न लिखें",
  mr: "प्रश्न लिहा",
  en: "Enter a question",
};

const TOUR = [
  { title: "Create a test", body: "A test is a few questions, each with a reference answer. Students see the questions; only you see the reference answers." },
  { target: "papers", title: "Start from a ready-made paper", body: "Pick one of the Class 8 science papers. Every question is already written in Hindi, Marathi and English. You can edit anything before saving." },
  { target: "details", title: "Name the test", body: "Students pick the test by this name, so make it easy to recognise." },
  { target: "q-languages", title: "Question languages", body: "Write at least one version. Switch languages to add another. A tick shows which versions are ready." },
  { target: "q-model", title: "The reference answer", body: "You can compare responses with this answer during review. Keep it short and to the point." },
  { target: "q-mic", title: "Dictate instead of typing", body: "Tap the mic in any box and speak. The microphone uses the selected language." },
  { target: "create", title: "Save the test", body: "Once saved, students can answer it straight away from the Student page." },
];

export default function NewAssessment({ papers }: { papers: Paper[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Science");
  const [items, setItems] = useState<Draft[]>(() => [blank(0)]);
  const nextKey = useRef(1);
  const [busy, setBusy] = useState(false);
  const [paperOpen, setPaperOpen] = useState(false);
  const update = (key: number, patch: Partial<Draft>) => setItems((all) => all.map((q) => (q.key === key ? { ...q, ...patch } : q)));

  function loadPaper(p: Paper) {
    setTitle(p.title);
    setSubject(p.subject);
    setItems(p.questions.map((q) => ({
      key: nextKey.current++, prompts: { ...q.prompt }, tab: "hi",
      referenceAnswer: q.referenceAnswer, rubric: q.rubric, maxMarks: String(q.maxMarks),
    })));
    setPaperOpen(false);
    toast.success("Paper loaded. Review before saving.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const missing = items.findIndex((q) => !LANGS.some((l) => q.prompts[l]?.trim()));
    if (missing >= 0) return toast.error(`Question ${missing + 1} needs its text in at least one language.`);
    setBusy(true);
    try {
      const { id } = await send("/api/assessments", {
        title, subject,
        questions: items.map((q) => ({ translations: q.prompts, referenceAnswer: q.referenceAnswer, rubric: q.rubric, maxMarks: q.maxMarks })),
      });
      toast.success("Test created. Students can answer it now.");
      router.push(`/faculty/dashboard/${id}`, { transitionTypes: ["nav-forward"] });
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  const fullyTranslated = items.filter((q) => LANGS.every((l) => q.prompts[l]?.trim())).length;

  return (
    <PageTransition>
      <PageTour id="create-test" steps={papers.length ? TOUR : TOUR.filter(step => step.target !== "papers")} />
      <form onSubmit={submit} className="mx-auto flex max-w-4xl flex-col gap-5 pb-32">
        <Button asChild variant="link" className="self-start px-0">
          <Link href="/faculty" transitionTypes={["nav-back"]}><ArrowLeftIcon data-icon="inline-start" />Teacher desk</Link>
        </Button>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-md flex-col gap-1">
            <h1 className="text-3xl font-semibold tracking-tight">Create a test</h1>
            <p className="text-muted-foreground">Use Hindi, Marathi or English for each question.</p>
          </div>
          {papers.length > 0 && <Dialog open={paperOpen} onOpenChange={setPaperOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" data-tour="papers"><BookOpenCheckIcon data-icon="inline-start" />Use a ready-made paper</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Ready-made question papers</DialogTitle>
                <DialogDescription>
                  Each paper includes Hindi, Marathi and English questions, reference answers and marking notes. Choosing one replaces this draft.
                </DialogDescription>
              </DialogHeader>
              <ul className="grid gap-3 sm:grid-cols-2">
                {papers.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button" onClick={() => loadPaper(p)}
                      className="flex h-full w-full flex-col gap-2 rounded-xl border p-4 text-left transition hover:border-primary hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className="font-semibold">{p.title}</span>
                      <span className="text-sm text-muted-foreground">{p.blurb}</span>
                      <span className="mt-auto text-sm font-medium text-primary">
                        {p.questions.length} questions · {p.questions.reduce((s, q) => s + q.maxMarks, 0)} marks
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>}
        </div>

        <Card data-tour="details">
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

        {items.map((q, i) => {
          const first = i === 0;
          return (
            <Card key={q.key}>
              <CardHeader>
                <CardTitle className="text-lg text-primary">Question {i + 1}</CardTitle>
                <CardDescription>
                  {LANGS.filter((l) => q.prompts[l]?.trim()).map((l) => LANG_INFO[l].name).join(" · ") || "Not written yet"}
                </CardDescription>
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
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <FieldLabel htmlFor={`p${q.key}`}>Question</FieldLabel>
                      <ToggleGroup type="single" variant="outline" spacing={0} value={q.tab} onValueChange={(v) => v && update(q.key, { tab: v as Lang })}
                        aria-label={`Language for question ${i + 1}`} data-tour={first ? "q-languages" : undefined}>
                          {LANGS.map((l) => (
                            <ToggleGroupItem key={l} value={l} lang={l} className="gap-1 px-2">
                              {LANG_INFO[l].native}
                              {q.prompts[l]?.trim() && <CheckIcon aria-label="written" className="text-emerald-600" />}
                            </ToggleGroupItem>
                          ))}
                      </ToggleGroup>
                    </div>
                    <div data-tour={first ? "q-mic" : undefined}>
                      <VoiceTextarea
                        id={`p${q.key}`} rows={2} lang={q.tab} placeholder={PLACEHOLDER[q.tab]}
                        value={q.prompts[q.tab] ?? ""}
                        onValueChange={(v) => setItems((all) => all.map((x) => (x.key === q.key ? { ...x, prompts: { ...x.prompts, [x.tab]: v } } : x)))}
                      />
                    </div>
                    <FieldDescription>
                      Writing in {LANG_INFO[q.tab].name}. Switch languages to add another version.
                    </FieldDescription>
                  </Field>
                  <Field data-tour={first ? "q-model" : undefined}>
                    <FieldLabel htmlFor={`r${q.key}`}>Reference answer</FieldLabel>
                    <VoiceTextarea
                      id={`r${q.key}`} required rows={2} lang={q.tab} placeholder="Enter a reference answer"
                      value={q.referenceAnswer} onValueChange={(v) => update(q.key, { referenceAnswer: v })}
                    />
                    <FieldDescription>Only teachers see this. Use any one language.</FieldDescription>
                  </Field>
                  <div className="grid items-start gap-4 sm:grid-cols-[1fr_9rem]">
                    <Field>
                      <FieldLabel htmlFor={`b${q.key}`}>Marking notes (optional)</FieldLabel>
                      <VoiceTextarea
                        id={`b${q.key}`} rows={2} lang={q.tab} placeholder="e.g. 1 mark for the answer, 1 for the explanation"
                        value={q.rubric} onValueChange={(v) => update(q.key, { rubric: v })}
                      />
                      <FieldDescription>Shown to you while marking, as a reminder.</FieldDescription>
                    </Field>
                    <Field className="max-w-40">
                      <FieldLabel htmlFor={`m${q.key}`}>Maximum marks</FieldLabel>
                      <Input id={`m${q.key}`} type="number" min={1} max={100} required value={q.maxMarks} onChange={(e) => update(q.key, { maxMarks: e.target.value })} />
                    </Field>
                  </div>
                </FieldGroup>
              </CardContent>
            </Card>
          );
        })}

        <Button type="button" variant="outline" className="self-start" onClick={() => setItems([...items, blank(nextKey.current++)])}>
          <PlusIcon data-icon="inline-start" />Add another question
        </Button>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3">
            <p className="text-xs text-muted-foreground sm:text-sm">
              {items.length} question{items.length === 1 ? "" : "s"} · {items.reduce((s, q) => s + (Number(q.maxMarks) || 0), 0)} marks ·{" "}
              {fullyTranslated}/{items.length} in all 3 languages
            </p>
            <Button type="submit" size="lg" disabled={busy} data-tour="create">
              {busy && <Spinner data-icon="inline-start" />}
              {busy ? "Saving…" : "Create test"}
            </Button>
          </div>
        </div>
      </form>
    </PageTransition>
  );
}
