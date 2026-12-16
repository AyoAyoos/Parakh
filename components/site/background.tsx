"use client";
import { usePathname } from "next/navigation";
import Aurora from "@/components/reactbits/Aurora";

/**
 * Soft animated aurora behind the top of every page. It fades out before the content
 * area so text and charts always sit on a calm surface. Aurora itself stops animating
 * for people who ask for reduced motion and pauses when off-screen.
 */
export function AnimatedBackground() {
  const home = usePathname() === "/";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[34rem] [mask-image:linear-gradient(to_bottom,black_30%,transparent)]"
      style={{ opacity: home ? 0.85 : 0.45 }}
    >
      <Aurora
        colorStops={["#6366f1", "#22d3ee", "#a78bfa"]}
        amplitude={0.9}
        blend={0.6}
        speed={0.6}
        lightMode
        mouseInteraction={false}
        intro={false}
      />
    </div>
  );
}
