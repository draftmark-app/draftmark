// The parts of `cloudflare:workers` this app uses. The full runtime types would
// replace the DOM types that the rest of the app is checked against.
declare module "cloudflare:workers" {
  import type { D1Database, DurableObjectState } from "@cloudflare/workers-types";
  import type { RateLimitResult } from "@/lib/fixed-window";
  import type { Email } from "@/lib/email-transport";

  export const env: {
    DB: D1Database;
    EMAIL?: { send(email: Email): Promise<{ messageId: string }> };
  };

  export const exports: {
    RateLimiter: {
      getByName(name: string): {
        hit(limit: number, windowMs: number): Promise<RateLimitResult>;
      };
    };
  };

  export abstract class DurableObject {
    constructor(ctx: DurableObjectState, env: unknown);
    protected ctx: DurableObjectState;
  }
}
