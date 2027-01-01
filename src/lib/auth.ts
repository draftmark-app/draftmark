import { after, NextRequest, NextResponse } from "next/server";
import { hashToken, safeCompare } from "./tokens";
import { prisma } from "./prisma";
import { getSessionFromRequest } from "./session";
import { findWebLinks } from "./web-links";

type AuthResult =
  | { authorized: true; doc: Awaited<ReturnType<typeof prisma.doc.findUnique>> }
  | { authorized: false; error: string; status: number };

type CollectionAuthResult =
  | { authorized: true; collection: Awaited<ReturnType<typeof prisma.collection.findUnique>> }
  | { authorized: false; error: string; status: number };

export async function authorizeWithMagicToken(
  request: NextRequest,
  slug: string
): Promise<AuthResult> {
  // All magic-token sources are checked independently so a stray/wrong ?token=
  // in the URL can't shadow a valid header or cookie.
  const candidates = [
    request.headers.get("x-magic-token"),
    new URL(request.url).searchParams.get("token"),
    request.cookies.get(`dm_tok_${slug}`)?.value ?? null,
  ].filter((t): t is string => !!t);

  if (candidates.length === 0) {
    return { authorized: false, error: "Magic token required", status: 401 };
  }

  const doc = await prisma.doc.findUnique({ where: { slug } });
  if (!doc) {
    return { authorized: false, error: "Document not found", status: 404 };
  }

  if (!candidates.some((t) => doc.magicToken === hashToken(t))) {
    return { authorized: false, error: "Invalid magic token", status: 403 };
  }

  return { authorized: true, doc };
}

export async function authorizeWithApiKey(
  request: NextRequest,
  slug: string
): Promise<AuthResult> {
  const authHeader = request.headers.get("authorization");
  const apiKey = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!apiKey) {
    return { authorized: false, error: "API key required", status: 401 };
  }

  const doc = await prisma.doc.findUnique({ where: { slug } });
  if (!doc) {
    return { authorized: false, error: "Document not found", status: 404 };
  }

  if (doc.apiKey !== hashToken(apiKey)) {
    return { authorized: false, error: "Invalid API key", status: 403 };
  }

  return { authorized: true, doc };
}

export async function authorizeCollectionWithMagicToken(
  request: NextRequest,
  slug: string
): Promise<CollectionAuthResult> {
  const magicToken =
    request.headers.get("x-magic-token") ||
    new URL(request.url).searchParams.get("token");

  if (!magicToken) {
    return { authorized: false, error: "Magic token required", status: 401 };
  }

  const collection = await prisma.collection.findUnique({ where: { slug } });
  if (!collection) {
    return { authorized: false, error: "Collection not found", status: 404 };
  }

  if (collection.magicToken !== hashToken(magicToken)) {
    return { authorized: false, error: "Invalid magic token", status: 403 };
  }

  return { authorized: true, collection };
}

const VERIFICATION_GRACE_PERIOD_MS = 24 * 60 * 60 * 1000; // 24 hours

type AuthenticatedUser = {
  id: string;
  email: string;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  pixelvaultKey: string | null;
};

const USER_FIELDS = { id: true, email: true, emailVerifiedAt: true, createdAt: true, pixelvaultKey: true } as const;

/**
 * Get the authenticated user from session cookie or account API key (acct_ prefix).
 * Returns the user or null if not authenticated.
 */
export async function getAuthenticatedUser(
  request: NextRequest
): Promise<AuthenticatedUser | null> {
  // 1. Check account API key (acct_ prefix in Bearer header)
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (bearerToken?.startsWith("acct_")) {
    const hashed = hashToken(bearerToken);
    const accountKey = await prisma.accountApiKey.findUnique({
      where: { key: hashed },
      include: {
        user: { select: USER_FIELDS },
      },
    });
    if (accountKey) {
      // Best-effort last-used timestamp, once the response is sent.
      after(() =>
        prisma.accountApiKey
          .update({ where: { id: accountKey.id }, data: { lastUsedAt: new Date() } })
          .catch(() => {})
      );
      return accountKey.user;
    }
  }

  // 2. Check session cookie
  const session = await getSessionFromRequest(request);
  if (session) {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: USER_FIELDS,
    });
    return user;
  }

  return null;
}

