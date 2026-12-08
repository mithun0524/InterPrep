import { ReactNode } from "react";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/AppShell";
import { getCurrentUser } from "@/lib/actions/auth.action";

const Layout = async ({ children }: { children: ReactNode }) => {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  return <AppShell user={user}>{children}</AppShell>;
};

export default Layout;
