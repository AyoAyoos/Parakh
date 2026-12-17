"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/student", label: "Student" },
  { href: "/faculty", label: "Teacher desk" },
];

const indexOf = (path: string) => {
  const i = links.findLastIndex((l) => (l.href === "/" ? path === "/" : path.startsWith(l.href)));
  return i < 0 ? 0 : i;
};

export function Nav() {
  const path = usePathname();
  const here = indexOf(path);
  return (
    <nav aria-label="Main" className="order-last flex w-full justify-between gap-2 md:order-none md:ml-6 md:w-auto md:gap-6">
      {links.map(({ href, label }, i) => {
        const active = i === here;
        // Keep the existing navigation transition types for route changes.
        const direction = i > here ? "nav-forward" : i < here ? "nav-back" : href === path ? "none" : "nav-back";
        return (
          <Link key={href} className={cn(
            "flex h-11 items-center justify-center border-b-2 px-1 text-sm font-medium transition-colors max-md:flex-1 md:h-16",
            active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          )} href={href} aria-current={active ? "page" : undefined} transitionTypes={[direction]}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
