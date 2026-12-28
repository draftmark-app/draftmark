import { notFound } from "next/navigation";
import { isListedAuthor } from "@/lib/listing";
import { isModerator } from "@/lib/moderation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import DeleteDocButton from "@/components/DeleteDocButton";
import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";
import MarkdownPreview from "@/components/MarkdownPreview";
import { count } from "@/lib/format";
import { buildMetaDescription } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";

// Served from live doc state; avoid caching a render whose doc later goes
// private (its seoSlug is cleared on that transition, but any cached HTML for
// the old path must not linger).
export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://draftmark.app";

type Props = {
  params: Promise<{ seoSlug: string }>;
};

async function getDoc(seoSlug: string) {
  const doc = await prisma.doc.findUnique({
    where: { seoSlug },
    include: {
      user: { select: { emailVerifiedAt: true } },
      _count: { select: { comments: true, reviews: true } },
      reactions: true,
      comments: {
        where: { status: "open", anchorType: null },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          body: true,
          author: true,
          authorType: true,
          createdAt: true,
        },
      },
    },
  });
  if (!doc || doc.visibility !== "public") return null;
  return doc;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seoSlug } = await params;
  const doc = await getDoc(seoSlug);

  if (!doc) {
    return { title: "Not found — Draftmark" };
  }

  const title = doc.title || "Untitled";
  const description = buildMetaDescription(doc);
  const url = `${BASE_URL}/public/${seoSlug}`;

  return {
    title: `${title} — Draftmark`,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Draftmark",
      type: "article",
      publishedTime: doc.createdAt.toISOString(),
      modifiedTime: doc.updatedAt.toISOString(),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    // Anonymous docs were the target of link spam, and often hold notes their
    // authors never meant for search engines. New accounts wait a week.
    robots: isListedAuthor(doc.user) ? undefined : { index: false, follow: false },
  };
}

export default async function SEODocPage({ params }: Props) {
  const { seoSlug } = await params;
  const doc = await getDoc(seoSlug);

  if (!doc) notFound();
  const canModerate = await isModerator((await getSession())?.userId);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: doc.title || "Untitled",
    datePublished: doc.createdAt.toISOString(),
    dateModified: doc.updatedAt.toISOString(),
    url: `${BASE_URL}/public/${seoSlug}`,
    publisher: {
      "@type": "Organization",
      name: "Draftmark",
      url: BASE_URL,
    },
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/CommentAction",
        userInteractionCount: doc._count.comments,
      },
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/ReviewAction",
        userInteractionCount: doc._count.reviews,
      },
    ],
  };

  return (
    <>
      {/* "<" is escaped because a title could otherwise close the script. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }}
      />
      <Nav />
      <main className="sheet">
        <article className="sheet-doc">
          <header className="doc-header">
            <h1>{doc.title || "Untitled"}</h1>
            <p className="doc-facts">
              <time dateTime={doc.createdAt.toISOString()}>
                {doc.createdAt.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <span>{count(doc._count.comments, "note")}</span>
              <span>{count(doc._count.reviews, "review")}</span>
            </p>
          </header>

          {/* demoteH1: the page title above is the sole <h1>; any in-content
              H1 renders as <h2> so public pages have exactly one H1 for SEO. */}
          <MarkdownPreview
            content={stripMatchingH1(doc.content, doc.title)}
            demoteH1
          />
        </article>

        <div className="sheet-after">
          <SeoReactions reactions={doc.reactions} />
          <SeoComments comments={doc.comments} totalCount={doc._count.comments} />
          <div className="hero-actions seo-actions">
            <Link href={`/share/${doc.slug}`} className="btn-primary">
              Add your notes
            </Link>
            <Link href="/" className="btn-ghost">
              What is Draftmark?
            </Link>
            {canModerate && (
              <DeleteDocButton
                slug={doc.slug}
                title={doc.title || "Untitled"}
                className="btn-ghost btn-danger"
                next="/explore"
              />
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function stripMatchingH1(content: string, title: string | null): string {
  if (!title) return content;
  const match = content.match(/^#\s+(.+)\n?/);
  if (match && match[1].trim() === title.trim()) {
    return content.slice(match[0].length);
  }
  return content;
}

const EMOJI_LABELS: Record<string, string> = {
  thumbs_up: "\uD83D\uDC4D",
  check: "\u2705",
  thinking: "\uD83E\uDD14",
  cross: "\u274C",
};

function SeoReactions({
  reactions,
}: {
  reactions: { emoji: string }[];
}) {
  if (reactions.length === 0) return null;

  const counts: Record<string, number> = {};
  for (const r of reactions) {
    counts[r.emoji] = (counts[r.emoji] || 0) + 1;
  }

  return (
    <div className="reactions">
      {Object.entries(counts).map(([emoji, count]) => (
        <span key={emoji} className="reaction">
          {EMOJI_LABELS[emoji] || emoji} {count}
        </span>
      ))}
    </div>
  );
}

function SeoComments({
  comments,
  totalCount,
}: {
  comments: {
    id: string;
    body: string;
    author: string;
    authorType: string;
    createdAt: Date;
  }[];
  totalCount: number;
}) {
  if (totalCount === 0) return null;

  return (
    <section className="notes-below">
      <h2>
        {count(totalCount, "note")}
      </h2>
      {comments.map((c) => (
        <article key={c.id} className="note">
          <p className="note-by">
            <b>{c.author}</b>
            {c.authorType === "agent" && <span className="agent-tag">agent</span>}
            <time dateTime={c.createdAt.toISOString()}>
              {c.createdAt.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </time>
          </p>
          <p className="note-body">{c.body}</p>
        </article>
      ))}
      {totalCount > comments.length && (
        <p className="muted">and {totalCount - comments.length} more</p>
      )}
    </section>
  );
}
