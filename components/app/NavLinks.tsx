"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { key: "home", href: "/", label: "Home" },
  { key: "progress", href: "/progress", label: "Progress" },
] as const;

// `active` wins when given; otherwise follow the URL (the shared app layout can't know it).
export function NavLinks({ active }: { active?: "home" | "progress" }) {
  const path = usePathname();
  const current = active ?? (path.startsWith("/progress") ? "progress" : path === "/" ? "home" : undefined);
  return (
    <>
      {LINKS.map((l) => (
        <Link
          key={l.key}
          href={l.href}
          className={`text-sm ${current === l.key ? "font-medium text-ink" : "text-ink-2"}`}
        >
          {l.label}
        </Link>
      ))}
    </>
  );
}
