import { ReactNode } from "react";
import { redirect } from "next/navigation";

import { TopBar } from "./TopBar";
import { getUsage } from "@/lib/usage";
import { signOut } from "@/lib/actions/auth.action";

async function signOutAction() {
  "use server";
  await signOut();
  redirect("/sign-in");
}

// Shared by app/page.tsx (signed-in Home) and app/(app)/layout.tsx.
export async function AppShell({
  user,
  active,
  usage: given,
  children,
}: {
  user: User;
  active?: "home" | "progress";
  usage?: { left: number; limit: number };
  children: ReactNode;
}) {
  // Home already reads usage for its composer; take it rather than count twice.
  const usage = given ?? (await getUsage(user.id));
  return (
    <div className="min-h-screen bg-paper text-ink">
      <TopBar
        active={active}
        usage={usage}
        userInitial={(user.name.trim()[0] ?? "?").toUpperCase()}
        signOutAction={signOutAction}
      />
      {children}
    </div>
  );
}