/**
 * Check if an unverified account has exceeded the 24h grace period.
 * Returns true if the account can access private resources.
 */
export function canAccessPrivateResources(user: AuthenticatedUser): boolean {
  if (user.emailVerifiedAt) return true;
  return Date.now() - user.createdAt.getTime() < VERIFICATION_GRACE_PERIOD_MS;
}

/**
 * Check if the authenticated user owns a doc (by userId match).
 */
export async function isAccountOwner(
  request: NextRequest,
  doc: { userId: string | null }
): Promise<boolean> {
  if (!doc.userId) return false;
  const user = await getAuthenticatedUser(request);
  return user?.id === doc.userId;
}

/**
 * True when the request is made by the doc's owner — either a valid magic token
 * holder (any independent source: header, ?token=, or the per-doc cookie) or the
 * authenticated account owner. Used to suppress self-notifications: don't email
 * an owner about a comment they posted themselves.
 */
export async function isDocOwner(
  request: NextRequest,
  doc: { slug: string; magicToken: string; userId: string | null },
  // Callers that already resolved the authenticated user pass it here to avoid a
  // second getAuthenticatedUser round-trip (and duplicate API-key lastUsedAt writes).
  resolvedUser?: AuthenticatedUser | null
): Promise<boolean> {
  const url = new URL(request.url);
  const magicCandidates = [
    request.headers.get("x-magic-token"),
    url.searchParams.get("token"),
    request.cookies.get(`dm_tok_${doc.slug}`)?.value ?? null,
  ].filter((t): t is string => !!t);
  if (magicCandidates.some((t) => doc.magicToken === hashToken(t))) return true;

  if (doc.userId) {
    const user =
      resolvedUser !== undefined ? resolvedUser : await getAuthenticatedUser(request);
    if (user?.id === doc.userId) return true;
  }
  return false;
}

/**
 * Access decision for reading a doc. `owner` implies full read access plus the
 * owner-only response fields (meta, views_count, share token); `readable`
 * covers owner, public docs, doc API keys, and read-only share tokens.
 *
 * `ownerByMagic` is tracked separately from account ownership because the
 * suspended-account check only applies to account owners who did not also
 * present a magic token.
 */
export type DocAccess = {
  readable: boolean;
  owner: boolean;
  ownerByMagic: boolean;
  accountOwner: boolean;
  byShareToken: boolean;
};

type AccessDoc = {
  visibility: string;
  magicToken: string;
  apiKey: string;
  shareToken: string | null;
  userId: string | null;
};

export type DocReadSources = {
  magicTokens: string[];
  shareTokens: string[];
  apiKey: string | null;
  userId: string | null;
};

/**
 * Pure access evaluation shared by API routes and server components, so the
 * owner-vs-reader split has exactly one implementation.
 */
export function evaluateDocAccess(doc: AccessDoc, sources: DocReadSources): DocAccess {
  const ownerByMagic = sources.magicTokens.some((t) => doc.magicToken === hashToken(t));
  const accountOwner = !!(sources.userId && doc.userId === sources.userId);
  const owner = ownerByMagic || accountOwner;

  // Doc-level API key (key_...) — reviewers can read but are not owners.
  const hasApiKey = !!(sources.apiKey && doc.apiKey === hashToken(sources.apiKey));

  // Share token is stored unhashed, so compare in constant time. Dedicated
  // share_token param / X-Share-Token header are matched directly; the generic
  // ?token= / X-Magic-Token sources only count when they carry the share_
  // prefix (a magic token can never be misread as a share token here).
  const hasShareToken =
    !!doc.shareToken && sources.shareTokens.some((t) => safeCompare(doc.shareToken!, t));

  return {
    readable: owner || doc.visibility === "public" || hasApiKey || hasShareToken,
    owner,
    ownerByMagic,
    accountOwner,
    byShareToken: hasShareToken,
  };
}

