"use client";

import { useEffect, useRef, useState } from "react";

export function UserMenu({
  name,
  email,
  signOutAction,
}: {
  name: string;
  email: string;
  signOutAction?: () => Promise<void>;
}) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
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
        <div className="absolute right-0 top-10 z-20 w-60 rounded-xl border border-ink/12 bg-white p-1.5 shadow-[0_12px_32px_rgba(27,22,64,.1)]">
          <div className="mb-1.5 border-b border-ink/12 px-2.5 pb-2.5 pt-2">
            <p className="truncate text-sm font-medium text-ink">{name}</p>
            {email && <p className="truncate text-[13px] text-ink-2">{email}</p>}
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              disabled={!signOutAction}
              className="w-full cursor-pointer rounded-[7px] px-2.5 py-2 text-left text-sm text-ink hover:bg-[#f5f4fb] disabled:cursor-default disabled:opacity-50"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
