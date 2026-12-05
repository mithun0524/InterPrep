import Link from "next/link";
import { ReactNode } from "react";
import { redirect } from "next/navigation";

import { Logo } from "@/components/brand/Logo";
import { isAuthenticated } from "@/lib/actions/auth.action";

const AuthLayout = async ({ children }: { children: ReactNode }) => {
  const isUserAuthenticated = await isAuthenticated();
  if (isUserAuthenticated) redirect("/");

  return (
    <div className="min-h-screen bg-hero text-on-hero">
      <header className="mx-auto flex max-w-[1120px] items-center px-10 py-6 max-sm:px-5">
        <Link href="/" className="text-on-hero">
          <Logo size={22} tone="dark" />
        </Link>
      </header>
      <main className="flex justify-center px-5 pb-16 pt-8 sm:pt-16">{children}</main>
    </div>
  );
};

export default AuthLayout;
