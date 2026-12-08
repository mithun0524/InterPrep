import Link from "next/link";
import { ReactNode } from "react";
import { redirect } from "next/navigation";

import { Logo } from "@/components/brand/Logo";
import { isAuthenticated } from "@/lib/actions/auth.action";

const AuthLayout = async ({ children }: { children: ReactNode }) => {
  if (await isAuthenticated()) redirect("/");

  return (
    <div className="auth-bg relative flex min-h-screen flex-col items-center bg-paper px-5 text-ink">
      <main className="relative z-[1] my-auto w-full max-w-[400px] py-16">
        <Link href="/" className="mb-7 flex justify-center text-ink">
          <Logo size={26} tone="light" />
        </Link>
        {children}
        <p className="mt-[18px] text-center text-xs text-ink-2">
          By continuing you agree to the{" "}
          <Link href="/terms" className="underline">Terms</Link> and{" "}
          <Link href="/privacy" className="underline">Privacy</Link>.
        </p>
      </main>
    </div>
  );
};

export default AuthLayout;