/** Normalize the token sources carried by an API request into read sources. */
export function readSourcesFromRequest(
  request: NextRequest,
  slug: string,
  user: { id: string } | null
): DocReadSources {
  const url = new URL(request.url);
  const tokenParam = url.searchParams.get("token");
  const headerMagic = request.headers.get("x-magic-token");

  // Magic token from any independent source (header, query param, or the
  // httpOnly per-doc cookie set by the middleware token->cookie exchange) so a
  // stray/wrong ?token= can't shadow a valid cookie.
  const magicTokens = [
    headerMagic,
    tokenParam,
    request.cookies.get(`dm_tok_${slug}`)?.value ?? null,
  ].filter((t): t is string => !!t);

  const shareTokens = [
    url.searchParams.get("share_token"),
    request.headers.get("x-share-token"),
    ...[tokenParam, headerMagic].filter((t): t is string => !!t && t.startsWith("share_")),
  ].filter((t): t is string => !!t);

  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  return {
    magicTokens,
    shareTokens,
    apiKey: bearerToken && !bearerToken.startsWith("acct_") ? bearerToken : null,
    userId: user?.id ?? null,
  };
}

/**
 * Resolve the access decision for an already-fetched doc. Callers that already
 * have the authenticated user pass it via `resolvedUser` to avoid a duplicate
 * lookup (and a duplicate API-key lastUsedAt write).
 */
export async function getDocAccessForRequest(
  request: NextRequest,
  doc: AccessDoc & { slug: string },
  resolvedUser?: AuthenticatedUser | null
): Promise<{ access: DocAccess; user: AuthenticatedUser | null }> {
  const user =
    resolvedUser !== undefined ? resolvedUser : await getAuthenticatedUser(request);
  return {
    access: evaluateDocAccess(doc, readSourcesFromRequest(request, doc.slug, user)),
    user,
  };
}

/**
 * Find a doc and authorize read access for feedback endpoints (comments, reactions, reviews).
 * Checks: public visibility, API key (Bearer key_...), magic token (?token= or X-Magic-Token),
 * account API key (Bearer acct_...), or session cookie (account owner).
 */
export async function findDocWithReadAccess(
  slug: string,
  request: NextRequest
): Promise<{ doc: Awaited<ReturnType<typeof prisma.doc.findUnique>>; authorized: boolean }> {
  const doc = await prisma.doc.findUnique({ where: { slug } });
  if (!doc) return { doc: null, authorized: false };

  const { access } = await getDocAccessForRequest(request, doc);
  return { doc, authorized: access.readable };
}

/**
 * Only accounts with a confirmed email can publish links to other websites and
 * images, in docs or in comments on public docs: anonymous docs were used for
 * link spam. Returns null if `content` is fine, or the response to send if not.
 * Links already in `previous` are left alone, so older docs can still be edited.
 */
export function checkWebLinks(
  request: NextRequest,
  user: Pick<AuthenticatedUser, "email" | "emailVerifiedAt"> | null,
  content: string,
  previous = ""
): NextResponse | null {
  if (user?.emailVerifiedAt) return null;

  const origin = process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
  const links = findWebLinks(content, origin);
  if (links.size === 0) return null;
  const known = findWebLinks(previous, origin);
  const added = [...links].find((link) => !known.has(link));
  if (!added) return null;

  const link = added.length > 80 ? `${added.slice(0, 80)}…` : added;
  const error = user
    ? `Confirm your email to publish links or images from other websites (found ${link}). Use the link we sent to ${user.email}, or get a new one at ${origin}/login.`
    : `Links and images from other websites need an account, to keep spam out (found ${link}). Sign in or use an account API key (acct_...). Links inside code are fine.`;
  return NextResponse.json({ error, blocked_link: link }, { status: user ? 403 : 401 });
}

/**
 * Check if a doc is currently accepting feedback (comments, reactions, reviews).
 * Returns null if accepting, or a NextResponse with 409 if not.
 */
export function checkAcceptingFeedback(doc: {
  status: string;
  reviewDeadline: Date | null;
}): NextResponse | null {
  if (doc.status === "review_closed") {
    return NextResponse.json(
      { error: "This document is no longer accepting feedback (review closed)" },
      { status: 409 }
    );
  }

  if (doc.reviewDeadline && new Date() > doc.reviewDeadline) {
    return NextResponse.json(
      { error: "This document is no longer accepting feedback (review deadline passed)" },
      { status: 409 }
    );
  }

  return null;
}
