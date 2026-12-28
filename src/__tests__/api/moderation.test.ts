import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { createSessionToken } from "@/lib/session";
import { generateSlug } from "@/lib/slug";
import { generateAccountApiKey, hashToken } from "@/lib/tokens";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3333";
// MODERATION_EMAIL of the test servers.
const MODERATOR = "moderator@draftmark.test";

async function signIn(email: string, confirmed = true) {
  const user = await prisma.user.create({
    data: { email, emailVerifiedAt: confirmed ? new Date() : null },
  });
  return { user, headers: { Cookie: `draftmark_session=${await createSessionToken(user.id)}` } };
}

async function createDoc(data: { visibility?: string; userId?: string } = {}) {
  const slug = generateSlug();
  await prisma.doc.create({
    data: {
      slug, seoSlug: `seo-${slug}`, title: "Ad", content: "x", visibility: "public",
      magicToken: slug, apiKey: slug, ...data,
    },
  });
  return slug;
}

const remove = async (slug: string, headers: Record<string, string>) => {
  const res = await fetch(`${BASE}/api/v1/docs/${slug}`, { method: "DELETE", headers });
  const left = await prisma.doc.count({ where: { slug } });
  return { status: res.status, deleted: left === 0 };
};
const hasDelete = async (path: string, headers: Record<string, string> = {}) =>
  />Delete<\/button>/.test(await (await fetch(`${BASE}${path}`, { headers })).text());

describe("Moderation", () => {
  it("lets the moderator delete public docs, anonymous or not", async () => {
    const { headers } = await signIn(MODERATOR);
    const other = await signIn("spam@acme.com");
    for (const slug of [await createDoc(), await createDoc({ userId: other.user.id })]) {
      expect(await remove(slug, headers)).toEqual({ status: 200, deleted: true });
    }
  });

  it("keeps other people's private docs out of reach", async () => {
    const { headers } = await signIn(MODERATOR);
    const other = await signIn("ana@acme.com");
    const slug = await createDoc({ visibility: "private", userId: other.user.id });
    expect((await remove(slug, headers)).deleted).toBe(false);
  });

  it("is refused to everyone else, and to the moderator's API key", async () => {
    const { user } = await signIn(MODERATOR);
    const key = generateAccountApiKey();
    await prisma.accountApiKey.create({ data: { userId: user.id, name: "agent", key: hashToken(key) } });
    const other = await signIn("ana@acme.com");
    const attempts: Record<string, string>[] = [{}, other.headers, { Authorization: `Bearer ${key}` }];
    for (const headers of attempts) {
      expect(await remove(await createDoc(), headers)).toEqual({ status: 401, deleted: false });
    }
  });

  it("needs the moderator's email to be confirmed", async () => {
    const { headers } = await signIn(MODERATOR, false);
    expect((await remove(await createDoc(), headers)).deleted).toBe(false);
  });

  it("shows the button to the moderator only", async () => {
    const { headers } = await signIn(MODERATOR);
    const other = await signIn("ana@acme.com");
    const slug = await createDoc();
    for (const path of [`/share/${slug}`, `/public/seo-${slug}`]) {
      expect(await hasDelete(path, headers), path).toBe(true);
      expect(await hasDelete(path, other.headers), path).toBe(false);
      expect(await hasDelete(path), path).toBe(false);
    }
  }, 30_000);
});
