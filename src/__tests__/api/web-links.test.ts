import { describe, it, expect } from "vitest";
import { prisma } from "@/lib/prisma";
import { generateAccountApiKey, generateApiKey, generateMagicToken, hashToken } from "@/lib/tokens";
import { generateSlug } from "@/lib/slug";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3333";
const LINKED = "# Plan\n\nSee [the ticket](https://linear.app/acme/1).";

function send(method: string, path: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

async function createAccount(confirmed: boolean) {
  const key = generateAccountApiKey();
  const user = await prisma.user.create({
    data: {
      email: `${generateSlug()}@acme.com`.toLowerCase(),
      emailVerifiedAt: confirmed ? new Date() : null,
      accountApiKeys: { create: { name: "test", key: hashToken(key) } },
    },
  });
  return { user, auth: { Authorization: `Bearer ${key}` } };
}

/** Straight to the database, like the docs from before this rule. */
async function createDoc(content: string, userId?: string, visibility = "public") {
  const magicToken = generateMagicToken();
  const apiKey = generateApiKey();
  const slug = generateSlug();
  await prisma.doc.create({
    data: {
      slug,
      content,
      visibility,
      magicToken: hashToken(magicToken),
      apiKey: hashToken(apiKey),
      userId,
    },
  });
  return { slug, auth: { "X-Magic-Token": magicToken }, reviewer: { Authorization: `Bearer ${apiKey}` } };
}

describe("Links to other websites", () => {
  it("need an account to create a doc", async () => {
    const res = await send("POST", "/api/v1/docs", { content: LINKED });
    expect(res.status).toBe(401);
    const { error, blocked_link } = await res.json();
    expect(error).toContain("need an account");
    expect(blocked_link).toBe("https://linear.app/acme/1");
    expect(await prisma.doc.count()).toBe(0);
  });

  it("are fine inside code without an account", async () => {
    const res = await send("POST", "/api/v1/docs", { content: "```\ncurl https://api.acme.io\n```" });
    expect(res.status).toBe(201);
  });

  it("need a confirmed email, for public and private docs", async () => {
    const { user, auth } = await createAccount(false);
    for (const visibility of ["public", "private"]) {
      const res = await send("POST", "/api/v1/docs", { content: LINKED, visibility }, auth);
      expect(res.status).toBe(403);
      expect((await res.json()).error).toContain(user.email);
    }
    await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
    const res = await send("POST", "/api/v1/docs", { content: LINKED }, auth);
    expect(res.status).toBe(201);
  });

  it("can't be added to an anonymous doc by editing it", async () => {
    const { slug, auth } = await createDoc("# Plan");
    const res = await send("PATCH", `/api/v1/docs/${slug}`, { content: LINKED }, auth);
    expect(res.status).toBe(401);
    expect((await prisma.doc.findUniqueOrThrow({ where: { slug } })).content).toBe("# Plan");
  });

  it("already in an anonymous doc can stay, but not be joined by more", async () => {
    const { slug, auth } = await createDoc(LINKED);
    const path = `/api/v1/docs/${slug}`;
    expect((await send("PATCH", path, { content: `${LINKED}\n\nMore text.` }, auth)).status).toBe(200);
    expect((await send("PATCH", path, { content: `${LINKED}\n\nhttps://spam.io` }, auth)).status).toBe(401);
    expect((await send("PATCH", path, { status: "review_closed" }, auth)).status).toBe(200);
  });

  it("can be added to an anonymous doc by someone signed in", async () => {
    const { slug, auth } = await createDoc("# Plan");
    const account = await createAccount(true);
    const res = await send("PATCH", `/api/v1/docs/${slug}`, { content: LINKED }, { ...auth, ...account.auth });
    expect(res.status).toBe(200);
  });

  it("follow the owner's account when editing with a magic token", async () => {
    const confirmed = await createAccount(true);
    const unconfirmed = await createAccount(false);
    const mine = await createDoc("# Plan", confirmed.user.id);
    const theirs = await createDoc("# Plan", unconfirmed.user.id);
    expect((await send("PATCH", `/api/v1/docs/${mine.slug}`, { content: LINKED }, mine.auth)).status).toBe(200);
    expect((await send("PATCH", `/api/v1/docs/${theirs.slug}`, { content: LINKED }, theirs.auth)).status).toBe(403);
  });

  it("stop an anonymous import, and nothing is created", async () => {
    const bundle = {
      files: [
        { path: "concepts/a.md", content: "# A\n\nSee [B](/concepts/b.md)." },
        { path: "concepts/b.md", content: LINKED },
      ],
    };
    const anonymous = await send("POST", "/api/v1/collections?format=okf", bundle);
    expect(anonymous.status).toBe(401);
    expect(await prisma.doc.count()).toBe(0);
    expect(await prisma.collection.count()).toBe(0);

    const { auth } = await createAccount(true);
    expect((await send("POST", "/api/v1/collections?format=okf", bundle, auth)).status).toBe(201);
  });
});

describe("PixelVault images", () => {
  const url = "https://img.pixelvault.dev/p/shot.png";
  const IMAGE = `![Shot](${url})`;

  it("need a confirmed account, in docs and in comments on public docs", async () => {
    const { slug } = await createDoc("# Plan");
    const unconfirmed = await createAccount(false);
    const confirmed = await createAccount(true);

    for (const [path, body] of [
      ["/api/v1/docs", { content: IMAGE }],
      [`/api/v1/docs/${slug}/comments`, { body: IMAGE }],
    ] as const) {
      const anonymous = await send("POST", path, body);
      expect(anonymous.status).toBe(401);
      expect((await anonymous.json()).blocked_link).toBe(url);
      expect((await send("POST", path, body, unconfirmed.auth)).status).toBe(403);
      expect((await send("POST", path, body, confirmed.auth)).status).toBe(201);
    }
  });

  it("already in an anonymous doc can stay", async () => {
    const { slug, auth } = await createDoc(IMAGE);
    const res = await send("PATCH", `/api/v1/docs/${slug}`, { content: `${IMAGE}\n\nMore text.` }, auth);
    expect(res.status).toBe(200);
  });
});

describe("Links to other websites in comments", () => {
  const LINK = "Compare with https://acme.io/plan";

  it("need a confirmed account on a public doc, replies included", async () => {
    const { slug } = await createDoc("# Plan");
    const path = `/api/v1/docs/${slug}/comments`;
    const parent = await (await send("POST", path, { body: "Looks good" })).json();

    for (const extra of [{}, { parent_id: parent.id }, { author_type: "agent" }]) {
      const res = await send("POST", path, { body: LINK, ...extra });
      expect(res.status).toBe(401);
      expect((await res.json()).blocked_link).toBe("https://acme.io/plan");
    }
    const unconfirmed = await createAccount(false);
    expect((await send("POST", path, { body: LINK }, unconfirmed.auth)).status).toBe(403);
    expect(await prisma.comment.count()).toBe(1);

    const confirmed = await createAccount(true);
    expect((await send("POST", path, { body: LINK }, confirmed.auth)).status).toBe(201);
  });

  it("are fine inside code without an account", async () => {
    const { slug } = await createDoc("# Plan");
    const res = await send("POST", `/api/v1/docs/${slug}/comments`, { body: "Use `https://api.acme.io`" });
    expect(res.status).toBe(201);
  });

  it("stop a whole batch, so none of it is posted", async () => {
    const { slug } = await createDoc("# Plan");
    const path = `/api/v1/docs/${slug}/comments/batch`;
    const batch = { comments: [{ body: "Fine" }, { body: LINK }] };
    expect((await send("POST", path, batch)).status).toBe(401);
    expect(await prisma.comment.count()).toBe(0);

    const { auth } = await createAccount(true);
    expect((await send("POST", path, batch, auth)).status).toBe(201);
  });

  it("are open to invited reviewers of a private doc", async () => {
    const { user } = await createAccount(true);
    const { slug, reviewer } = await createDoc("# Plan", user.id, "private");
    const path = `/api/v1/docs/${slug}/comments`;
    expect((await send("POST", path, { body: LINK }, reviewer)).status).toBe(201);
    expect((await send("POST", `${path}/batch`, { comments: [{ body: LINK }] }, reviewer)).status).toBe(201);
  });
});

// The test servers use a list with one domain, throwaway.test.
describe("Throwaway email addresses", () => {
  it.each(["/api/auth/login", "/api/v1/account/register"])("can't create an account: %s", async (path) => {
    const res = await send("POST", path, { email: "Bot@mail.throwaway.test" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("Temporary email");
    expect(await prisma.user.count()).toBe(0);
  });

  it("can still sign in to an account that already exists", async () => {
    await prisma.user.create({ data: { email: "old@throwaway.test" } });
    const res = await send("POST", "/api/auth/login", { email: "old@throwaway.test" });
    expect(res.status).toBe(200);
  });
});
