import type { MetadataRoute } from "next";
import { listedDocs } from "@/lib/listing";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://draftmark.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE_URL}/docs`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/example`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/agents`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/cli`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/vscode`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/skill`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/okf`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/prompts`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/rfcs`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/writing`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/explore`, changeFrequency: "daily", priority: 0.5 },
    { url: `${BASE_URL}/share-markdown-online`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/vs/github-gist`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/vs/hackmd`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/vs/stackedit`, changeFrequency: "monthly", priority: 0.7 },
  ];

  // The same docs that /public/[seoSlug] lets search engines index.
  const docs = await prisma.doc.findMany({
    where: { ...listedDocs(), seoSlug: { not: null } },
    select: { seoSlug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 10_000,
  });

  return [
    ...staticRoutes,
    ...docs.map((doc) => ({
      url: `${BASE_URL}/public/${encodeURIComponent(doc.seoSlug!)}`,
      lastModified: doc.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
