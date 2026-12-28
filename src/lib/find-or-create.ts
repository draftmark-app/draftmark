export function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === "P2002";
}

/**
 * Prisma runs an upsert with an empty update as a read and then an insert, so of
 * two identical requests at the same moment (a double click), one fails on the
 * unique index. Here the loser returns the winner's row instead.
 */
export async function findOrCreate<T>(
  find: () => Promise<T | null>,
  create: () => Promise<T>
): Promise<T> {
  const existing = await find();
  if (existing) return existing;
  try {
    return await create();
  } catch (err) {
    const winner = isUniqueViolation(err) ? await find() : null;
    if (!winner) throw err;
    return winner;
  }
}
