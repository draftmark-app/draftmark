import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { findDocWithReadAccess, checkAcceptingFeedback, getAuthenticatedUser } from "@/lib/auth";
import { feedbackIdentity } from "@/lib/identity";
import { enforceRateLimit, LIMITS } from "@/lib/ratelimit";
import { findOrCreate } from "@/lib/find-or-create";

type RouteContext = { params: Promise<{ slug: string }> };

const VALID_EMOJIS = ["thumbs_up", "check", "thinking", "cross"] as const;

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { slug } = await params;
  const { doc, authorized } = await findDocWithReadAccess(slug, request);

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  if (!authorized) {
    return NextResponse.json(
      { error: "API key required for private documents" },
      { status: 401 }
    );
  }

  const reactions = await prisma.reaction.groupBy({
    by: ["emoji"],
    where: { docId: doc.id },
    _count: { emoji: true },
  });

  const counts: Record<string, number> = {};
  for (const emoji of VALID_EMOJIS) {
    counts[emoji] = 0;
  }
  for (const r of reactions) {
    counts[r.emoji] = r._count.emoji;
  }

  return NextResponse.json({ reactions: counts });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { slug } = await params;
  const limited = await enforceRateLimit(request, LIMITS.react.bucket, LIMITS.react.limit, LIMITS.react.windowMs);
  if (limited) return limited;

  const { doc, authorized } = await findDocWithReadAccess(slug, request);

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  if (!authorized) {
    return NextResponse.json(
      { error: "API key required for private documents" },
      { status: 401 }
    );
  }

  // Check if doc is accepting feedback
  const feedbackCheck = checkAcceptingFeedback(doc);
  if (feedbackCheck) return feedbackCheck;

  const body = await request.json().catch(() => null);
  if (!body || !body.emoji) {
    return NextResponse.json(
      { error: "emoji is required" },
      { status: 400 }
    );
  }

  if (!VALID_EMOJIS.includes(body.emoji)) {
    return NextResponse.json(
      { error: `Invalid emoji. Must be one of: ${VALID_EMOJIS.join(", ")}` },
      { status: 400 }
    );
  }

  // Dedup identity is derived server-side, never from the client, so a caller
  // can't mint unlimited reactions by varying a localStorage id. Authenticated
  // callers dedup by account; anonymous callers by client IP.
  const user = await getAuthenticatedUser(request);
  const identifier = user ? `acct:${user.id}` : feedbackIdentity(request);

  // If it already exists, return the existing one (dedup)
  const key = { docId: doc.id, emoji: body.emoji as string, identifier };
  const reaction = await findOrCreate(
    () => prisma.reaction.findUnique({ where: { docId_emoji_identifier: key } }),
    () => prisma.reaction.create({ data: key })
  );

  return NextResponse.json(
    {
      id: reaction.id,
      emoji: reaction.emoji,
      created_at: reaction.createdAt.toISOString(),
    },
    { status: 201 }
  );
}
