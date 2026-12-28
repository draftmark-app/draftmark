import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Email } from "@/lib/email-transport";
import { sendNewDocsReport } from "@/lib/new-docs-report";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/slug";

const mail = vi.hoisted(() => ({ sent: [] as Email[], broken: false }));
const { sent } = mail;
vi.mock("@/lib/email-transport", () => ({
  deliver: async (email: Email) => {
    if (mail.broken) throw new Error("email is down");
    return sent.push(email) > 0;
  },
}));

async function publish(title: string, confirmedDaysAgo: number | null, visibility = "public") {
  const slug = generateSlug();
  const user = await prisma.user.create({
    data: {
      email: `${slug}@acme.com`.toLowerCase(),
      emailVerifiedAt:
        confirmedDaysAgo === null ? null : new Date(Date.now() - confirmedDaysAgo * 24 * 60 * 60 * 1000),
    },
  });
  await prisma.doc.create({
    data: { slug, title, content: "x", visibility, magicToken: slug, apiKey: slug, userId: user.id },
  });
  return { slug, email: user.email };
}

beforeEach(() => {
  sent.length = 0;
  mail.broken = false;
});

describe("sendNewDocsReport", () => {
  it("lists public docs of accounts confirmed in the last two weeks", async () => {
    const waiting = await publish("Waiting", 1);
    const listed = await publish("Listed", 13);
    const left = [
      await publish("Old account", 15),
      await publish("Unconfirmed", null),
      await publish("Private", 1, "private"),
    ];

    await sendNewDocsReport("me@example.com");

    expect(sent).toHaveLength(1);
    const { to, subject, text, html } = sent[0];
    expect(to).toBe("me@example.com");
    expect(subject).toContain("2 new docs");
    for (const body of [text, html]) {
      for (const { slug, email } of [waiting, listed]) {
        expect(body).toContain(`/share/${slug}`);
        expect(body).toContain(email);
      }
      for (const { slug } of left) expect(body).not.toContain(slug);
    }
    expect(text).toMatch(/Waiting\n.*\n.*on Explore from \d/i);
    expect(text).toMatch(/Listed\n.*\n.*on Explore now/i);
  });

  it("shows a title as text, never as part of the email's own markup", async () => {
    await publish('<a href="https://spam.io">Click</a>', 1);
    await sendNewDocsReport("me@example.com");
    expect(sent[0].html).not.toContain('<a href="https://spam.io">');
    expect(sent[0].html).toContain("&lt;a href=");
  });

  it("reports each doc once, and sends nothing when there is no new one", async () => {
    await publish("Old account", 30);
    await sendNewDocsReport("me@example.com");
    expect(sent).toEqual([]);

    const first = await publish("First", 1);
    await sendNewDocsReport("me@example.com");
    await sendNewDocsReport("me@example.com");
    expect(sent).toHaveLength(1);

    const second = await publish("Second", 1);
    await sendNewDocsReport("me@example.com");
    expect(sent).toHaveLength(2);
    expect(sent[1].text).toContain(second.slug);
    expect(sent[1].text).not.toContain(first.slug);
  });

  it("reports a doc that was private until now", async () => {
    const { slug } = await publish("Plan", 1, "private");
    await sendNewDocsReport("me@example.com");
    expect(sent).toEqual([]);
    await prisma.doc.update({ where: { slug }, data: { visibility: "public" } });
    await sendNewDocsReport("me@example.com");
    expect(sent[0].text).toContain(slug);
  });

  it("tries again the next day when the email can't be sent", async () => {
    const { slug } = await publish("Plan", 1);
    mail.broken = true;
    await expect(sendNewDocsReport("me@example.com")).rejects.toThrow("email is down");
    mail.broken = false;
    await sendNewDocsReport("me@example.com");
    expect(sent[0].text).toContain(slug);
  });
});
