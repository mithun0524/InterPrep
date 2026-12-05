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

export async function signUp(params: SignUpParams) {
  const { idToken } = params;
  const name = params.name?.trim().slice(0, 80);

  if (!name || name.length < 3) {
    return { success: false, message: "Please enter a valid name." };
  }

  try {
    // Identity comes from the verified token, never from the client.
    const { uid, email } = await auth.verifyIdToken(idToken);

    const userRef = db.collection("users").doc(uid);
    const userRecord = await userRef.get();
    if (userRecord.exists)
      return {
        success: false,
        message: "User already exists. Please sign in.",
      };

    await userRef.set({ name, email: email ?? "" });

    return {
      success: true,
      message: "Account created successfully. Please sign in.",
    };
  } catch (error) {
    console.error("Error creating user:", error);
    return {
      success: false,
      message: "Failed to create account. Please try again.",
    };
  }
}

export async function signIn(params: SignInParams) {
  try {
    await setSessionCookie(params.idToken);
    return { success: true, message: "Signed in successfully." };
  } catch (error) {
    console.error("Error signing in:", error);
    return {
      success: false,
      message: "Failed to log into account. Please try again.",
    };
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
