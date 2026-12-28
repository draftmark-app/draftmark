// Worker entry: vinext's handler, with a Prisma client scoped to each request.
import app from "vinext/server/fetch-handler";
import { withRequestPrisma } from "../src/lib/prisma.workers";
import { serveMissingStaticFile } from "./static-files";

export * from "vinext/server/fetch-handler";
export { RateLimiter } from "./rate-limiter";

type FetchHandler = {
  fetch(request: Request, env: object, ctx: unknown): Promise<Response>;
};

const handler = app as FetchHandler;

const worker: FetchHandler = {
  fetch: async (request, env, ctx) =>
    (await serveMissingStaticFile(request, env)) ??
    withRequestPrisma(() => handler.fetch(request, env, ctx)),
};

export default worker;
