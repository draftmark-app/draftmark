import { PrismaD1 } from "@prisma/adapter-d1";
import type { D1Database } from "@cloudflare/workers-types";
// Aliased to the D1 client by vitest.config.ts, as vite.config.ts does.
import { PrismaClient } from "@/generated/prisma/client";

// Stands in for "@/lib/prisma" when the integration tests run against the
// Workers build (vitest project "integration-workers"). It reaches the D1
// database of the local Worker through the API that `vite preview` serves, so
// rows are read and written with the same encoding the Worker uses.
const API = `${process.env.TEST_BASE_URL}/cdn-cgi/local/explorer/api/d1/database/${process.env.TEST_D1_ID}/raw`;

async function run(sql: string, params: unknown[]) {
  // The local API only accepts string parameters, so send them all as one JSON
  // array and unpack it in SQL, which keeps numbers and nulls as they are.
  let index = 0;
  const unpacked = sql.replace(/\?/g, () => `json_extract(?1, '$[${index++}]')`);
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(
      index > 0 ? { sql: unpacked, params: [JSON.stringify(params)] } : { sql }
    ),
  });
  const body = await res.json();
  // Same message format as the D1 binding, which the adapter parses.
  if (!body.success) throw new Error(`D1_ERROR: ${body.errors[0].message}`);
  return body.result[0];
}

const db = {
  prepare: (sql: string) => ({
    bind: (...params: unknown[]) => ({
      run: () => run(sql, params),
      raw: async () => {
        const { results } = await run(sql, params);
        return [results.columns, ...results.rows];
      },
    }),
  }),
} as unknown as D1Database;

export const prisma = new PrismaClient({ adapter: new PrismaD1(db) });
