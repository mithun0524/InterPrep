import { FREE_MONTHLY_INTERVIEWS } from "@/constants";

export function monthStartUtc(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export function nextResetUtc(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

export async function countStartedThisMonth(userId: string, now: Date = new Date()): Promise<number> {
  // lazy import: firebase admin needs env at import time, keep the month maths testable
  const { db } = await import("@/firebase/admin");
  const snap = await db
    .collection("interviews")
    .where("userId", "==", userId)
    .where("callStartedAt", ">=", monthStartUtc(now).toISOString())
    .count()
    .get();
  return snap.data().count;
}

export async function getUsage(userId: string) {
  const now = new Date();
  const used = await countStartedThisMonth(userId, now);
  const limit = FREE_MONTHLY_INTERVIEWS;
  return {
    used,
    limit,
    left: Math.max(0, limit - used),
    resetsOn: nextResetUtc(now).toISOString(),
  };
}
