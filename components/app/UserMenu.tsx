"use client";

import { useEffect, useRef, useState } from "react";

export function UserMenu({
  initial,
  signOutAction,
}: {
  initial: string;
  signOutAction?: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid size-8 cursor-pointer place-items-center rounded-full bg-ink text-[13px] font-semibold text-paper"
      >
        {initial}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-20 min-w-36 rounded-xl border border-ink/10 bg-paper p-1 shadow-lg">
          <form action={signOutAction}>
            <button
              type="submit"
              disabled={!signOutAction}
              className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-soft disabled:cursor-default disabled:opacity-50"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
