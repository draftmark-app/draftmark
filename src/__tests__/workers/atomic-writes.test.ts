import { afterEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";

// D1 has no transactions that Prisma can use, so src/lib/d1-adapter.ts builds
// them from batch(). Each test makes a later write of an operation fail inside
// the Worker's database, and expects the earlier ones to be gone too.
const BASE_URL = process.env.TEST_BASE_URL;

async function failInsertsInto(table: string, when = "1") {
  await prisma.$executeRawUnsafe(
    `CREATE TRIGGER fail_insert BEFORE INSERT ON ${table} WHEN ${when}
     BEGIN SELECT RAISE(ABORT, 'forced failure'); END`
  );
}

function send(method: string, path: string, body: unknown, headers = {}) {
  return fetch(`${BASE_URL}/api/v1${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("atomic writes on D1", () => {
  afterEach(() => prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS fail_insert"));

  it("creates no doc when its first version can't be saved", async () => {
    await failInsertsInto("doc_versions");
    expect((await send("POST", "/docs", { content: "# Orphan" })).status).toBe(500);
    expect(await prisma.doc.count()).toBe(0);
  });

  it("keeps the old content when the new version can't be saved", async () => {
    const doc = await (await send("POST", "/docs", { content: "# Old" })).json();
    await failInsertsInto("doc_versions");
    const res = await send(
      "PATCH",
      `/docs/${doc.slug}`,
      { content: "# New" },
      { "X-Magic-Token": doc.magic_token }
    );
    expect(res.status).toBe(500);
    const saved = await prisma.doc.findUnique({ where: { slug: doc.slug } });
    expect(saved?.content).toBe("# Old");
  });

  it("imports nothing when the last step of a bundle import fails", async () => {
    await failInsertsInto("collection_docs", "NEW.position = 2");
    const files = [1, 2, 3].map((n) => ({
      path: `doc-${n}.md`,
      content: `---\ntype: concept\ntitle: Doc ${n}\n---\n\n# Doc ${n}\n`,
    }));
    expect((await send("POST", "/collections?format=okf", { title: "Bundle", files })).status).toBe(500);
    expect(await prisma.collection.count()).toBe(0);
    expect(await prisma.doc.count()).toBe(0);
    expect(await prisma.docVersion.count()).toBe(0);
  });

  it("adds no comments when one in a batch can't be saved", async () => {
    const doc = await (await send("POST", "/docs", { content: "# Doc" })).json();
    await failInsertsInto("comments", "NEW.body = 'comment 39'");
    const comments = Array.from({ length: 40 }, (_, i) => ({ body: `comment ${i}` }));
    expect((await send("POST", `/docs/${doc.slug}/comments/batch`, { comments })).status).toBe(500);
    expect(await prisma.comment.count()).toBe(0);
  });

  it("returns a comment batch in the order it was sent", async () => {
    const doc = await (await send("POST", "/docs", { content: "# Doc" })).json();
    const comments = Array.from({ length: 50 }, (_, i) => ({ body: `comment ${i}` }));
    expect((await send("POST", `/docs/${doc.slug}/comments/batch`, { comments })).status).toBe(201);
    const feed = await (await fetch(`${BASE_URL}/api/v1/docs/${doc.slug}/comments`)).json();
    expect(feed.comments.map((c: { body: string }) => c.body)).toEqual(comments.map((c) => c.body));
  });
});
