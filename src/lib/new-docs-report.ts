import { sendNewDocsEmail } from "./email";
import { listedFrom } from "./listing";
import { prisma } from "./prisma";

// Twice the wait in listing.ts: with a weekly email, a doc published during its
// account's wait always shows up in one, even if it is listed by then.
const ACCOUNT_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_DOCS = 100;

/** Emails the public docs of new accounts, so spam can be removed early. */
export async function sendNewDocsReport(to: string): Promise<void> {
  const where = {
    visibility: "public",
    user: { is: { emailVerifiedAt: { gt: new Date(Date.now() - ACCOUNT_AGE_MS) } } },
  };
  const docs = await prisma.doc.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: MAX_DOCS,
    select: {
      slug: true,
      title: true,
      user: { select: { email: true, emailVerifiedAt: true } },
    },
  });
  if (docs.length === 0) return;

  const total = docs.length < MAX_DOCS ? docs.length : await prisma.doc.count({ where });
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://draftmark.app";
  await sendNewDocsEmail(to, {
    total,
    docs: docs.map((doc) => ({
      title: doc.title?.trim() || "Untitled",
      url: `${baseUrl}/share/${doc.slug}`,
      author: doc.user!.email,
      listedFrom: listedFrom(doc.user!.emailVerifiedAt!),
    })),
  });
}
