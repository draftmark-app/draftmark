import { renderDocOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
// Rendered from live doc state; never serve a cached image for a seoSlug whose
// doc has since gone private.
export const dynamic = "force-dynamic";
export const alt = "Draftmark document";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OGImage({
  params,
}: {
  params: Promise<{ seoSlug: string }>;
}) {
  const { seoSlug } = await params;
  const found = await prisma.doc.findUnique({
    where: { seoSlug },
    select: { title: true, content: true, visibility: true },
  });
  // Only public docs are served here; a stale seoSlug on a now-private doc
  // must not leak its title or content.
  const doc = found?.visibility === "public" ? found : null;

  return renderDocOgImage({
    title: doc?.title || "Untitled",
    content: doc?.content ?? "",
  });
}
