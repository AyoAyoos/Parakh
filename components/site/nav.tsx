"use client";
import { GraduationCapIcon, HomeIcon, PencilLineIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/student", label: "I'm a student", icon: PencilLineIcon },
  { href: "/faculty", label: "I'm a teacher", icon: GraduationCapIcon },
];

const indexOf = (path: string) => {
  const i = links.findLastIndex((l) => (l.href === "/" ? path === "/" : path.startsWith(l.href)));
  return i < 0 ? 0 : i;
};

export function Nav() {
  const path = usePathname();
  const here = indexOf(path);
  return (
    <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
      {links.map(({ href, label, icon: Icon }, i) => {
        const active = i === here;
        // Pages slide in the direction of the link: right for items further along, left for earlier ones.
        const direction = i > here ? "nav-forward" : i < here ? "nav-back" : href === path ? "none" : "nav-back";
        return (
          <Button key={href} asChild variant={active ? "secondary" : "ghost"}>
            <Link href={href} aria-current={active ? "page" : undefined} transitionTypes={[direction]}>
              <Icon data-icon="inline-start" />
              {label}
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}
