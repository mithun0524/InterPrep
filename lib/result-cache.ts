// Tiny TTL map for short-lived results. Expired entries are pruned on every write, so it stays bounded
// by what was written within the longest TTL.
export type Cached<T> = { res: T; until: number };

export function cacheGet<T>(m: Map<string, Cached<T>>, key: string, now: number): T | undefined {
  const hit = m.get(key);
  return hit && hit.until > now ? hit.res : undefined;
}

export function cachePut<T>(m: Map<string, Cached<T>>, key: string, res: T, ttlMs: number, now: number) {
  for (const [k, v] of m) if (v.until <= now) m.delete(k);
  m.set(key, { res, until: now + ttlMs });
}
