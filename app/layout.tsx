import { InfoIcon, SparklesIcon } from "lucide-react";
import { Geist } from "next/font/google";
import Link from "next/link";
import { AnimatedBackground } from "@/components/site/background";
import { Nav } from "@/components/site/nav";
import { Badge } from "@/components/ui/badge";
import { Toaster } from "@/components/ui/sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { embeddingConfig } from "@/lib/bharatgen";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = { title: "Parakh · Classroom Intelligence", description: "Multilingual AI-assisted assessment" };
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { live, model } = embeddingConfig();
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <body>
        <TooltipProvider>
          <AnimatedBackground />
          <header className="sticky top-0 z-20 border-b bg-background/70 backdrop-blur">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-2">
              <Link href="/" className="flex items-center gap-2 font-semibold">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <SparklesIcon aria-hidden="true" className="size-4" />
                </span>
                Parakh
              </Link>
              <Nav />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge variant={live ? "secondary" : "outline"} className="ml-auto" tabIndex={0}>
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
            </div>
          </header>
          <main className="relative z-10 mx-auto max-w-6xl px-4 py-8">{children}</main>
          <Toaster richColors position="top-center" />
        </TooltipProvider>
      </body>
    </html>
  );
}
