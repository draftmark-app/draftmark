import { describe, it, expect } from "vitest";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/slug";
import {
  generateMagicToken,
  generateApiKey,
  generateAccountApiKey,
  generateShareToken,
  hashToken,
} from "@/lib/tokens";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3333";

async function createDoc(
  overrides: {
    visibility?: string;
    shareToken?: string | null;
    userId?: string | null;
    meta?: Record<string, string>;
  } = {}
) {
  const rawMagicToken = generateMagicToken();
  const rawApiKey = generateApiKey();

  const doc = await prisma.doc.create({
    data: {
      slug: generateSlug(),
      title: "Access Doc",
      content: "# Access Doc\n\nPrivate body",
      visibility: overrides.visibility ?? "private",
      magicToken: hashToken(rawMagicToken),
      apiKey: hashToken(rawApiKey),
      shareToken: overrides.shareToken ?? null,
      userId: overrides.userId ?? null,
      meta: overrides.meta ?? undefined,
    },
  });

  return { doc, rawMagicToken, rawApiKey };
}

function getDoc(slug: string, headers: Record<string, string> = {}) {
  return fetch(`${BASE_URL}/api/v1/docs/${slug}`, { headers });
}

describe("GET /docs/:slug access paths", () => {
  it("allows anonymous reads of public docs", async () => {
    const { doc } = await createDoc({ visibility: "public" });

    const res = await getDoc(doc.slug);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.content).toBe("# Access Doc\n\nPrivate body");
  });

  it("rejects private docs without a credential", async () => {
    const { doc } = await createDoc();

    const res = await getDoc(doc.slug);
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.error).toContain("private");
    expect(data.content).toBeUndefined();
  });

  it("rejects private docs with a wrong magic token", async () => {
    const { doc } = await createDoc();

    const res = await getDoc(doc.slug, { "x-magic-token": "tok_wrong" });
    expect(res.status).toBe(401);
  });

  it("allows the magic token via ?token=", async () => {
    const { doc, rawMagicToken } = await createDoc();

    const res = await fetch(
      `${BASE_URL}/api/v1/docs/${doc.slug}?token=${rawMagicToken}`
    );
    expect(res.status).toBe(200);
  });

  it("allows the magic token via the X-Magic-Token header", async () => {
    const { doc, rawMagicToken } = await createDoc();

    const res = await getDoc(doc.slug, { "x-magic-token": rawMagicToken });
    expect(res.status).toBe(200);
  });

  it("allows the magic token via the per-doc cookie", async () => {
    const { doc, rawMagicToken } = await createDoc();

    const res = await getDoc(doc.slug, {
      cookie: `dm_tok_${doc.slug}=${rawMagicToken}`,
    });
    expect(res.status).toBe(200);
  });

  it("allows the doc API key", async () => {
    const { doc, rawApiKey } = await createDoc();

    const res = await getDoc(doc.slug, {
      authorization: `Bearer ${rawApiKey}`,
    });
    expect(res.status).toBe(200);
  });

  it("allows a share token via ?share_token=", async () => {
    const shareToken = generateShareToken();
    const { doc } = await createDoc({ shareToken });

    const res = await fetch(
      `${BASE_URL}/api/v1/docs/${doc.slug}?share_token=${shareToken}`
    );
    expect(res.status).toBe(200);
  });

  it("allows a share token via ?token=share_...", async () => {
    const shareToken = generateShareToken();
    const { doc } = await createDoc({ shareToken });

    const res = await fetch(
      `${BASE_URL}/api/v1/docs/${doc.slug}?token=${shareToken}`
    );
    expect(res.status).toBe(200);
  });

  it("allows an account API key owned doc", async () => {
    const rawAcctKey = generateAccountApiKey();
    const user = await prisma.user.create({
      data: { email: `owner-${generateSlug()}@example.com` },
    });
    await prisma.accountApiKey.create({
      data: { userId: user.id, key: hashToken(rawAcctKey) },
    });
    const { doc } = await createDoc({ userId: user.id });

    const res = await getDoc(doc.slug, {
      authorization: `Bearer ${rawAcctKey}`,
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.content).toBe("# Access Doc\n\nPrivate body");
  });

  it("treats a magic token as owner regardless of which source carries it", async () => {
    const { doc, rawMagicToken } = await createDoc({
      meta: { agent: "claude" },
    });

    // Regression: the header source used to be ignored for owner detection, so
    // owner-only fields were hidden even with a valid token.
    const res = await getDoc(doc.slug, { "x-magic-token": rawMagicToken });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.meta).toEqual({ agent: "claude" });
    expect(data.views_count).toBeDefined();
  });

  it("lets search engines index only the public page of a confirmed account's doc", async () => {
    const account = (emailVerifiedAt: Date | null) =>
      prisma.user.create({ data: { email: `seo-${generateSlug()}@example.com`, emailVerifiedAt } });
    const page = async (userId: string | null, title: string, visibility = "public") => {
      const { doc } = await createDoc({ visibility });
      const seoSlug = `seo-${doc.slug}`;
      await prisma.doc.update({ where: { id: doc.id }, data: { userId, seoSlug, title } });
      const res = await fetch(`${BASE_URL}/public/${seoSlug}`);
      const html = await res.text();
      const blocked = /<meta name="robots" content="[^"]*noindex/.test(html) || res.headers.has("x-robots-tag");
      return { doc, path: `/public/${seoSlug}`, blocked };
    };
    const confirmed = await account(new Date());
    const indexed = await page(confirmed.id, "Confirmed");
    const hidden = [
      await page(null, "Anonymous"),
      await page((await account(null)).id, "Unconfirmed"),
    ];
    const privateDoc = await page(confirmed.id, "Private", "private");

    expect(indexed.blocked).toBe(false);
    expect(hidden.map((p) => p.blocked)).toEqual([true, true]);

    const sitemap = await (await fetch(`${BASE_URL}/sitemap.xml`)).text();
    expect(sitemap).toContain(indexed.path);
    for (const { path } of [...hidden, privateDoc]) expect(sitemap).not.toContain(path);

    for (const suffix of ["", ".md"]) {
      const share = await fetch(`${BASE_URL}/share/${indexed.doc.slug}${suffix}`);
      expect(share.headers.get("x-robots-tag")).toContain("noindex");
    }
  }, 30_000);

  it("doesn't let a title run code on the public page", async () => {
    const { doc } = await createDoc({ visibility: "public" });
    const script = "<script>window.hacked=1</script>";
    const seoSlug = `xss-${doc.slug}`;
    await prisma.doc.update({ where: { id: doc.id }, data: { seoSlug, title: `Plan</script>${script}` } });
    const html = await (await fetch(`${BASE_URL}/public/${seoSlug}`)).text();
    expect(html).toContain("window.hacked=1");
    expect(html).not.toContain(script);
  }, 20_000);

  it("only lists account-owned docs in the explore feed", async () => {
    const user = await prisma.user.create({
      data: { email: `feed-${generateSlug()}@example.com` },
    });
    const owned = await createDoc({ visibility: "public", userId: user.id });
    const anonymous = await createDoc({ visibility: "public" });

    const res = await fetch(`${BASE_URL}/api/v1/explore`);
    const data = await res.json();
    const slugs = data.docs.map((d: { slug: string }) => d.slug);

    expect(slugs).toContain(owned.doc.slug);
    expect(slugs).not.toContain(anonymous.doc.slug);
  });

  it("does not expose owner-only fields to share-token readers", async () => {
    const shareToken = generateShareToken();
    const { doc } = await createDoc({ shareToken, meta: { agent: "claude" } });

    const res = await fetch(
      `${BASE_URL}/api/v1/docs/${doc.slug}?share_token=${shareToken}`
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.meta).toBeUndefined();
    expect(data.views_count).toBeUndefined();
  });
});
