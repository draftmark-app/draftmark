import { renderDocOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
// Rendered from live doc state (visibility can change); never serve a cached
// image that could retain a now-private doc's title/content.
export const dynamic = "force-dynamic";
export const alt = "Draftmark document";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OGImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = await prisma.doc.findUnique({
    where: { slug },
    select: { title: true, content: true, visibility: true },
  });

  // Private docs must not reveal title or content in a publicly-fetchable image.
  if (doc?.visibility === "private") {
    return renderDocOgImage({
      title: "Private document",
      content: "",
      footer: "Opens with its link",
    });
  }
  return renderDocOgImage({
    title: doc?.title || "Untitled",
    content: doc?.content ?? "",
  });
}
