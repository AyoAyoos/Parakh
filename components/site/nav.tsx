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

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Button key={href} asChild variant={active ? "secondary" : "ghost"}>
            <Link href={href} aria-current={active ? "page" : undefined}>
              <Icon data-icon="inline-start" />
              {label}
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}
