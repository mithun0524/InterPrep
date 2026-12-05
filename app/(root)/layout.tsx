import Link from "next/link";
import Image from "next/image";
import { ReactNode } from "react";
import { redirect } from "next/navigation";

import { isAuthenticated, signOut } from "@/lib/actions/auth.action";

const Layout = async ({ children }: { children: ReactNode }) => {
  const isUserAuthenticated = await isAuthenticated();
  if (!isUserAuthenticated) redirect("/sign-in");

  return (
    <div className="root-layout">
      <nav className="nav-enhanced flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 nav-brand">
          <Image src="/logo.svg" alt="InterPrep Logo" width={38} height={32} />
          <h2 className="text-primary-100 gradient-text">InterPrep</h2>
        </Link>

        <form
          action={async () => {
            "use server";
            await signOut();
            redirect("/sign-in");
          }}
        >
          <button type="submit" className="btn-secondary text-sm">
            Sign out
          </button>
        </form>
      </nav>

      {children}
    </div>
  );
};

export default Layout;
