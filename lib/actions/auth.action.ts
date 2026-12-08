"use server";

import { cookies } from "next/headers";
import { cache } from "react";

import { auth, db } from "@/firebase/admin";

// Session duration (1 week)
const SESSION_DURATION = 60 * 60 * 24 * 7;

async function setSessionCookie(idToken: string) {
  const cookieStore = await cookies();

  // createSessionCookie verifies the ID token and requires a recent sign-in.
  const sessionCookie = await auth.createSessionCookie(idToken, {
    expiresIn: SESSION_DURATION * 1000,
  });

  cookieStore.set("session", sessionCookie, {
    maxAge: SESSION_DURATION,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });
}

// One entry for email sign-in, email sign-up and Google: verify the token, make sure a profile
// exists (sign-up passes a name; Google and older accounts fall back to the token's name), then
// start the session. Identity comes from the verified token, never from the client.
export async function signIn(params: SignInParams) {
  try {
    const { uid, email, name: tokenName } = await auth.verifyIdToken(params.idToken);
    const ref = db.collection("users").doc(uid);
    if (!(await ref.get()).exists) {
      const name =
        params.name?.trim().slice(0, 80) ||
        (typeof tokenName === "string" && tokenName.trim()) ||
        (email ?? "").split("@")[0] ||
        "You";
      await ref.set({ name, email: email ?? "" });
    }
    await setSessionCookie(params.idToken);
    return { success: true as const };
  } catch (error) {
    console.error("Error signing in:", error);
    return { success: false as const, message: "Couldn't sign you in. Try again." };
  }
}

export async function signOut() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session")?.value;

  if (sessionCookie) {
    try {
      const { uid } = await auth.verifySessionCookie(sessionCookie);
      // Invalidate every session for this user, not just this browser's cookie.
      await auth.revokeRefreshTokens(uid);
    } catch {
      // Cookie already invalid; deleting it below is enough.
    }
  }

  cookieStore.delete("session");
}

// Request-cached like getUsage: layout and page both ask without a second session check + user read.
// Wrapped, because a "use server" file may only export async functions.
export async function getCurrentUser(): Promise<User | null> {
  return currentUser();
}

const currentUser = cache(async (): Promise<User | null> => {
  const cookieStore = await cookies();

  const sessionCookie = cookieStore.get("session")?.value;
  if (!sessionCookie) return null;

  try {
    const decodedClaims = await auth.verifySessionCookie(sessionCookie, true);

    const userRecord = await db
      .collection("users")
      .doc(decodedClaims.uid)
      .get();
    if (!userRecord.exists) return null;

    return {
      ...userRecord.data(),
      id: userRecord.id,
    } as User;
  } catch {
    // Invalid, expired or revoked session
    return null;
  }
});

export async function isAuthenticated() {
  const user = await getCurrentUser();
  return !!user;
}
