"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  GithubAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type UserCredential,
} from "firebase/auth";

import { auth } from "@/firebase/client";
import { signIn } from "@/lib/actions/auth.action";
import { AuthCard, AuthField, GitHubIcon, GoogleIcon, authBtn, authInput } from "./auth/AuthCard";

type Mode = "sign-in" | "sign-up";
type Values = { name: string; email: string; password: string };
type Errors = Partial<Record<keyof Values, string>>;

const schema = (mode: Mode) =>
  z.object({
    name: mode === "sign-up" ? z.string().trim().min(1, "Enter your name.") : z.string(),
    email: z.string().trim().email("Enter a valid email."),
    // Only new passwords get the length rule; existing accounts may have shorter ones.
    password: mode === "sign-up" ? z.string().min(8, "Use at least 8 characters.") : z.string().min(1, "Enter your password."),
  });

// Firebase client error codes → one short line. null = stay quiet (user closed the popup).
function authError(error: unknown): string | null {
  const code = (error as { code?: string })?.code ?? "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null;
  if (code === "auth/email-already-in-use") return "An account with this email exists. Sign in instead.";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(code))
    return "Email or password is wrong.";
  if (code === "auth/account-exists-with-different-credential")
    return "This email already uses another sign-in method. Use that one.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a minute and try again.";
  if (code === "auth/popup-blocked") return "Your browser blocked the Google window. Allow pop-ups and try again.";
  if (code === "auth/network-request-failed") return "No connection. Check your network and try again.";
  return "Something went wrong. Try again.";
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"form" | "google" | "github" | null>(null);
  const isSignIn = mode === "sign-in";

  // Shared tail of every path: hand the ID token to the server, which creates the profile if
  // needed and sets the session cookie. Client auth state isn't kept; the cookie is the session.
  async function finish(cred: UserCredential, name?: string) {
    const res = await signIn({ idToken: await cred.user.getIdToken(), name });
    await firebaseSignOut(auth).catch(() => {});
    if (!res.success) throw Object.assign(new Error(res.message), { serverMessage: res.message });
    router.replace("/");
    router.refresh();
  }

  async function run(kind: "form" | "google" | "github", fn: () => Promise<void>) {
    setFormError(null);
    setBusy(kind);
    try {
      await fn();
    } catch (e) {
      const msg = (e as { serverMessage?: string }).serverMessage ?? authError(e);
      if (msg) setFormError(msg);
      setBusy(null);
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema(mode).safeParse(values);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) next[issue.path[0] as keyof Values] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    const { name, email, password } = parsed.data;
    run("form", async () => {
      const cred = isSignIn
        ? await signInWithEmailAndPassword(auth, email, password)
        : await createUserWithEmailAndPassword(auth, email, password);
      await finish(cred, isSignIn ? undefined : name);
    });
  };

  const onProvider = (kind: "google" | "github") =>
    run(kind, async () => {
      const provider = kind === "google" ? new GoogleAuthProvider() : new GithubAuthProvider();
      await finish(await signInWithPopup(auth, provider));
    });

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  return (
    <AuthCard
      title={isSignIn ? "Sign in to Candor" : "Create your Candor account"}
      sub={isSignIn ? "Welcome back." : "3 free interviews every month."}
      foot={
        isSignIn ? (
          <>New to Candor? <Link href="/sign-up" className="font-medium text-ink">Create an account</Link></>
        ) : (
          <>Have an account? <Link href="/sign-in" className="font-medium text-ink">Sign in</Link></>
        )
      }
    >
      {formError && (
        <div role="alert" className="mb-4 rounded-[9px] border border-bad/20 bg-[#fdf0ee] px-3 py-2.5 text-[13px] text-bad">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {(["google", "github"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => onProvider(kind)}
            disabled={!!busy}
            className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[9px] border border-ink/12 bg-white text-sm font-medium text-ink hover:bg-[#f5f4fb] disabled:cursor-default disabled:opacity-60"
          >
            {kind === "google" ? <GoogleIcon /> : <GitHubIcon />}
            {busy === kind ? "Opening..." : kind === "google" ? "Google" : "GitHub"}
          </button>
        ))}
      </div>

      <div className="my-[18px] flex items-center gap-3 text-xs text-ink-2 before:flex-1 before:border-t before:border-ink/12 after:flex-1 after:border-t after:border-ink/12">or</div>

      <form onSubmit={onSubmit} noValidate>
        {!isSignIn && (
          <AuthField label="Name" error={errors.name}>
            <input className={authInput(!!errors.name)} autoComplete="name" value={values.name} onChange={set("name")} />
          </AuthField>
        )}
        <AuthField label="Email" error={errors.email}>
          <input className={authInput(!!errors.email)} type="email" autoComplete="email" value={values.email} onChange={set("email")} />
        </AuthField>
        <AuthField
          label="Password"
          error={errors.password}
          password
          extra={isSignIn ? <Link href="/forgot-password" className="text-[13px] text-ink-2 hover:text-ink">Forgot password?</Link> : undefined}
        >
          {(show) => (
            <input
              className={authInput(!!errors.password, true)}
              type={show ? "text" : "password"}
              autoComplete={isSignIn ? "current-password" : "new-password"}
              value={values.password}
              onChange={set("password")}
            />
          )}
        </AuthField>
        <button type="submit" disabled={!!busy} className={authBtn}>
          {busy === "form" ? (isSignIn ? "Signing in..." : "Creating account...") : isSignIn ? "Sign in" : "Create account"}
        </button>
      </form>
    </AuthCard>
  );
}
