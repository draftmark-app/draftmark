import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateLoginToken, hashToken } from "@/lib/tokens";
import { DISPOSABLE_EMAIL_ERROR, isDisposableEmail } from "@/lib/disposable-email";
import { sendMagicLinkEmail } from "@/lib/email";
import { findOrCreate } from "@/lib/find-or-create";
import { enforceRateLimit, LIMITS } from "@/lib/ratelimit";

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, LIMITS.login.bucket, LIMITS.login.limit, LIMITS.login.windowMs);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  if (!body?.email || typeof body.email !== "string") {
    return NextResponse.json(
      { error: "Email is required" },
      { status: 400 }
    );
  }

  const email = body.email.toLowerCase().trim();

  // Basic email validation
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Invalid email address" },
      { status: 400 }
    );
  }

  const findUser = () => prisma.user.findUnique({ where: { email } });
  let user = await findUser();
  if (!user) {
    if (await isDisposableEmail(email)) {
      return NextResponse.json({ error: DISPOSABLE_EMAIL_ERROR }, { status: 400 });
    }
    user = await findOrCreate(findUser, () => prisma.user.create({ data: { email } }));
  }

  // Create login token (15 min expiry)
  const rawToken = generateLoginToken();
  await prisma.loginToken.create({
    data: {
      userId: user.id,
      token: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  // Build magic link URL
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ||
    new URL(request.url).origin;
  const loginUrl = `${baseUrl}/api/auth/verify?token=${encodeURIComponent(rawToken)}`;

  await sendMagicLinkEmail(email, loginUrl);

  return NextResponse.json({ ok: true });
}
