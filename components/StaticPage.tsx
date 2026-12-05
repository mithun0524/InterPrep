import Link from "next/link";
import { ReactNode } from "react";

import { Logo } from "@/components/brand/Logo";

export function StaticPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="mx-auto flex max-w-[720px] items-center justify-between px-6 py-6">
        <Link href="/">
          <Logo size={20} tone="light" />
        </Link>
        <Link href="/" className="text-sm text-ink-2">
          Back home
        </Link>
      </header>
      <main className="mx-auto max-w-[720px] px-6 pb-20 pt-6">
        <h1 className="font-display text-5xl font-light">{title}</h1>
        <div className="mt-6 space-y-4 leading-relaxed text-ink-2">{children}</div>
      </main>
    </div>
  );
}
