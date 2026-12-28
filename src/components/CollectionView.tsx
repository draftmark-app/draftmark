"use client";

import Link from "next/link";
import { count, snippet } from "@/lib/format";

type CollectionData = {
  slug: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

type CollectionDocData = {
  slug: string;
  title: string | null;
  label: string | null;
  position: number;
  visibility: string;
  viewsCount: number | null;
  commentsCount: number;
  reviewsCount: number;
  contentPreview: string;
  createdAt: string;
  updatedAt: string;
};

export default function CollectionView({
  collection,
  docs,
}: {
  collection: CollectionData;
  docs: CollectionDocData[];
}) {
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>{collection.title}</h1>
          <p className="page-lead">
            {count(docs.length, "document")}
          </p>
        </div>
      </div>

      {docs.length === 0 ? (
        <p className="muted">
          Nothing in here yet. Add docs through the API with the
          collection&rsquo;s magic token.
        </p>
      ) : (
        <div className="doc-list">
          {docs.map((doc, i) => {
            const preview = snippet(doc.contentPreview, 120);
            return (
              <div key={doc.slug} className="doc-row">
                <span className="doc-row-number">{i + 1}</span>
                <Link href={`/share/${doc.slug}`}>
                  <h2>{doc.label || doc.title || "Untitled"}</h2>
                  {preview && <p>{preview}</p>}
                  <span className="tag-line">
                    {doc.label && doc.title && <span>{doc.title}</span>}
                    {doc.visibility === "private" && (
                      <span className="state-private">Private</span>
                    )}
                    <span>{count(doc.commentsCount, "note")}</span>
                    <span>{count(doc.reviewsCount, "review")}</span>
                    {doc.viewsCount !== null && <span>{count(doc.viewsCount, "view")}</span>}
                  </span>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
