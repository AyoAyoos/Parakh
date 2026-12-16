"use client";
import { ArrowRightIcon, GraduationCapIcon, LayersIcon, PencilLineIcon, ShieldCheckIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import BlurText from "@/components/reactbits/BlurText";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import StarBorder from "@/components/reactbits/StarBorder";
import { Badge } from "@/components/ui/badge";

const steps: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: PencilLineIcon, title: "Teacher sets questions", text: "Write each question with a model answer and the marks it is worth." },
  { icon: LayersIcon, title: "Students answer", text: "Students type answers in Hindi or Marathi, in their own words." },
  { icon: ShieldCheckIcon, title: "Teacher grades groups", text: "Similar answers are grouped. Read one example, give marks to the whole group." },
];

function RoleCard({ href, icon: Icon, title, text, cta, featured }: {
  href: string; icon: LucideIcon; title: string; text: string; cta: string; featured?: boolean;
}) {
  return (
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
        theme="light"
        color={featured ? "#6366f1" : "#22d3ee"}
        radius={12}
        className="self-start"
      >
        {cta}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </StarBorder>
    </SpotlightCard>
  );
}

export function Home() {
  return (
    <div className="flex flex-col gap-14 py-6">
      <section className="flex flex-col items-center gap-5 text-center">
        <Badge variant="secondary">Hindi · Marathi · Teacher-in-the-loop</Badge>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          <BlurText text="Grade a whole class by reading a handful of answers" animateBy="words" trigger="load" className="justify-center" />
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Parakh groups answers that mean the same thing, even when they are worded differently or written in another language.
          You stay in charge: nothing is marked until you say so.
        </p>
      </section>

      <section aria-labelledby="how" className="flex flex-col gap-5">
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
          href="/student" icon={PencilLineIcon} title="I'm a student"
          text="Pick your test, choose Hindi or Marathi, and write your answers." cta="Start answering"
        />
        <RoleCard
          featured href="/faculty" icon={GraduationCapIcon} title="I'm a teacher"
          text="Create a test, then review grouped answers and give marks in a few clicks." cta="Open teacher desk"
        />
      </section>
    </div>
  );
}
