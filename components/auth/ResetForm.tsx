"use client";

import Link from "next/link";
import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";

import { auth } from "@/firebase/client";
import { AuthCard, AuthField, authBtn, authInput } from "./AuthCard";

export function ResetForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) return setError("Enter a valid email.");
    setError(null);
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, value);
      setSentTo(value);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      // Same answer whether or not the account exists, so the form can't be used to find accounts.
      if (code === "auth/user-not-found") setSentTo(value);
      else if (code === "auth/too-many-requests") setError("Too many attempts. Wait a minute and try again.");
      else if (code === "auth/invalid-email") setError("Enter a valid email.");
      else setError("Couldn't send the email. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AuthCard title="Reset your password" sub="We'll email you a link to set a new one.">
        {sentTo && (
          <div role="status" className="mb-4 rounded-[9px] border border-ink/12 bg-[#f5f4fb] p-3 text-[13.5px] leading-normal">
            If an account exists for <b>{sentTo}</b>, a reset link is on its way. Check spam if it isn&apos;t there in a minute.
          </div>
        )}
        <form onSubmit={onSubmit} noValidate>
          <AuthField label="Email" error={error ?? undefined}>
            <input className={authInput(!!error)} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </AuthField>
          <button type="submit" disabled={busy} className={authBtn}>
            {busy ? "Sending..." : sentTo ? "Send again" : "Send reset link"}
          </button>
        </form>
      </AuthCard>
      <Link href="/sign-in" className="mt-4 block text-center text-[13.5px] text-ink-2 hover:text-ink">
        Back to sign in
      </Link>
    </>
  );
}
