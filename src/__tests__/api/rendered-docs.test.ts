import { describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/slug";
import { hashToken } from "@/lib/tokens";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3333";

const longText = (word: string) =>
  `# Long\n\n${word} intro\n\n## Part *one*\n\n\`\`\`sql\nSELECT '${word}';\n\`\`\`\n\n` +
  `| a | b |\n|:-:|---|\n| 1 | ${word} |\n\n${"Some more text. ".repeat(600)}\n`;

async function createDoc(content: string, visibility = "public") {
  const slug = generateSlug();
  return prisma.doc.create({
    data: {
      slug, seoSlug: visibility === "public" ? `seo-${slug}` : null, title: "Long", content, visibility,
      magicToken: hashToken("tok_test"), apiKey: slug,
    },
  });
}

async function open(path: string) {
  const res = await fetch(`${BASE}${path}`);
  const html = await res.text();
  const body = html.slice(html.indexOf('<div class="markdown-body">'), html.indexOf('<div class="sheet-after">'));
  return { status: res.status, html, body };
}

const storedRender = (docId: string) => prisma.docRender.findUnique({ where: { docId } });

// It is stored after the response is sent.
const waitForRender = (docId: string, notHash = "") =>
  vi.waitFor(async () => {
    const row = await storedRender(docId);
    if (!row || row.hash === notHash) throw new Error("not stored yet");
    return row;
  }, { timeout: 5000, interval: 50 });

const patch = (slug: string, data: object) =>
  fetch(`${BASE}/api/v1/docs/${slug}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "X-Magic-Token": "tok_test" },
    body: JSON.stringify(data),
  });

describe("Stored renders of long docs", () => {
  it("shows the same page from the stored render", async () => {
    const doc = await createDoc(longText("alpha"));
    const first = await open(`/public/${doc.seoSlug}`);
    await waitForRender(doc.id);
    const second = await open(`/public/${doc.seoSlug}`);
    expect(first.body).toContain("alpha intro");
    expect(first.body).toContain("hljs-keyword");
    expect(second.body).toBe(first.body);
  });

  it("shows an edit right away", async () => {
    const doc = await createDoc(longText("alpha"));
    await open(`/public/${doc.seoSlug}`);
    const { hash } = await waitForRender(doc.id);
    expect((await patch(doc.slug, { content: longText("beta") })).status).toBe(200);
    for (const path of [`/public/${doc.seoSlug}`, `/share/${doc.slug}`]) {
      const { html } = await open(path);
      expect(html).toContain("beta intro");
      expect(html).not.toContain("alpha");
    }
    await waitForRender(doc.id, hash);
    expect((await open(`/public/${doc.seoSlug}`)).body).toContain("beta intro");
  });

  it("stops showing a doc that became private", async () => {
    const doc = await createDoc(longText("alpha"));
    await open(`/public/${doc.seoSlug}`);
    await waitForRender(doc.id);
    expect((await patch(doc.slug, { visibility: "private" })).status).toBe(200);
    for (const path of [`/public/${doc.seoSlug}`, `/share/${doc.slug}`]) {
      expect((await open(path)).html).not.toContain("alpha");
    }
  });

  it("is deleted with its doc", async () => {
    const doc = await createDoc(longText("alpha"));
    await open(`/public/${doc.seoSlug}`);
    await waitForRender(doc.id);
    const res = await fetch(`${BASE}/api/v1/docs/${doc.slug}`, {
      method: "DELETE",
      headers: { "X-Magic-Token": "tok_test" },
    });
    expect(res.status).toBe(200);
    expect(await storedRender(doc.id)).toBeNull();
  });

  it("does not store short docs", async () => {
    const doc = await createDoc("# Long\n\nshort");
    expect((await open(`/public/${doc.seoSlug}`)).body).toContain("short");
    // Once a long doc opened later is stored, this one would have been too.
    const later = await createDoc(longText("alpha"));
    await open(`/public/${later.seoSlug}`);
    await waitForRender(later.id);
    expect(await storedRender(doc.id)).toBeNull();
  });
});
