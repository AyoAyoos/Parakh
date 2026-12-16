"use client";
import { ArrowLeftIcon, BookOpenCheckIcon, CheckIcon, LanguagesIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { send } from "@/components/post";
import { PageTransition } from "@/components/site/page-transition";
import { PageTour } from "@/components/tour/tour";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VoiceTextarea } from "@/components/voice/voice-textarea";
import { LANG_INFO, LANGS, type Lang, type Translations } from "@/lib/languages";
import { PAPERS, type Paper } from "@/lib/papers";

type Draft = { key: number; prompts: Translations; tab: Lang; referenceAnswer: string; rubric: string; maxMarks: string };
const blank = (key: number): Draft => ({ key, prompts: {}, tab: "hi", referenceAnswer: "", rubric: "", maxMarks: "2" });

const PLACEHOLDER: Record<Lang, string> = {
  hi: "कीड़ों की आंखों को संयुक्त आंखें क्यों कहा जाता है?",
  mr: "कीटकांच्या डोळ्यांना संयुक्त डोळे का म्हणतात?",
  en: "Why are the eyes of insects called compound eyes?",
};

const TOUR = [
  { title: "Create a test", body: "A test is a few questions, each with a model answer. Students see the questions; only you see the model answers." },
  { target: "papers", title: "Start from a ready-made paper", body: "Pick one of the Class 8 science papers. Every question is already written in Hindi, Marathi and English. You can edit anything before saving." },
  { target: "details", title: "Name the test", body: "Students pick the test by this name, so make it easy to recognise." },
  { target: "q-languages", title: "Write the question in more than one language", body: "Use these tabs to add the same question in Hindi, Marathi and English. A tick shows which ones are done. Students can switch between them. One language is enough if you are short on time." },
  { target: "q-model", title: "The model answer", body: "Answers are grouped by how close they are in meaning to this, in any language. Keep it short and to the point." },
  { target: "q-mic", title: "Dictate instead of typing", body: "Tap the mic in any box and speak. The language follows the tab you have open." },
  { target: "create", title: "Save the test", body: "Once saved, students can answer it straight away from the “I’m a student” page." },
];

export default function NewAssessment() {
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
    toast.success(`Loaded “${p.title}”. Check it over, then save.`);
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
      <PageTour id="create-test" steps={TOUR} />
      <form onSubmit={submit} className="mx-auto flex max-w-3xl flex-col gap-6 pb-24">
        <Button asChild variant="ghost" className="self-start">
          <Link href="/faculty" transitionTypes={["nav-back"]}><ArrowLeftIcon data-icon="inline-start" />Teacher desk</Link>
        </Button>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold tracking-tight">Create a test</h1>
            <p className="text-muted-foreground">Write each question in Hindi, Marathi or English (or all three). Students never see your model answers.</p>
          </div>
          <Dialog open={paperOpen} onOpenChange={setPaperOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" data-tour="papers"><BookOpenCheckIcon data-icon="inline-start" />Use a ready-made paper</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Ready-made question papers</DialogTitle>
                <DialogDescription>
                  Five questions each, written in Hindi, Marathi and English, with model answers and marking notes. Loading one replaces what is on this page.
                </DialogDescription>
              </DialogHeader>
              <ul className="grid gap-3 sm:grid-cols-2">
                {PAPERS.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button" onClick={() => loadPaper(p)}
                      className="flex h-full w-full flex-col gap-2 rounded-xl border p-4 text-left transition hover:border-primary hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className="font-semibold">{p.title}</span>
                      <span className="text-sm text-muted-foreground">{p.blurb}</span>
                      <span className="mt-auto flex flex-wrap gap-1">
                        <Badge variant="secondary">{p.questions.length} questions</Badge>
                        <Badge variant="outline">{p.questions.reduce((s, q) => s + q.maxMarks, 0)} marks</Badge>
                        <Badge variant="outline"><LanguagesIcon data-icon="inline-start" />हिं · मरा · EN</Badge>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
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
                <CardTitle>Question {i + 1}</CardTitle>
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
                      <Tabs value={q.tab} onValueChange={(v) => update(q.key, { tab: v as Lang })}>
                        <TabsList aria-label={`Language for question ${i + 1}`} data-tour={first ? "q-languages" : undefined}>
                          {LANGS.map((l) => (
                            <TabsTrigger key={l} value={l} lang={l} className="gap-1">
                              {LANG_INFO[l].native}
                              {q.prompts[l]?.trim() && <CheckIcon aria-label="written" className="text-emerald-600" />}
                            </TabsTrigger>
                          ))}
                        </TabsList>
                      </Tabs>
                    </div>
                    <div data-tour={first ? "q-mic" : undefined}>
                      <VoiceTextarea
                        id={`p${q.key}`} rows={2} lang={q.tab} placeholder={PLACEHOLDER[q.tab]}
                        value={q.prompts[q.tab] ?? ""}
                        onValueChange={(v) => setItems((all) => all.map((x) => (x.key === q.key ? { ...x, prompts: { ...x.prompts, [x.tab]: v } } : x)))}
                      />
                    </div>
                    <FieldDescription>
                      Writing in {LANG_INFO[q.tab].name}. Switch tabs to add the other languages; students choose which one to read.
                    </FieldDescription>
                  </Field>
                  <Field data-tour={first ? "q-model" : undefined}>
                    <FieldLabel htmlFor={`r${q.key}`}>Model answer</FieldLabel>
                    <VoiceTextarea
                      id={`r${q.key}`} required rows={2} lang={q.tab} placeholder="उनकी आंखों में हजारों लेंस होते हैं"
                      value={q.referenceAnswer} onValueChange={(v) => update(q.key, { referenceAnswer: v })}
                    />
                    <FieldDescription>Hidden from students. Any one language is fine: answers are matched by meaning.</FieldDescription>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`b${q.key}`}>Marking notes (optional)</FieldLabel>
                    <VoiceTextarea
                      id={`b${q.key}`} rows={2} lang={q.tab} placeholder="e.g. 1 mark for “many lenses”, 1 mark for “thousands”"
                      value={q.rubric} onValueChange={(v) => update(q.key, { rubric: v })}
                    />
                    <FieldDescription>Shown to you while marking, as a reminder.</FieldDescription>
                  </Field>
                  <Field className="max-w-40">
                    <FieldLabel htmlFor={`m${q.key}`}>Marks</FieldLabel>
                    <Input id={`m${q.key}`} type="number" min={1} max={100} required value={q.maxMarks} onChange={(e) => update(q.key, { maxMarks: e.target.value })} />
                  </Field>
                </FieldGroup>
              </CardContent>
            </Card>
          );
        })}

        <Button type="button" variant="outline" className="self-start" onClick={() => setItems([...items, blank(nextKey.current++)])}>
          <PlusIcon data-icon="inline-start" />Add another question
        </Button>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/85 backdrop-blur">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="text-sm text-muted-foreground">
              {items.length} question{items.length === 1 ? "" : "s"} · {items.reduce((s, q) => s + (Number(q.maxMarks) || 0), 0)} marks ·{" "}
              {fullyTranslated}/{items.length} in all three languages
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
