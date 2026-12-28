import { DurableObject } from "cloudflare:workers";
import { hitWindow, type Bucket, type RateLimitResult } from "../src/lib/fixed-window";

/** Counts the hits for one rate-limit key, e.g. `comment:203.0.113.7`. */
export class RateLimiter extends DurableObject {
  async hit(limit: number, windowMs: number): Promise<RateLimitResult> {
    const { kv } = this.ctx.storage;
    const previous = kv.get<Bucket>("bucket");
    const { bucket, result } = hitWindow(previous, limit, windowMs, Date.now());
    if (result.ok) kv.put("bucket", bucket);
    if (bucket.resetAt !== previous?.resetAt) await this.ctx.storage.setAlarm(bucket.resetAt);
    return result;
  }

  // The window is over: drop the storage, so idle keys cost nothing.
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
