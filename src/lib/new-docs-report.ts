import { sendNewDocsEmail } from "./email";
import { listedFrom } from "./listing";
import { prisma } from "./prisma";

// Twice the wait in listing.ts, to also catch accounts that sit it out first.
const ACCOUNT_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_DOCS = 100;

/**
 * Emails the public docs of new accounts, so spam can be removed early. Each doc
 * is reported once; without any new ones, nothing is sent.
 */
export async function sendNewDocsReport(to: string): Promise<void> {
  const docs = await prisma.doc.findMany({
    where: {
      visibility: "public",
      reportedAt: null,
      user: { is: { emailVerifiedAt: { gt: new Date(Date.now() - ACCOUNT_AGE_MS) } } },
    },
    orderBy: { createdAt: "desc" },
    // Any others follow in the next report.
    take: MAX_DOCS,
    select: {
      id: true,
      slug: true,
      title: true,
      user: { select: { email: true, emailVerifiedAt: true } },
    },
  });
  if (docs.length === 0) return;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://draftmark.app";
  await sendNewDocsEmail(
    to,
    docs.map((doc) => ({
      title: doc.title?.trim() || "Untitled",
      url: `${baseUrl}/share/${doc.slug}`,
      author: doc.user!.email,
      listedFrom: listedFrom(doc.user!.emailVerifiedAt!),
    }))
  );
  // After sending, so a failed email is tried again the next day.
  await prisma.doc.updateMany({
    where: { id: { in: docs.map((doc) => doc.id) } },
    data: { reportedAt: new Date() },
  });
}
