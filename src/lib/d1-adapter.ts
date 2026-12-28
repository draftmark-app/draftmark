import { PrismaD1 } from "@prisma/adapter-d1";
import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";

/**
 * Prisma's D1 adapter with transactions that are actually atomic.
 *
 * D1 has no interactive transactions, so the stock adapter runs each statement
 * of a transaction on its own and a failure leaves the earlier ones in place.
 * D1's `batch()` is atomic, but takes every statement up front. So the writes of
 * a transaction are held back and sent as one batch on commit.
 *
 * That only works for writes whose result nobody needs before the commit:
 * createMany, updateMany and deleteMany. Writes that return rows (create, update,
 * nested writes) can't wait, so one is allowed if it is the transaction's only
 * write, which is how Prisma runs an upsert. A second write throws: that code
 * would not be atomic, and has to be rewritten with the calls above.
 */
export function atomicD1(db: D1Database) {
  const base = new PrismaD1(db);
  return {
    provider: "sqlite" as const,
    adapterName: base.adapterName,
    async connect() {
      const adapter = await base.connect();
      adapter.startTransaction = async () => {
        const writes: D1PreparedStatement[] = [];
        const recorder = await new PrismaD1(recordWrites(db, writes)).connect();
        return {
          provider: recorder.provider,
          adapterName: recorder.adapterName,
          options: { usePhantomQuery: true },
          queryRaw: (query) => recorder.queryRaw(query),
          executeRaw: (query) => recorder.executeRaw(query),
          commit: async () => {
            if (writes.length > 0) await db.batch(writes);
          },
          rollback: async () => {},
        };
      };
      return adapter;
    },
  };
}

/** A D1Database that queues writes in `writes` and passes reads through. */
function recordWrites(db: D1Database, writes: D1PreparedStatement[]): D1Database {
  let wroteDirectly = false;

  function assertAtomic(ok: boolean, sql: string) {
    if (ok) return;
    throw new Error(
      "Not atomic on D1: use createMany, updateMany or deleteMany for every write in this " +
        `transaction, after any reads (${sql.slice(0, 80)})`
    );
  }

  return {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          const statement = db.prepare(sql).bind(...args);
          return {
            // executeRaw: only the affected-row count is lost, reported as 0.
            async run() {
              assertAtomic(!wroteDirectly, sql);
              writes.push(statement);
              return { meta: { changes: 0 } };
            },
            // queryRaw: a read, or a write that returns rows.
            async raw(options: { columnNames: true }) {
              const isRead = /^\s*SELECT\b/i.test(sql);
              assertAtomic(writes.length === 0 && (isRead || !wroteDirectly), sql);
              if (!isRead) wroteDirectly = true;
              return statement.raw(options);
            },
          };
        },
      };
    },
  } as unknown as D1Database;
}
