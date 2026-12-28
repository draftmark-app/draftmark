import { hitWindow, type Bucket, type RateLimitResult } from "./fixed-window";

/**
 * Node store: a process-local Map, which fits a single-instance deployment. No
 * extra infra and no per-request DB write; counters reset on deploy, which is
 * acceptable for abuse mitigation. The Workers build swaps in
 * ratelimit-store.workers.ts, because it runs as many short-lived instances.
 */
const store = new Map<string, Bucket>();

export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): Promise<RateLimitResult> {
  // Opportunistic cleanup so the map can't grow unbounded.
  if (store.size > 10_000) {
    for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
  }

  const { bucket, result } = hitWindow(store.get(key), limit, windowMs, now);
  store.set(key, bucket);
  return result;
}

/** Test-only: clear all buckets. */
export function __resetRateLimit() {
  store.clear();
}
