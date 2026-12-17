import { InfoIcon } from "lucide-react";
import { Baloo_2, Geist } from "next/font/google";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { Nav } from "@/components/site/nav";
import { TourButton, TourProvider } from "@/components/tour/tour";
import { Toaster } from "@/components/ui/sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { embeddingConfig } from "@/lib/bharatgen";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });
// Devanagari fallback for all multilingual text.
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
            <a href="#main" className="sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-card focus:p-3 focus:not-sr-only">Skip to content</a>
            <header className="sticky top-0 z-20 border-b bg-card" style={{ viewTransitionName: "site-header" }}>
              <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 px-4 pt-2 sm:gap-x-6 md:pt-0">
                <Link href="/" transitionTypes={["nav-back"]} aria-label="Parakh home">
                  <Logo />
                </Link>
                <Nav />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="ml-auto inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary" data-tour="ai-status">
                      <InfoIcon aria-hidden="true" className="size-4" />
                      {live ? <span>Param 2<span className="max-sm:sr-only"> configured</span></span> : "Demo mode"}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-72">
                    {live
                      ? `Configured to use ${model}. Grouping requires valid embeddings from the endpoint or the local cache.`
                      : "No AI model connected yet. Answers are grouped by shared spelling, not meaning, so groups are rougher than they will be with BharatGen Param 2."}
                  </TooltipContent>
                </Tooltip>
                <TourButton />
              </div>
            </header>
            <main id="main" className="mx-auto max-w-6xl px-4 py-5 sm:py-8">{children}</main>
            <Toaster position="top-center" offset={8} mobileOffset={8} />
          </TourProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
