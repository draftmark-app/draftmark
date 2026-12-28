export type Bucket = { count: number; resetAt: number };

export type RateLimitResult = { ok: true } | { ok: false; retryAfter: number };

/** Count one hit against `bucket`, starting a new window if it has none open. */
export function hitWindow(
  bucket: Bucket | undefined,
  limit: number,
  windowMs: number,
  now: number
): { bucket: Bucket; result: RateLimitResult } {
  if (!bucket || bucket.resetAt <= now) {
    return { bucket: { count: 1, resetAt: now + windowMs }, result: { ok: true } };
  }
  if (bucket.count >= limit) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return { bucket, result: { ok: false, retryAfter } };
  }
  return { bucket: { ...bucket, count: bucket.count + 1 }, result: { ok: true } };
}
