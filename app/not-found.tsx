import Link from "next/link";

import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="auth-bg relative flex min-h-screen flex-col items-center justify-center px-5 text-center text-ink">
      <div className="relative z-[1]">
        <div className="mb-6 flex justify-center"><Logo size={26} tone="light" /></div>
        <p className="mb-2 text-[13px] font-medium text-ink-2">404</p>
        <h1 className="mb-2 text-2xl font-semibold">Page not found</h1>
        <p className="mb-6 text-sm text-ink-2">This link is old or has a typo.</p>
        <Link href="/" className="inline-flex h-10 items-center rounded-[9px] bg-ink px-[18px] text-sm font-medium text-white hover:bg-ink/90">
          Go to Home
        </Link>
      </div>
    </div>
  );
}
