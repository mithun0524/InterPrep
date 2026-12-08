import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { NavLinks } from "./NavLinks";
import { UserMenu } from "./UserMenu";

export function TopBar({
  active,
  usage,
  user,
  signOutAction,
}: {
  active?: "home" | "progress";
  usage: { left: number; limit: number };
  user: { name: string; email: string };
  signOutAction?: () => Promise<void>;
}) {
  return (
    <header className="mx-auto flex max-w-[1120px] items-center gap-7 px-10 py-[22px] max-sm:gap-4 max-sm:px-5">
      <Link href="/" className="mr-auto text-ink">
        <Logo size={20} tone="light" />
      </Link>
      <NavLinks active={active} />
      <div className="flex items-center gap-2.5 border-l border-ink/10 pl-[22px] max-sm:pl-4">
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: usage.limit }, (_, i) => (
            <i
              key={i}
              className={`size-2 rounded-[2px] ${i < usage.left ? "bg-accent" : "bg-ink/15"}`}
            />
          ))}
        </div>
        <span className="text-[13px] text-ink-2 max-sm:hidden">
          {usage.left} of {usage.limit} left this month
        </span>
      </div>
      <UserMenu name={user.name} email={user.email} signOutAction={signOutAction} />
    </header>
  );
}
