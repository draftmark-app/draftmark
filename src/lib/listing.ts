import type { Prisma } from "@/generated/prisma/client";

/** How long an account waits before its docs are listed. Time to remove spam. */
const WAIT_MS = 7 * 24 * 60 * 60 * 1000;

/** When the docs of an account confirmed at this time are listed. */
export function listedFrom(emailVerifiedAt: Date): Date {
  return new Date(emailVerifiedAt.getTime() + WAIT_MS);
}

const confirmedBefore = () => new Date(Date.now() - WAIT_MS);

/**
 * Docs that may be shown on Explore and to search engines: public ones whose
 * account confirmed its email at least a week ago.
 */
export function listedDocs() {
  return {
    visibility: "public",
    user: { is: { emailVerifiedAt: { lte: confirmedBefore() } } },
  } satisfies Prisma.DocWhereInput;
}

/** The same rule, for the author of a public doc that is already loaded. */
export function isListedAuthor(user: { emailVerifiedAt: Date | null } | null): boolean {
  return !!user?.emailVerifiedAt && user.emailVerifiedAt <= confirmedBefore();
}
