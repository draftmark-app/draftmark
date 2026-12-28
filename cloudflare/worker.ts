// Worker entry: vinext's handler, with a Prisma client scoped to each request.
import app from "vinext/server/fetch-handler";
import { withRequestPrisma } from "../src/lib/prisma.workers";

export * from "vinext/server/fetch-handler";
export { RateLimiter } from "./rate-limiter";

type FetchHandler = {
  fetch(request: Request, env: unknown, ctx: unknown): Promise<Response>;
};

const handler = app as FetchHandler;

const worker: FetchHandler = {
  fetch: (request, env, ctx) => withRequestPrisma(() => handler.fetch(request, env, ctx)),
};

export default worker;
