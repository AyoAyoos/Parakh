"use client";
import { ArrowRightIcon, GraduationCapIcon, LanguagesIcon, LayersIcon, MicIcon, PencilLineIcon, ShieldCheckIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import BlurText from "@/components/reactbits/BlurText";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import StarBorder from "@/components/reactbits/StarBorder";
import { PageTour } from "@/components/tour/tour";
import { Badge } from "@/components/ui/badge";

const steps: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: PencilLineIcon, title: "Teacher sets questions", text: "Write each question with a model answer, or start from a ready-made paper in Hindi, Marathi and English." },
  { icon: LayersIcon, title: "Students answer", text: "Students read the questions in their language and type or speak their answers in their own words." },
  { icon: ShieldCheckIcon, title: "Teacher grades groups", text: "Similar answers are grouped. Read one example, give marks to the whole group." },
];

const TOUR = [
  { title: "Welcome to Parakh", body: "Parakh helps teachers mark written answers faster. It groups answers that mean the same thing, so you read a few answers instead of the whole class." },
  { target: "how", title: "How it works", body: "Three steps: the teacher sets questions, students answer, and the teacher marks one group at a time. Nothing is marked without the teacher." },
  { target: "role-student", title: "Students start here", body: "Pick a test, choose Hindi, Marathi or English, and type or speak the answers. The questions switch language with one tap." },
  { target: "role-teacher", title: "Teachers start here", body: "Create a test, then review grouped answers and give marks in a few clicks." },
  { target: "ai-status", title: "Is the AI on?", body: "This badge shows whether the BharatGen Param 2 model is connected. In demo mode, answers are grouped by spelling instead of meaning." },
  { target: "tutorial", title: "Tutorials on every page", body: "Each page has its own short tutorial. Click here any time to see it again." },
];

const FEATURES: { icon: LucideIcon; text: string }[] = [
  { icon: LanguagesIcon, text: "Questions in हिन्दी · मराठी · English" },
  { icon: MicIcon, text: "Answer by voice" },
  { icon: ShieldCheckIcon, text: "Teacher decides every mark" },
];

function RoleCard({ href, icon: Icon, title, text, cta, featured, tour }: {
  href: string; icon: LucideIcon; title: string; text: string; cta: string; featured?: boolean; tour: string;
}) {
  return (
    <div data-tour={tour} className="h-full">
      <SpotlightCard theme="light" spotlightColor="rgba(99, 102, 241, 0.22)" className="flex flex-col gap-4">
        <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <Icon aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="text-muted-foreground">{text}</p>
        </div>
        <StarBorder
          as={Link}
          href={href}
          transitionTypes={["nav-forward"]}
          theme="light"
          color={featured ? "#6366f1" : "#22d3ee"}
          radius={12}
          className="self-start"
        >
          {cta}
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </StarBorder>
      </SpotlightCard>
    </div>
  );
}

export function Home() {
  return (
    <div className="flex flex-col gap-14 py-6">
      <PageTour id="home" steps={TOUR} />
      <section className="flex flex-col items-center gap-5 text-center">
        <Badge variant="secondary">Hindi · Marathi · English · Teacher-in-the-loop</Badge>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          <BlurText text="Grade a whole class by reading a handful of answers" animateBy="words" trigger="load" className="justify-center" />
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Parakh groups answers that mean the same thing, even when they are worded differently or written in another language.
          You stay in charge: nothing is marked until you say so.
        </p>
        <ul className="flex flex-wrap justify-center gap-2">
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1 text-sm backdrop-blur">
              <Icon aria-hidden="true" className="size-4 text-primary" />{text}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="flex flex-col gap-5" data-tour="how">
        <h2 id="how" className="text-center text-sm font-medium tracking-wide text-muted-foreground uppercase">How it works</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex gap-4 rounded-2xl border bg-background/80 p-5 backdrop-blur">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">{i + 1}</span>
              <div className="flex flex-col gap-1">
                <h3 className="flex items-center gap-2 font-semibold"><Icon aria-hidden="true" className="size-4 text-primary" />{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Choose your role" className="grid gap-6 md:grid-cols-2">
        <RoleCard
          tour="role-student" href="/student" icon={PencilLineIcon} title="I'm a student"
          text="Pick your test, choose your language, and write or speak your answers." cta="Start answering"
        />
        <RoleCard
          tour="role-teacher" featured href="/faculty" icon={GraduationCapIcon} title="I'm a teacher"
          text="Create a test, then review grouped answers and give marks in a few clicks." cta="Open teacher desk"
        />
      </section>
    </div>
  );
}
