import { env } from "cloudflare:workers";
import type { Email } from "./email-transport";

/**
 * Workers transport: Cloudflare Email Sending. The binding is missing in tests
 * and in most previews (see cloudflare.config.ts), where emails are only logged.
 */
export async function deliver(email: Email): Promise<boolean> {
  if (!env.EMAIL) return false;
  await env.EMAIL.send(email);
  return true;
}
