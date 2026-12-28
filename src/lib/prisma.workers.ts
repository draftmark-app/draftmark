import { AsyncLocalStorage } from "node:async_hooks";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Workers build only (see vite.config.ts); Node uses prisma.ts.
//
// Workers forbids one request from waiting on another's I/O or promises. A
// shared client does exactly that: it batches findUnique calls made in the same
// tick, whichever request they came from, and the runtime then kills the waiting
// requests as "hung". So every request gets its own client, created on first use.
const requestScope = new AsyncLocalStorage<{ client?: PrismaClient }>();

export function withRequestPrisma<T>(fn: () => T): T {
  return requestScope.run({}, fn);
}

function requestClient(): PrismaClient {
  const scope = requestScope.getStore();
  if (!scope) throw new Error("Prisma was used outside a request");
  scope.client ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 5 }),
  });
  return scope.client;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const client = requestClient();
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
