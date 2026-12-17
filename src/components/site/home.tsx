import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { PageTour } from "@/components/tour/tour";
import { Button } from "@/components/ui/button";

const TOUR = [
  { title: "Welcome to Parakh", body: "Students can answer in their own language. Teachers can review similar answers together and decide every mark." },
  { target: "how", title: "One question, three languages", body: "Teachers can write the same question in multiple languages. Students choose which version to read." },
  { target: "role-student", title: "Students start here", body: "Choose a test and language, enter your ID, then type or speak your answers." },
  { target: "role-teacher", title: "Teachers start here", body: "Create a test or open one to review and mark answers." },
  { target: "ai-status", title: "Grouping status", body: "This shows whether BharatGen Param 2 is configured. Demo mode groups by spelling." },
  { target: "tutorial", title: "Tutorials on every page", body: "Use this button to replay the tutorial at any time." },
];

// Standalone illustration. No student work or assessment content is loaded on the home page.
function ExampleQuestion() {
  return (
    <figure data-tour="how" className="overflow-hidden rounded-xl bg-[#122e62] text-white">
      <div className="bg-[#1b4083] px-6 py-3">
        <svg viewBox="0 0 400 142" className="mx-auto w-full max-w-sm" role="img"
          aria-label="Light from a point source falls on a ball, casting a shadow on a screen">
          <path d="M52 71 343 4V138Z" fill="#ffd77b" fillOpacity=".25" />
          <path d="M52 71 343 24V118Z" fill="#ffd77b" fillOpacity=".45" />
          <path d="M192 48 343 24V118L192 94Z" fill="#122e62" />
          <path d="M52 71 343 24M52 71 343 118" fill="none" stroke="#ffe2a4" strokeDasharray="5 5" />
          <path d="M343 4V138" stroke="#dfeaff" strokeWidth="6" />
          <path d="M343 24V118" stroke="#071c42" strokeWidth="6" />
          <circle cx="52" cy="71" r="10" fill="#ffcb64" />
          <circle cx="52" cy="71" r="18" fill="none" stroke="#ffcb64" strokeDasharray="2 9.31" strokeWidth="7" />
          <circle cx="196" cy="71" r="23" fill="#68d5bd" />
          <path d="M196 48a23 23 0 0 1 0 46q-18-23 0-46" fill="#21978e" />
        </svg>
      </div>
      <figcaption className="px-5 py-3 sm:px-7">
        <dl className="divide-y divide-white/20">
          {[
            ["hi", "हिन्दी", "छाया कैसे बनती है?"],
            ["mr", "मराठी", "सावली कशी तयार होते?"],
            ["en", "English", "How does a shadow form?"],
          ].map(([lang, label, prompt]) => (
            <div key={lang} lang={lang} className="grid grid-cols-[4rem_1fr] items-baseline gap-2 py-3 sm:grid-cols-[5rem_1fr]">
              <dt className="text-sm text-blue-100">{label}</dt>
              <dd className="text-lg font-medium sm:text-xl">{prompt}</dd>
            </div>
          ))}
        </dl>
      </figcaption>
    </figure>
  );
}

export function Home() {
  return (
    <div>
      <PageTour id="home" steps={TOUR} />
      <section className="grid items-center gap-9 py-6 sm:py-14 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-20">
        <div>
          <h1 className="text-[clamp(2.2rem,4.4vw,3.5rem)] leading-[1.09] font-semibold tracking-tight">
            Assess understanding<br /><span className="text-primary">across languages</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
            Students can write or dictate answers in Hindi, Marathi or English. Parakh groups similar responses across languages so teachers can compare them and decide every mark.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg" data-tour="role-teacher">
              <Link href="/faculty" transitionTypes={["nav-forward"]}>Open teacher desk <ArrowRightIcon data-icon="inline-end" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" data-tour="role-student">
              <Link href="/student" transitionTypes={["nav-forward"]}>Take a test</Link>
            </Button>
          </div>
        </div>
        <ExampleQuestion />
      </section>
      <section className="grid gap-5 border-t py-7 sm:grid-cols-2 sm:gap-16">
        <div>
          <h2 className="font-semibold">Setting a test?</h2>
          <p className="mt-1 text-muted-foreground">Write your questions and reference answers, then choose the marks for each question.</p>
        </div>
        <div>
          <h2 className="font-semibold">Joining a test?</h2>
          <p className="mt-1 text-muted-foreground">Choose your test and enter your student ID. You can check and edit your answers before sending them.</p>
        </div>
      </section>
    </div>
  );
}
