"use client";
import { ArrowLeftIcon, ArrowRightIcon, GraduationCapIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

/**
 * Guided tutorials. A page declares its steps with <PageTour>; each step points at an element
 * marked data-tour="name" (or none, for a centred card). New visitors see the page's tour once;
 * the "Tutorial" button in the header replays it at any time.
 */
export type TourStep = { target?: string; title: string; body: React.ReactNode };
type Tour = { id: string; steps: TourStep[]; labels?: Partial<Labels> };
type Labels = { next: string; back: string; done: string; skip: string; of: string };
const DEFAULT_LABELS: Labels = { next: "Next", back: "Back", done: "Got it", skip: "Skip tutorial", of: "of" };

const Ctx = createContext<{
  tour: Tour | null; register: (t: Tour | null) => void; start: () => void; running: boolean;
} | null>(null);

export const useTour = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTour needs <TourProvider>");
  return c;
};

const seenKey = (id: string) => `parakh-tour-${id}`;

export function TourProvider({ children }: { children: React.ReactNode }) {
  const [tour, setTour] = useState<Tour | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const register = useCallback((t: Tour | null) => {
    setTour(t);
    if (!t) setIndex(null);
  }, []);
  const start = useCallback(() => setIndex(0), []);
  const close = useCallback(() => {
    if (tour) localStorage.setItem(seenKey(tour.id), "1");
    setIndex(null);
  }, [tour]);
  const value = useMemo(() => ({ tour, register, start, running: index !== null }), [tour, register, start, index]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {tour && index !== null && <Overlay tour={tour} index={Math.min(index, tour.steps.length - 1)} setIndex={setIndex} close={close} />}
    </Ctx.Provider>
  );
}

/** Declare the tutorial for the current page. It opens by itself on the first visit. */
export function PageTour({ id, steps, labels, autoStart = true }: Tour & { autoStart?: boolean }) {
  const { register, start } = useTour();
  const stepsKey = JSON.stringify(steps.map((s) => [s.target, s.title]));
  const latest = useRef({ steps, labels });
  latest.current = { steps, labels };

  useEffect(() => {
    register({ id, ...latest.current });
  }, [id, stepsKey, register]);
  useEffect(() => () => register(null), [register]);

  useEffect(() => {
    if (!autoStart || localStorage.getItem(seenKey(id))) return;
    const t = setTimeout(start, 700);
    return () => clearTimeout(t);
  }, [id, autoStart, start]);
  return null;
}

/** Header button that replays the current page's tutorial. */
export function TourButton({ className }: { className?: string }) {
  const { tour, start } = useTour();
  return (
    <Button
      variant="outline" size="sm" className={className} disabled={!tour} onClick={start} data-tour="tutorial"
      aria-label="Show the tutorial for this page"
    >
      <GraduationCapIcon data-icon="inline-start" />
      Tutorial
    </Button>
  );
}

type Rect = { top: number; left: number; width: number; height: number };
const PAD = 8;

function useTargetRect(selector: string | undefined) {
  const [rect, setRect] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    if (!selector) return setRect(null);
    const el = document.querySelector<HTMLElement>(`[data-tour="${selector}"]`);
    if (!el) return setRect(null);
    el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [selector]);
  return rect;
}

function Overlay({ tour, index, setIndex, close }: {
  tour: Tour; index: number; setIndex: (i: number) => void; close: () => void;
}) {
  // Steps whose element is not on screen right now are skipped.
  const steps = tour.steps.filter((s) => !s.target || document.querySelector(`[data-tour="${s.target}"]`));
  const step = steps[Math.min(index, steps.length - 1)];
  const rect = useTargetRect(step?.target);
  const reduce = useReducedMotion();
  const nextRef = useRef<HTMLButtonElement>(null);
  const L = { ...DEFAULT_LABELS, ...tour.labels };
  const last = index >= steps.length - 1;

  useLayoutEffect(() => {
    const previous = document.activeElement;
    return () => {
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const buttons = nextRef.current?.closest('[role="dialog"]')?.querySelectorAll("button");
        if (!buttons?.length) return;
        const first = buttons[0], lastButton = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          lastButton.focus();
        } else if (!e.shiftKey && document.activeElement === lastButton) {
          e.preventDefault();
          first.focus();
        }
      }
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") last ? close() : setIndex(index + 1);
      if (e.key === "ArrowLeft" && index > 0) setIndex(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, last, close, setIndex]);

  if (!step) return null;

  // Put the card below the target if there is room, otherwise above; centred when there is no target.
  const vw = window.innerWidth, vh = window.innerHeight;
  const cardW = Math.min(360, vw - 24);
  const left = rect ? Math.max(12, Math.min(rect.left + rect.width / 2 - cardW / 2, vw - cardW - 12)) : (vw - cardW) / 2;
  const below = rect ? rect.top + rect.height + 12 : 0;
  const style: React.CSSProperties = { left, width: cardW };
  if (rect && below + 280 < vh) style.top = Math.max(12, below);
  else if (rect && rect.top > 280) style.bottom = Math.max(12, vh - rect.top + 12);
  else if (rect) style.bottom = 12;
  else { style.top = "50%"; style.translate = "0 -50%"; }
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 320, damping: 32 };

  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* Dimmed page with a hole cut around the highlighted element. */}
      <motion.div
        className="absolute rounded-xl ring-2 ring-white/80"
        style={{ boxShadow: "0 0 0 9999px rgb(15 23 42 / 0.55)" }}
        initial={false}
        animate={rect ?? { top: vh / 2, left: vw / 2, width: 0, height: 0 }}
        transition={spring}
        onClick={close}
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={reduce ? false : { opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.18 }}
          className="absolute max-h-[min(17rem,90dvh)] overflow-y-auto rounded-xl bg-popover shadow-xl"
          style={style}
        >
          <div className="flex flex-col gap-3 p-4 text-popover-foreground">
            <div className="flex items-start gap-3">
              <div className="flex flex-1 flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">{index + 1} {L.of} {steps.length}</p>
                <h2 id="tour-title" className="text-base font-semibold">{step.title}</h2>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label={L.skip} onClick={close}><XIcon /></Button>
            </div>
            <div className="text-sm text-muted-foreground" aria-live="polite">{step.body}</div>
            <div className="flex items-center gap-1" aria-hidden="true">
              {steps.map((_, i) => (
                <span key={i} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/30")} />
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={close}>{L.skip}</Button>
              <div className="flex gap-2">
                {index > 0 && (
                  <Button variant="outline" size="sm" onClick={() => setIndex(index - 1)}>
                    <ArrowLeftIcon data-icon="inline-start" />{L.back}
                  </Button>
                )}
                <Button autoFocus ref={nextRef} size="sm" onClick={() => (last ? close() : setIndex(index + 1))}>
                  {last ? L.done : L.next}
                  {!last && <ArrowRightIcon data-icon="inline-end" />}
                </Button>
              </div>
            </div>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Tip: use <Kbd>←</Kbd> <Kbd>→</Kbd> to move, <Kbd>Esc</Kbd> to close.
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body,
  );
}
