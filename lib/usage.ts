import "server-only";

import { cache } from "react";

import { FREE_MONTHLY_INTERVIEWS } from "@/constants";

export function monthStartUtc(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export function nextResetUtc(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

// Shared by the usage read and attachCall's transaction. Index: interviews(userId ASC, callStartedAt ASC).
export async function startedThisMonthQuery(userId: string, now: Date = new Date()) {
  // lazy import: firebase admin needs env at import time, keep the month maths testable
  const { db } = await import("@/firebase/admin");
  return db
    .collection("interviews")
    .where("userId", "==", userId)
    .where("callStartedAt", ">=", monthStartUtc(now).toISOString())
    .count();
}

export async function countStartedThisMonth(userId: string, now: Date = new Date()): Promise<number> {
  const snap = await (await startedThisMonthQuery(userId, now)).get();
  return snap.data().count;
}

// Request-cached: the (app) layout and a page can both ask without a second count read.
export const getUsage = cache(async (userId: string) => {
  const now = new Date();
  const used = await countStartedThisMonth(userId, now);
  const limit = FREE_MONTHLY_INTERVIEWS;
  return {
    used,
    limit,
    left: Math.max(0, limit - used),
    resetsOn: nextResetUtc(now).toISOString(),
  };
});
