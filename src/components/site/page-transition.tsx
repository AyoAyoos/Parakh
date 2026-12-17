import { ViewTransition } from "react";

const SLIDES = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" };

/**
 * Wrap each page's content. Links tagged nav-forward / nav-back slide the page in that direction;
 * any other navigation fades it. Refreshes and in-page updates do not animate.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={SLIDES} exit={SLIDES} default="none">
      {children}
    </ViewTransition>
  );
}

/** Crossfade content that changes in place, such as switching between questions. */
export function SwapTransition({ id, children }: { id: string | number; children: React.ReactNode }) {
  return (
    <ViewTransition key={id} enter="swap" exit="swap" default="none">
      {children}
    </ViewTransition>
  );
}
