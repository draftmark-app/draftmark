"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import DeleteDocButton from "./DeleteDocButton";
import MarkdownPreview from "./MarkdownPreview";
import LineNumberedMarkdown from "./LineNumberedMarkdown";
import MarginNotes from "./MarginNotes";
import NoteThread, { type NoteContext } from "./NoteThread";
import CommentSection from "./CommentSection";
import ReactionsBar from "./ReactionsBar";
import ReviewControl from "./ReviewControl";
import SelectionCommentPopover from "./SelectionCommentPopover";
import TableOfContents from "./TableOfContents";
import { ToastProvider } from "./Toast";
import { count, timeAgo } from "@/lib/format";
import { useComments } from "@/lib/useComments";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { HIGHLIGHT_CSS, useNoteAnchors } from "@/lib/useNoteAnchors";
import { useReviewerName } from "@/lib/useReviewerName";

type DocData = {
  slug: string;
  title: string | null;
  content: string;
  visibility: string;
  status: string;
  expectedReviews: number | null;
  reviewDeadline: string | null;
  viewsCount: number;
  currentVersion: number;
  createdAt: string;
};

type DocViewProps = {
  doc: DocData;
  isOwner?: boolean;
  editUrl?: string;
  /** The viewer may delete this doc although it is someone else's. */
  canModerate?: boolean;
  authToken?: string;
  rawUrl?: string | null;
};

type View = "read" | "source";

export default function DocView(props: DocViewProps) {
  return (
    <ToastProvider>
      <Doc {...props} />
    </ToastProvider>
  );
}

function Doc({ doc, isOwner, editUrl, canModerate, authToken, rawUrl }: DocViewProps) {
  const [view, setView] = useState<View>("read");
  const [activeId, setActiveId] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // Matches the breakpoint in globals.css where the margin column appears.
  const hasMargin = useMediaQuery("(min-width: 1100px)");

  const expired =
    doc.reviewDeadline != null && new Date() > new Date(doc.reviewDeadline);
  const closed = doc.status === "review_closed";
  const canComment = !closed && !expired;

  const reviewer = useReviewerName();
  const comments = useComments(doc.slug, authToken);
  const { threads, openCount } = comments;
  const { positions, scrollTo } = useNoteAnchors({
    bodyRef,
    threads,
    view,
    activeId,
    onActivate: setActiveId,
  });

  const context: NoteContext = {
    comments,
    reviewer,
    currentVersion: doc.currentVersion,
    isOwner,
    canComment,
  };

  const beside = useMemo(
    () =>
      hasMargin
        ? threads
            .filter((t) => t.root.id in positions)
            .map((thread) => ({ thread, y: positions[thread.root.id] }))
            .sort((a, b) => a.y - b.y)
        : [],
    [hasMargin, threads, positions]
  );
  const below = hasMargin
    ? threads.filter((t) => !(t.root.id in positions))
    : threads;
  // Without a margin, the source view shows line notes under their line.
  const underLines =
    !hasMargin && view === "source"
      ? threads.filter((t) => t.root.anchor_type === "line")
      : [];
  // Without a margin, tapping marked text opens its note at the bottom.
  const opened =
    !hasMargin && view === "read"
      ? threads.find((t) => t.root.id === activeId)
      : undefined;

  // The title is shown above the document, so don't repeat it.
  const { content, lineOffset } = useMemo(() => {
    const heading = doc.content.match(/^#\s+(.+)\n?/);
    return heading && doc.title && heading[1].trim() === doc.title.trim()
      ? { content: doc.content.slice(heading[0].length), lineOffset: 1 }
      : { content: doc.content, lineOffset: 0 };
  }, [doc.content, doc.title]);

  const jumpTo = useCallback(
    (id: string) => {
      scrollTo(id);
      setActiveId(id);
    },
    [scrollTo]
  );

  return (
    <>
      <style>{HIGHLIGHT_CSS}</style>
      <div className="docbar">
        <b className="docbar-title">{doc.title || "Untitled"}</b>
        <span className="docbar-fact">Version {doc.currentVersion}</span>
        <span className="docbar-fact">
          {openCount === 0 ? "No open notes" : count(openCount, "open note")}
        </span>
        <div className="docbar-end">
          <div className="switch" role="group" aria-label="View">
            <button
              type="button"
              aria-pressed={view === "read"}
              onClick={() => setView("read")}
            >
              Read
            </button>
            <button
              type="button"
              aria-pressed={view === "source"}
              onClick={() => setView("source")}
            >
              Source
            </button>
          </div>
          {rawUrl && (
            <a
              className="docbar-link"
              href={rawUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Raw markdown, for agents and scripts"
            >
              Raw
            </a>
          )}
          {isOwner && editUrl && (
            <Link href={editUrl} className="docbar-link">
              Edit
            </Link>
          )}
          {canModerate && (
            <DeleteDocButton
              slug={doc.slug}
              title={doc.title || "Untitled"}
              className="docbar-link"
              next="/explore"
            />
          )}
          {canComment ? null : (
            <span className="review-closed">
              {closed ? "Review closed" : "Review deadline passed"}
            </span>
          )}
          <ReviewControl
            slug={doc.slug}
            reviewer={reviewer}
            expectedReviews={doc.expectedReviews}
            canReview={canComment}
            authToken={authToken}
          />
        </div>
      </div>

      <main className="sheet">
        <TableOfContents key={view} containerRef={bodyRef} />

        <div className="sheet-doc" ref={bodyRef}>
          <header className="doc-header">
            <h1 data-line={1}>{doc.title || "Untitled"}</h1>
            <p className="doc-facts">
              <span>Shared {timeAgo(doc.createdAt)}</span>
              <span>{readingMinutes(doc.content)} min read</span>
              <span>{count(doc.viewsCount, "view")}</span>
              {doc.visibility === "private" && <span>Private</span>}
              {doc.reviewDeadline && !expired && (
                <span>
                  Review by {new Date(doc.reviewDeadline).toLocaleDateString()}
                </span>
              )}
            </p>
          </header>

          {view === "read" ? (
            <>
              <MarkdownPreview content={content} lineOffset={lineOffset} />
              {canComment && (
                <SelectionCommentPopover containerRef={bodyRef} context={context} />
              )}
            </>
          ) : (
            <LineNumberedMarkdown
              content={doc.content}
              context={context}
              threads={underLines}
            />
          )}
        </div>

        {hasMargin && (
          <aside className="sheet-margin" aria-label="Notes">
            {beside.length > 0 ? (
              <MarginNotes
                notes={beside}
                activeId={activeId}
                onActivate={setActiveId}
                context={context}
              />
            ) : (
              canComment && (
                <p className="margin-hint">
                  {view === "read"
                    ? "Select any text to leave a note here."
                    : "Click a line to leave a note here."}
                </p>
              )
            )}
          </aside>
        )}

        <div className="sheet-after">
          <ReactionsBar
            slug={doc.slug}
            canReact={canComment}
            authToken={authToken}
          />
          <CommentSection
            slug={doc.slug}
            threads={below}
            context={context}
            located={positions}
            onJump={jumpTo}
          />
        </div>
      </main>

      {opened && (
        <div className="note-sheet" role="dialog" aria-label="Note">
          <NoteThread
            key={opened.root.id}
            thread={opened}
            context={context}
            showAnchor
          />
          <button type="button" className="text-btn" onClick={() => setActiveId(null)}>
            Close
          </button>
        </div>
      )}
    </>
  );
}

function readingMinutes(content: string): number {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 230));
}
