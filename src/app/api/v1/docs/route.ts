import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateSlug, generateSeoSlug } from "@/lib/slug";
import { generateMagicToken, generateApiKey, generateShareToken, hashToken } from "@/lib/tokens";
import { extractTitleFromContent } from "@/lib/markdown";
import { getAuthenticatedUser, canAccessPrivateResources, checkWebLinks } from "@/lib/auth";
import { enforceRateLimit, LIMITS } from "@/lib/ratelimit";
import { validateContent, validateTitle, validateVersionNote, validateMeta } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, LIMITS.createDoc.bucket, LIMITS.createDoc.limit, LIMITS.createDoc.windowMs);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Request body required" }, { status: 400 });
  }

  const {
    content,
    visibility = "public",
    title,
    version_note,
    expected_reviews,
    review_deadline,
    meta,
  } = body;

  const validationError =
    validateContent(content) ??
    validateTitle(title) ??
    validateVersionNote(version_note) ??
    validateMeta(meta);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  if (visibility !== "public" && visibility !== "private") {
    return NextResponse.json(
      { error: "Visibility must be 'public' or 'private'" },
      { status: 400 }
    );
  }

  // Get authenticated user (via account API key or session cookie)
  const user = await getAuthenticatedUser(request);

  // Private docs require an authenticated account
  if (visibility === "private" && !user) {
    return NextResponse.json(
      { error: "Authentication required to create private documents. Sign in or use an account API key (acct_...)." },
      { status: 401 }
    );
  }

  // Unverified accounts lose private doc access after 24h
  if (visibility === "private" && user && !canAccessPrivateResources(user)) {
    return NextResponse.json(
      { error: "Email verification required. Verify your email to continue creating private documents." },
      { status: 403 }
    );
  }

  const linksRejected = checkWebLinks(request, user, content);
  if (linksRejected) return linksRejected;

  const slug = generateSlug();
  const rawMagicToken = generateMagicToken();
  const rawApiKey = generateApiKey();
  const rawShareToken = visibility === "private" ? generateShareToken() : null;
  const resolvedTitle = title || extractTitleFromContent(content) || null;

  // Validate optional review lifecycle fields
  if (expected_reviews !== undefined && (!Number.isInteger(expected_reviews) || expected_reviews < 1)) {
    return NextResponse.json(
      { error: "expected_reviews must be a positive integer" },
      { status: 400 }
    );
  }

  if (review_deadline !== undefined) {
    const deadline = new Date(review_deadline);
    if (isNaN(deadline.getTime())) {
      return NextResponse.json(
        { error: "review_deadline must be a valid ISO 8601 date" },
        { status: 400 }
      );
    }
  }

  // Generate SEO-friendly slug from title for public docs
  const seoSlug = resolvedTitle && visibility === "public"
    ? await generateSeoSlug(resolvedTitle, slug)
    : null;

  // createMany, because D1 can only commit writes whose result isn't needed
  // before the commit (see d1-adapter.ts).
  const id = randomUUID();
  await prisma.$transaction([
    prisma.doc.createMany({
      data: [
        {
          id,
          slug,
          seoSlug,
          title: resolvedTitle,
          content,
          visibility,
          magicToken: hashToken(rawMagicToken),
          apiKey: hashToken(rawApiKey),
          shareToken: rawShareToken,
          expectedReviews: expected_reviews ?? null,
          reviewDeadline: review_deadline ? new Date(review_deadline) : null,
          meta: meta ?? undefined,
          userId: user?.id ?? null,
        },
      ],
    }),
    prisma.docVersion.createMany({
      data: [{ docId: id, content, versionNote: version_note || null, versionNumber: 1 }],
    }),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
  const docUrl = `${baseUrl}/share/${slug}`;

  return NextResponse.json(
    {
      slug,
      url: docUrl,
      magic_token: rawMagicToken,
      api_key: rawApiKey,
      ...(rawShareToken && {
        share_token: rawShareToken,
        share_url: `${docUrl}?token=${encodeURIComponent(rawShareToken)}`,
      }),
    },
    { status: 201 }
  );
}
