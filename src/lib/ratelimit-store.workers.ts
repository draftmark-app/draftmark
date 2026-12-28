import { exports } from "cloudflare:workers";
import type { RateLimitResult } from "./fixed-window";

/** Workers store: one Durable Object per key, so every instance shares its count. */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  try {
    return await exports.RateLimiter.getByName(key).hit(limit, windowMs);
  } catch (err) {
    // Every deploy resets running objects. Letting one request through is better
    // than failing a comment or a sign-in over an abuse counter.
    console.error("Rate limiter unavailable, allowing request", err);
    return { ok: true };
  }
}
