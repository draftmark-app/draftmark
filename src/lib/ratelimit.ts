import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "./identity";
import { rateLimit } from "./ratelimit-store";

/**
 * Enforce a per-IP limit for a named bucket. Returns a 429 NextResponse when
 * exceeded, or null when the request may proceed. Disabled when
 * RATE_LIMIT_DISABLED is set (used by the integration test server).
 */
export async function enforceRateLimit(
  request: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number
): Promise<NextResponse | null> {
  // Explicit "1" only — avoids a footgun where RATE_LIMIT_DISABLED="0"/"false"
  // silently turns off a security control.
  if (process.env.RATE_LIMIT_DISABLED === "1") return null;

  const ip = getClientIp(request);
  const result = await rateLimit(`${bucket}:${ip}`, limit, windowMs);
  if (result.ok) return null;

  return NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    { status: 429, headers: { "Retry-After": String(result.retryAfter) } }
  );
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Central place for the per-IP limits, so they're easy to see and tune. */
export const LIMITS = {
  createDoc: { bucket: "create-doc", limit: 30, windowMs: 10 * MINUTE },
  createCollection: { bucket: "create-collection", limit: 30, windowMs: 10 * MINUTE },
  register: { bucket: "register", limit: 5, windowMs: HOUR },
  login: { bucket: "login", limit: 10, windowMs: HOUR },
  comment: { bucket: "comment", limit: 60, windowMs: 10 * MINUTE },
  commentBatch: { bucket: "comment-batch", limit: 20, windowMs: 10 * MINUTE },
  react: { bucket: "react", limit: 100, windowMs: 10 * MINUTE },
  review: { bucket: "review", limit: 60, windowMs: 10 * MINUTE },
} as const;
