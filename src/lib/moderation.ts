import { prisma } from "./prisma";

/**
 * Whether a signed-in user may delete other people's public docs: the account
 * of MODERATION_EMAIL. Pass the user of the session, never of an API key, so an
 * agent holding that account's key can't.
 */
export async function isModerator(sessionUserId: string | undefined): Promise<boolean> {
  const email = process.env.MODERATION_EMAIL;
  if (!email || !sessionUserId) return false;
  const user = await prisma.user.findUnique({
    where: { id: sessionUserId },
    select: { email: true, emailVerifiedAt: true },
  });
  return !!user?.emailVerifiedAt && user.email === email.toLowerCase();
}
