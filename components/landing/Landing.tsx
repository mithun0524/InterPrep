import Link from "next/link";

import { Logo } from "@/components/brand/Logo";

// Placeholder: Task 10 replaces this.
export function Landing() {
  return (
    <main className="grid min-h-screen place-items-center bg-hero text-on-hero">
      <div className="flex flex-col items-center gap-6">
        <Logo size={32} tone="dark" />
        <p className="text-on-hero-2">An AI interviewer you talk to out loud.</p>
        <Link href="/sign-in" className="rounded-[14px] bg-accent px-5 py-3 text-[15px] font-semibold text-ink">
          Sign in
        </Link>
      </div>
    </main>
  );
}
