"use client";

import { ReactNode, useState } from "react";

export const authInput = (err: boolean, withEye = false) =>
  `h-10 w-full rounded-[9px] border bg-white px-3 text-sm text-ink outline-none transition-shadow focus:border-[#8d82e6] focus:shadow-[0_0_0_3px_rgba(185,176,255,.45)] ${
    err ? "border-bad" : "border-ink/12"
  } ${withEye ? "pr-10" : ""}`;

export const authBtn =
  "mt-1.5 h-10 w-full cursor-pointer rounded-[9px] bg-ink text-sm font-medium text-white hover:bg-ink/90 disabled:cursor-default disabled:opacity-60";

export function AuthCard({ title, sub, foot, children }: { title: string; sub?: string; foot?: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-ink/12 bg-white shadow-[0_1px_2px_rgba(27,22,64,.04),0_12px_32px_rgba(27,22,64,.07)]">
      <div className="px-8 pb-[26px] pt-7 max-sm:px-5">
        <h1 className="text-center text-xl font-semibold tracking-[-0.01em]">{title}</h1>
        {sub && <p className="mb-6 mt-1 text-center text-sm text-ink-2">{sub}</p>}
        {children}
      </div>
      {foot && <div className="border-t border-ink/12 bg-[#f5f4fb] p-3.5 text-center text-[13.5px] text-ink-2">{foot}</div>}
    </div>
  );
}

type FieldChild = ReactNode | ((show: boolean) => ReactNode);

export function AuthField({
  label,
  error,
  extra,
  password,
  children,
}: {
  label: string;
  error?: string;
  extra?: ReactNode;
  password?: boolean;
  children: FieldChild;
}) {
  const [show, setShow] = useState(false);
  return (
    <label className="mb-3.5 block">
      <span className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[13px] font-medium">{label}</span>
        {extra}
      </span>
      <span className="relative block">
        {typeof children === "function" ? children(show) : children}
        {password && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-2 top-2 grid size-6 cursor-pointer place-items-center rounded text-ink/50 hover:text-ink"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
              {show && <path d="M3 3l18 18" />}
            </svg>
          </button>
        )}
      </span>
      {error && <span className="mt-1.5 block text-[12.5px] text-bad">{error}</span>}
    </label>
  );
}

export function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92a8.78 8.78 0 0 0 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

export function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="#1b1640" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
