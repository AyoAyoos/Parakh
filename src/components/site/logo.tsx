import { cn } from "@/lib/utils";

/**
 * The Parakh mark: an eye (परख, "to assess with a discerning eye") holding three connected
 * points, for answers grouped by meaning. Vector redraw of brand/parakh-logo-original.png;
 * the favicon is the same drawing in app/icon.svg.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="-1 -1 104 60" className={cn("h-5 w-auto sm:h-6", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path fill="#1e3a8a" d="M0 28.5C12 9 29 0 47 0c15 0 29 6.5 39 19.5C75 11.5 62 8 48.5 8 32 8 18 16 8.5 31.5 13 39 19 45 26 49.5 15 45 6 38 0 28.5Z" />
      <path fill="#059669" d="M8.5 31.5C19 47 33 56.5 49 56.5c22 0 39-16 52-39.5C88 33 72 49.5 50 49.5 34 49.5 20 43 8.5 31.5Z" />
      <g strokeWidth="1.8" strokeLinecap="round">
        <path stroke="#1e40af" d="M48.5 18.5 39 35" />
        <path stroke="#f59e0b" d="M48.5 18.5 58 35" />
        <path stroke="#059669" d="M39 35h19" />
      </g>
      <circle cx="48.5" cy="18.5" r="5.4" fill="#f59e0b" />
      <circle cx="39" cy="35" r="5.2" fill="#1d4ed8" />
      <circle cx="58" cy="35" r="5.2" fill="#059669" />
    </svg>
  );
}

/** Mark and wordmark, with the tagline when there is room. */
export function Logo({ tagline = false, className }: { tagline?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5", className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="text-base font-extrabold tracking-[0.08em] text-foreground sm:text-lg">PARAKH</span>
        {tagline && <span className="mt-1 text-[0.6rem] font-medium tracking-[0.18em] text-muted-foreground uppercase">AI Classroom Assessment</span>}
      </span>
    </span>
  );
}
