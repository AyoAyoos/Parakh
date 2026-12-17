"use client";
import { CheckIcon, ClipboardListIcon, InfoIcon, MicIcon, PencilIcon, SendIcon, UserIcon } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import Stepper, { Step } from "@/components/reactbits/Stepper";
import { send } from "@/components/post";
import { PageTour, type TourStep } from "@/components/tour/tour";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { appendSpoken, VoiceInput } from "@/components/voice/voice-input";
import { LANG_INFO, LANGS, promptIn, STUDENT_TEXT, type Lang, type Translations } from "@/lib/languages";
import { cn } from "@/lib/utils";

type Question = { id: number; promptText: string; translations: Translations | null; maxMarks: number };
type Assessment = { id: number; title: string; subject: string; questions: Question[] };

const ACCENT = "#1e40af";
const draftKey = (id: number) => `parakh-draft-${id}`;

function LanguageSwitch({ value, onChange }: { value: Lang; onChange: (l: Lang) => void }) {
  return (
    <RadioGroup.Root aria-label={STUDENT_TEXT[value].showIn} data-tour="language" value={value}
      onValueChange={(v) => onChange(v as Lang)} className="inline-flex gap-1 rounded-lg border bg-card p-1">
      {LANGS.map((l) => (
        <RadioGroup.Item key={l} value={l} lang={l}
          className="min-h-10 rounded-md px-4 text-base font-medium transition-colors hover:bg-muted data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground">
          {LANG_INFO[l].native}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

const TOUR: Record<Lang, TourStep[]> = {
  hi: [
    { title: "स्वागत है!", body: "यहाँ आप अपने टेस्ट के उत्तर लिखते हैं। चलिए 30 सेकंड में देख लेते हैं कि कैसे।" },
    { target: "language", title: "अपनी भाषा चुनें", body: "हिन्दी, मराठी या English। प्रश्न तुरंत इसी भाषा में बदल जाएंगे, और आप इसी भाषा में लिखेंगे या बोलेंगे।" },
    { target: "tests", title: "टेस्ट चुनें", body: "जो टेस्ट आपके शिक्षक ने दिया है, उस पर टैप करें।" },
    { target: "student-id", title: "आपका आईडी", body: "हर बार वही आईडी लिखें ताकि शिक्षक आपके उत्तर पहचान सकें।" },
    { title: "बोलकर भी लिख सकते हैं", body: "हर प्रश्न पर माइक बटन है। टैप करें, बोलें, और आपके शब्द अपने-आप लिख जाएंगे। फिर से टैप करके रोकें।" },
    { title: "आखिर में भेजें", body: "आखिरी पेज पर सारे उत्तर देख लें और भेज दें। कोई समय सीमा नहीं है!" },
  ],
  mr: [
    { title: "स्वागत आहे!", body: "इथे तुम्ही तुमच्या टेस्टची उत्तरे लिहिता. चला 30 सेकंदात पाहूया कसे." },
    { target: "language", title: "तुमची भाषा निवडा", body: "हिन्दी, मराठी किंवा English. प्रश्न लगेच याच भाषेत बदलतील, आणि तुम्ही याच भाषेत लिहाल किंवा बोलाल." },
    { target: "tests", title: "टेस्ट निवडा", body: "तुमच्या शिक्षकांनी दिलेल्या टेस्टवर टॅप करा." },
    { target: "student-id", title: "तुमचा आयडी", body: "प्रत्येक वेळी तोच आयडी लिहा म्हणजे शिक्षक तुमची उत्तरे ओळखू शकतील." },
    { title: "बोलूनही लिहू शकता", body: "प्रत्येक प्रश्नावर माइक बटण आहे. टॅप करा, बोला, आणि तुमचे शब्द आपोआप लिहिले जातील. थांबवण्यासाठी पुन्हा टॅप करा." },
    { title: "शेवटी पाठवा", body: "शेवटच्या पानावर सर्व उत्तरे पाहा आणि पाठवा. वेळेचे बंधन नाही!" },
  ],
  en: [
    { title: "Welcome!", body: "This is where you answer your tests. Let's take a 30-second look at how." },
    { target: "language", title: "Pick your language", body: "Hindi, Marathi or English. The questions switch to that language right away, and you write or speak in it." },
    { target: "tests", title: "Choose your test", body: "Tap the test your teacher gave you." },
    { target: "student-id", title: "Your ID", body: "Use the same ID every time so your teacher can find your answers." },
    { title: "You can speak, too", body: "Every question has a mic button. Tap it, speak, and your words are typed for you. Tap again to stop." },
    { title: "Send at the end", body: "The last page shows all your answers so you can check them and send. There is no time limit!" },
  ],
};
const TOUR_LABELS: Record<Lang, { next: string; back: string; done: string; skip: string; of: string }> = {
  hi: { next: "आगे", back: "पीछे", done: "समझ गया!", skip: "छोड़ें", of: "/" },
  mr: { next: "पुढे", back: "मागे", done: "समजले!", skip: "वगळा", of: "/" },
  en: { next: "Next", back: "Back", done: "Got it!", skip: "Skip", of: "of" },
};

export function StudentForm({ assessments }: { assessments: Assessment[] }) {
  const [selected, setSelected] = useState<number | null>(assessments[0]?.id ?? null);
  const [studentId, setStudentId] = useState("");
  const [lang, setLang] = useState<Lang>("hi");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [hearing, setHearing] = useState<Record<number, string>>({});
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ saved: number; skipped: number } | null>(null);
  const T = STUDENT_TEXT[lang];

  // Remember the student's ID and language on this device, and keep unsent answers as a draft.
  useEffect(() => {
    setStudentId(localStorage.getItem("parakh-student-id") ?? "");
    const saved = localStorage.getItem("parakh-lang");
    if (saved === "hi" || saved === "mr" || saved === "en") setLang(saved);
  }, []);
  useEffect(() => {
    if (selected === null) return;
    try { setAnswers(JSON.parse(localStorage.getItem(draftKey(selected)) ?? "{}")); } catch { setAnswers({}); }
  }, [selected]);
  useEffect(() => {
    if (selected !== null && Object.keys(answers).length) localStorage.setItem(draftKey(selected), JSON.stringify(answers));
  }, [answers, selected]);

  const changeLang = (l: Lang) => { setLang(l); localStorage.setItem("parakh-lang", l); };
  const current = assessments.find((a) => a.id === selected);

  if (!current)
    return (
      <Empty className="mx-auto max-w-xl border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon"><ClipboardListIcon /></EmptyMedia>
          <EmptyTitle>{T.noTests}</EmptyTitle>
          <EmptyDescription>{T.noTestsText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );

  const qs = current.questions;
  const answered = qs.filter((q) => answers[q.id]?.trim()).length;
  const reviewStep = qs.length + 2;

  async function submit() {
    if (!studentId.trim()) { setStep(1); return toast.error(T.needId); }
    if (!answered) return;
    setBusy(true);
    try {
      const filled = qs.filter((q) => answers[q.id]?.trim()).map((q) => ({ questionId: q.id, answerText: answers[q.id] }));
      const result = await send("/api/submissions", { studentId, language: lang, answers: filled });
      localStorage.setItem("parakh-student-id", studentId.trim());
      localStorage.removeItem(draftKey(current!.id));
      setDone(result);
      setAnswers({});
      setStep(1);
    } catch (err) {
      toast.error((err as Error).message);
    }
    setBusy(false);
  }

  if (done)
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-10 text-center" lang={lang} aria-live="polite">
        <CheckIcon className="size-12 text-emerald-700" aria-hidden="true" />
        <h1 className="text-3xl font-semibold">{T.sent}</h1>
        <p className="text-lg text-muted-foreground" lang={lang}>
          {T.sentText} ({done.saved} · <b className="text-foreground">{studentId}</b>)
          {done.skipped > 0 && ` · ${done.skipped} already marked, not changed.`}
        </p>
        <Button size="lg" className="px-6" onClick={() => setDone(null)}>{T.again}</Button>
      </div>
    );

  const idMissing = step === 1 && !studentId.trim();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5" lang={lang}>
      <PageTour id="student" steps={TOUR[lang]} labels={TOUR_LABELS[lang]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold sm:text-3xl" lang={step === 1 ? lang : "en"}>
            {step === 1 ? T.who : current.title}
          </h1>
          {answered > 0 && <p className="text-sm text-muted-foreground" role="status">
            {answered}/{qs.length} {T.answered} · {lang === "hi" ? "इस डिवाइस पर ड्राफ़्ट" : lang === "mr" ? "या डिव्हाइसवर मसुदा" : "Draft on this device"}
          </p>}
        </div>
        <LanguageSwitch value={lang} onChange={changeLang} />
      </div>

      <Stepper
        step={step}
        onStepChange={setStep}
        onFinalStepCompleted={submit}
        linear
        theme="light"
        accentColor={ACCENT}
        width="100%"
        radius={12}
        frame={false}
        transition="fade"
        className="border bg-card p-4 sm:p-6"
        stepContainerClassName="student-steps"
        footerClassName="student-actions"
        backButtonText={T.back}
        nextButtonText={T.next}
        completeButtonText={busy ? T.sending : T.send}
        nextButtonProps={{ disabled: busy || idMissing || (step === reviewStep && !answered), "aria-describedby": idMissing ? "id-hint" : undefined }}
      >
        <Step icon={<UserIcon aria-hidden="true" className="size-4" />}>
          <div className="flex flex-col gap-6 py-2">
            <div className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold">{T.pickTest}</h2>
              <RadioGroup.Root aria-label={T.test} data-tour="tests" value={String(selected)}
                onValueChange={(v) => setSelected(Number(v))} className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                {assessments.map((a) => (
                  <RadioGroup.Item key={a.id} value={String(a.id)}
                    className="flex min-w-0 items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary data-[state=checked]:border-primary data-[state=checked]:bg-accent">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full border border-input bg-card">
                      <RadioGroup.Indicator className="size-3 rounded-full bg-primary" />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium" lang="en">{a.title}</span>
                      <span className="text-sm text-muted-foreground">{a.questions.length} {lang === "en" ? (a.questions.length === 1 ? "question" : "questions") : T.question}</span>
                    </span>
                  </RadioGroup.Item>
                ))}
              </RadioGroup.Root>
            </div>
            <Field data-tour="student-id">
              <FieldLabel htmlFor="student-id" className="text-base">{T.idLabel}</FieldLabel>
              <Input
                id="student-id" required autoComplete="off" placeholder="STU1024" aria-describedby="id-hint" className="h-12 text-lg md:text-base"
                value={studentId} onChange={(e) => setStudentId(e.target.value)}
              />
              <FieldDescription id="id-hint">{idMissing ? T.needId : T.idHint}</FieldDescription>
            </Field>
          </div>
        </Step>

        {qs.map((q, i) => {
          const prompt = promptIn(q, lang);
          const value = answers[q.id] ?? "";
          const live = hearing[q.id];
          return (
            <Step key={q.id} icon={<span>{i + 1}</span>}>
              <div className="flex flex-col gap-4 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-primary">{T.question} {i + 1} / {qs.length}</span>
                  <span className="ml-auto text-sm text-muted-foreground">{q.maxMarks} {T.marks}</span>
                </div>
                <h2 lang={prompt.translated ? lang : undefined} className="text-xl leading-relaxed font-semibold sm:text-2xl">
                  {prompt.text}
                </h2>
                {!prompt.translated && <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><InfoIcon aria-hidden="true" className="size-4" />{T.onlyOne}</p>}
                <div className="relative">
                  <Textarea
                    aria-label={`${T.question} ${i + 1}`} rows={5} maxLength={2000} lang={lang}
                    className="min-h-48 resize-y p-4 pb-16 text-lg"
                    placeholder={LANG_INFO[lang].placeholder}
                    value={value} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  />
                  <div className="absolute right-3 bottom-3 flex items-center gap-2">
                    <VoiceInput
                      lang={lang} accent={ACCENT} size={44} label={T.speak}
                      onInterim={(t) => setHearing((h) => ({ ...h, [q.id]: t }))}
                      onText={(t) => setAnswers((a) => ({ ...a, [q.id]: appendSpoken(a[q.id] ?? "", t) }))}
                    />
                  </div>
                </div>
                <div className="flex min-h-6 items-center justify-between gap-3 text-sm text-muted-foreground">
                  {live ? (
                    <span className="flex items-center gap-2 italic">
                      <span className="size-2 animate-pulse rounded-full bg-red-500" aria-hidden="true" />{T.listening} “{live}”
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5"><MicIcon aria-hidden="true" className="size-4" />{T.speak}</span>
                  )}
                  <span className="shrink-0 tabular-nums">{value.length} / 2000</span>
                </div>
              </div>
            </Step>
          );
        })}

        <Step icon={<SendIcon aria-hidden="true" className="size-4" />}>
          <div className="flex flex-col gap-4 py-2">
            <div>
              <h2 className="text-2xl font-bold">{T.review}</h2>
              <p className="text-muted-foreground">{T.reviewHint} ({answered}/{qs.length} {T.answered})</p>
            </div>
            <ol className="flex flex-col gap-2">
              {qs.map((q, i) => {
                const a = answers[q.id]?.trim();
                return (
                  <li key={q.id} className={cn("flex items-start gap-3 border-b py-4", a ? "bg-card" : "border-dashed")}>
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold", a ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="text-sm text-muted-foreground">{promptIn(q, lang).text}</p>
                      <p className={cn("whitespace-pre-wrap", !a && "text-muted-foreground italic")}>{a || T.empty}</p>
                    </div>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`${T.question} ${i + 1}`} onClick={() => setStep(i + 2)}>
                      <PencilIcon />
                    </Button>
                  </li>
                );
              })}
            </ol>
          </div>
        </Step>
      </Stepper>
    </div>
  );
}
