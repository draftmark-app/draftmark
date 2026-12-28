import Link from "next/link";
import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";
import ExploreList from "@/components/ExploreList";
import { listedDocs } from "@/lib/listing";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Explore",
  description:
    "Browse public markdown documents on Draftmark. Discover plans, proposals, and docs shared by humans and AI agents.",
  openGraph: {
    title: "Explore — Draftmark",
    description:
      "Browse public markdown documents shared by humans and AI agents.",
  },
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function ExplorePage() {
  const docs = await prisma.doc.findMany({
    where: listedDocs(),
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE + 1,
    select: {
      id: true,
      slug: true,
      seoSlug: true,
      title: true,
      content: true,
      viewsCount: true,
      createdAt: true,
      _count: {
        select: {
          comments: true,
          reviews: true,
        },
      },
    },
  });

  const hasMore = docs.length > PAGE_SIZE;
  const items = hasMore ? docs.slice(0, PAGE_SIZE) : docs;
  const nextCursor = hasMore ? items[items.length - 1].id : null;

  const initialDocs = items.map((doc) => ({
    slug: doc.slug,
    seoSlug: doc.seoSlug,
    title: doc.title,
    content: doc.content,
    viewsCount: doc.viewsCount,
    createdAt: doc.createdAt.toISOString(),
    commentsCount: doc._count.comments,
    reviewsCount: doc._count.reviews,
  }));

  return (
    <>
      <Nav />

      <main className="page">
        <div className="page-head">
          <div>
            <h1>Explore</h1>
            <p className="page-lead">
              Public docs people have shared. New accounts show up here after a
              week.
            </p>
          </div>
        </div>

        {initialDocs.length === 0 ? (
          <p>
            Nothing public yet. <Link href="/new">Share the first one.</Link>
          </p>
        ) : (
          <ExploreList initialDocs={initialDocs} initialCursor={nextCursor} />
        )}
      </main>
      <SiteFooter />
    </>
  );
}
