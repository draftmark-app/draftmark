"use client";

import { useState } from "react";
import Link from "next/link";
import { count, snippet, timeAgo } from "@/lib/format";

export type ExploreDoc = {
  slug: string;
  seoSlug: string | null;
  title: string | null;
  content: string;
  viewsCount: number;
  createdAt: string;
  commentsCount: number;
  reviewsCount: number;
};

export default function ExploreList({
  initialDocs,
  initialCursor,
}: {
  initialDocs: ExploreDoc[];
  initialCursor: string | null;
}) {
  const [docs, setDocs] = useState(initialDocs);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/explore?cursor=${cursor}`);
      const data = await res.json();
      setDocs((prev) => [...prev, ...data.docs]);
      setCursor(data.nextCursor);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="doc-list">
        {docs.map((doc) => {
          const summary = snippet(doc.content, 140);
          return (
            <div key={doc.slug} className="doc-row">
              <Link
                href={doc.seoSlug ? `/public/${doc.seoSlug}` : `/share/${doc.slug}`}
              >
                <h2>{doc.title || "Untitled"}</h2>
                {summary && <p>{summary}</p>}
                <span className="tag-line">
                  <span>{count(doc.commentsCount, "note")}</span>
                  <span>{count(doc.reviewsCount, "review")}</span>
                  <span>{count(doc.viewsCount, "view")}</span>
                  <span suppressHydrationWarning>{timeAgo(doc.createdAt)}</span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>

      {cursor && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="btn-ghost list-more"
        >
          {loading ? "Loading…" : "Show more"}
        </button>
      )}
    </>
  );
}
