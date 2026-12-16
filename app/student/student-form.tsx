"use client";
import { BookOpenIcon, CheckIcon, ClipboardListIcon, InfoIcon, MicIcon, PencilIcon, SendIcon, TrophyIcon, UserIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ClickSpark from "@/components/reactbits/ClickSpark";
import GradientText from "@/components/reactbits/GradientText";
import Stepper, { Step } from "@/components/reactbits/Stepper";
import { send } from "@/components/post";
import { Confetti } from "@/components/site/confetti";
import { PageTour, type TourStep } from "@/components/tour/tour";
import { Badge } from "@/components/ui/badge";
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

const ACCENT = "#7c3aed";
const draftKey = (id: number) => `parakh-draft-${id}`;

/** Big friendly language chips. Switching changes the questions, the hints and the voice language. */
function LanguageSwitch({ value, onChange }: { value: Lang; onChange: (l: Lang) => void }) {
  return (
    <div role="radiogroup" aria-label={STUDENT_TEXT[value].showIn} data-tour="language" className="inline-flex gap-1 rounded-full border bg-background/80 p-1 shadow-sm backdrop-blur">
      {LANGS.map((l) => (
        <button
          key={l} type="button" role="radio" aria-checked={value === l} lang={l} onClick={() => onChange(l)}
          className={cn("relative rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors", value === l ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {value === l && (
            <motion.span layoutId="lang-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
          )}
          <span className="relative">{LANG_INFO[l].native}</span>
        </button>
      ))}
    </div>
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
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-10 text-center">
        <Confetti />
        <motion.span
          initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}
          className="grid size-24 place-items-center rounded-full bg-primary/10 text-primary" aria-hidden="true"
        >
          <TrophyIcon className="size-12" />
        </motion.span>
        <h1 className="text-4xl font-bold" lang={lang}>
          <GradientText colors={["#7c3aed", "#f97316", "#ec4899", "#7c3aed"]} animationSpeed={6}>{T.sent}</GradientText>
        </h1>
        <p className="text-lg text-muted-foreground" lang={lang}>
          {T.sentText} ({done.saved} · <b className="text-foreground">{studentId}</b>)
          {done.skipped > 0 && ` · ${done.skipped} already marked, not changed.`}
        </p>
        <Button size="lg" className="rounded-full px-6" onClick={() => setDone(null)}>{T.again}</Button>
      </div>
    );

  const idMissing = step === 1 && !studentId.trim();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6" lang={lang}>
      <PageTour id="student" steps={TOUR[lang]} labels={TOUR_LABELS[lang]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-lg font-semibold text-muted-foreground">{T.hello}</p>
          <h1 className="text-4xl font-bold tracking-tight">
            <GradientText colors={["#7c3aed", "#f97316", "#ec4899", "#7c3aed"]} animationSpeed={8}>{T.who}</GradientText>
          </h1>
        </div>
        <LanguageSwitch value={lang} onChange={changeLang} />
      </div>

      <ClickSpark sparkColor={["#7c3aed", "#f97316", "#22d3ee"]} sparkCount={8}>
        <Stepper
          step={step}
          onStepChange={setStep}
          onFinalStepCompleted={submit}
          linear
          theme="light"
          accentColor={ACCENT}
          width="100%"
          radius={28}
          backButtonText={T.back}
          nextButtonText={T.next}
          completeButtonText={busy ? T.sending : T.send}
          nextButtonProps={{ disabled: busy || idMissing || (step === reviewStep && !answered), "aria-describedby": idMissing ? "id-hint" : undefined }}
        >
          <Step icon={<UserIcon aria-hidden="true" className="size-4" />}>
            <div className="flex flex-col gap-6 py-2">
              <div className="flex flex-col gap-3">
                <h2 className="text-xl font-bold">{T.pickTest}</h2>
                <div role="radiogroup" aria-label={T.test} data-tour="tests" className="grid gap-3 sm:grid-cols-2">
                  {assessments.map((a) => (
                    <motion.button
                      key={a.id} type="button" role="radio" aria-checked={a.id === selected}
                      whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}
                      onClick={() => setSelected(a.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border-2 bg-background p-3 text-left transition-colors",
                        a.id === selected ? "border-primary bg-primary/5 shadow-md" : "border-transparent shadow-sm hover:border-primary/30",
                      )}
                    >
                      <span aria-hidden="true" className={cn("grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground", a.id === selected && "animate-wiggle")}><BookOpenIcon className="size-6" /></span>
                      <span className="flex min-w-0 flex-col">
                        <span lang="en" className="truncate font-semibold">{a.title}</span>
                        <span className="text-sm text-muted-foreground">{a.questions.length} × {T.question}</span>
                      </span>
                    </motion.button>
                  ))}
                </div>
              </div>
              <Field data-tour="student-id">
                <FieldLabel htmlFor="student-id" className="text-base">{T.idLabel}</FieldLabel>
                <Input
                  id="student-id" required autoComplete="off" placeholder="STU1024" className="h-11 rounded-xl text-lg"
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
                    <Badge className="rounded-full">{T.question} {i + 1} {T.of} {qs.length}</Badge>
                    <Badge variant="outline" className="rounded-full">{q.maxMarks} {T.marks}</Badge>
                  </div>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.h2
                      key={`${q.id}-${lang}`} lang={prompt.translated ? lang : undefined}
                      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
                      className="text-2xl leading-relaxed font-bold"
                    >
                      {prompt.text}
                    </motion.h2>
                  </AnimatePresence>
                  {!prompt.translated && <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><InfoIcon aria-hidden="true" className="size-4" />{T.onlyOne}</p>}
                  <div className="relative">
                    <Textarea
                      aria-label={`${T.question} ${i + 1}`} rows={5} maxLength={2000} lang={lang}
                      className="min-h-36 resize-y rounded-2xl pr-4 pb-14 text-lg"
                      placeholder={LANG_INFO[lang].placeholder}
                      value={value} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    />
                    <div className="absolute right-3 bottom-3 flex items-center gap-2">
                      <VoiceInput
                        lang={lang} accent={ACCENT} size={40} label={T.speak}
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
                    <AnimatePresence>
                      {value.trim() && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1 font-semibold text-emerald-600">
                          <CheckIcon aria-hidden="true" className="size-4" />{answered}/{qs.length} {T.answered}
                        </motion.span>
                      )}
                    </AnimatePresence>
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
                    <li key={q.id} className={cn("flex items-start gap-3 rounded-2xl border p-3", a ? "bg-background" : "border-dashed bg-muted/40")}>
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold", a ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="line-clamp-1 text-sm text-muted-foreground">{promptIn(q, lang).text}</p>
                        <p className={cn("line-clamp-2", !a && "text-muted-foreground italic")}>{a || T.empty}</p>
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
      </ClickSpark>
    </div>
  );
}
