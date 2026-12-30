import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { after } from "next/server";
import { parseMarkdown, type MarkdownDocument } from "./markdown-document";
import { prisma } from "./prisma";

// Raise this when parseMarkdown would return something else for the same text,
// for example after updating react-markdown, remark-gfm or rehype-highlight.
// Stored documents are then parsed again the next time someone opens them.
const FORMAT = 1;

// Shorter docs parse about as fast as a stored document loads.
const MIN_STORED_CHARS = 8_000;

/** Pages show the title above the doc, so a first heading that repeats it goes. */
function withoutTitle(content: string, title: string | null) {
  const heading = content.match(/^#\s+(.+)\n?/);
  return heading && title && heading[1].trim() === title.trim()
    ? { content: content.slice(heading[0].length), lineOffset: 1 }
    : { content, lineOffset: 0 };
}

/**
 * A doc's text, parsed. Long docs are parsed once per version and then read from
 * the database. Check that the visitor may read the doc before calling this.
 */
export async function getRenderedDoc(doc: {
  id: string;
  title: string | null;
  content: string;
}): Promise<MarkdownDocument> {
  const { content, lineOffset } = withoutTitle(doc.content, doc.title);
  if (content.length < MIN_STORED_CHARS) return parseMarkdown(content, lineOffset);

  const hash = createHash("sha256").update(`${FORMAT} ${lineOffset} ${content}`).digest("hex");
  const stored = await prisma.docRender.findFirst({
    where: { docId: doc.id, hash },
    select: { document: true },
  });
  if (stored) return JSON.parse(gunzipSync(Buffer.from(stored.document, "base64")).toString());

  const parsed = parseMarkdown(content, lineOffset);
  after(async () => {
    // Compressed because D1 rows can't exceed 2 MB.
    const document = gzipSync(JSON.stringify(parsed)).toString("base64");
    await prisma.docRender
      .upsert({
        where: { docId: doc.id },
        create: { docId: doc.id, hash, document },
        update: { hash, document },
      })
      // The page is already sent. The next visit tries again.
      .catch((err) => console.error("Could not store a rendered doc:", err));
  });
  return parsed;
}
