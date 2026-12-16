import { InfoIcon } from "lucide-react";
import { Baloo_2, Geist } from "next/font/google";
import Link from "next/link";
import { AnimatedBackground } from "@/components/site/background";
import { Logo } from "@/components/site/logo";
import { Nav } from "@/components/site/nav";
import { TourButton, TourProvider } from "@/components/tour/tour";
import { Badge } from "@/components/ui/badge";
import { Toaster } from "@/components/ui/sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { embeddingConfig } from "@/lib/bharatgen";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });
// Rounded, friendly face with Devanagari, used on the student pages.
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--font-playful" });

export const metadata = { title: "Parakh · AI Classroom Assessment", description: "Multilingual AI-assisted assessment" };
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { live, model } = embeddingConfig();
  return (
    <html lang="en" className={cn("font-sans", geist.variable, baloo.variable)}>
      <body>
        <TooltipProvider>
          <TourProvider>
            <AnimatedBackground />
            <header className="sticky top-0 z-20 border-b bg-background/70 backdrop-blur" style={{ viewTransitionName: "site-header" }}>
              <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-2">
                <Link href="/" transitionTypes={["nav-back"]} aria-label="Parakh home">
                  <Logo tagline />
                </Link>
                <Nav />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant={live ? "secondary" : "outline"} className="ml-auto" tabIndex={0} data-tour="ai-status">
                      <InfoIcon data-icon="inline-start" />
                      {live ? "AI grouping on" : "Demo mode"}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-72">
                    {live
                      ? `Answers are grouped by meaning with ${model}.`
                      : "No AI model connected yet. Answers are grouped by shared spelling, not meaning, so groups are rougher than they will be with BharatGen Param 2."}
                  </TooltipContent>
                </Tooltip>
                <TourButton />
              </div>
            </header>
            <main className="relative z-10 mx-auto max-w-6xl px-4 py-8">{children}</main>
            <Toaster richColors position="top-center" />
          </TourProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
