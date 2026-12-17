"use client";
import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";

const COLORS = ["#8b5cf6", "#f97316", "#22d3ee", "#facc15", "#ec4899", "#10b981"];

/** A one-off burst of paper confetti from the top of the screen. */
export function Confetti({ pieces = 70 }: { pieces?: number }) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        x: (Math.random() - 0.5) * 900,
        y: 300 + Math.random() * 500,
        r: (Math.random() - 0.5) * 900,
        delay: Math.random() * 0.25,
        peak: -120 - Math.random() * 120,
        duration: 1.8 + Math.random() * 0.6,
        w: 6 + Math.random() * 6,
        round: i % 3 === 0,
        color: COLORS[i % COLORS.length],
      })),
    [pieces],
  );
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: b.w, height: b.round ? b.w : b.w * 1.6, background: b.color, borderRadius: b.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: b.x, y: [0, b.peak, b.y], opacity: [1, 1, 0], rotate: b.r, scale: 1 }}
          transition={{ duration: b.duration, delay: b.delay, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
