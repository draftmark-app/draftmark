"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "./Toast";
import type { Reviewer } from "@/lib/useReviewerName";

type Review = {
  id: string;
  reviewer_name: string;
  reviewer_type: string;
  created_at: string;
};

/** Who has finished reviewing, and the button to say you have. */
export default function ReviewControl({
  slug,
  reviewer,
  expectedReviews,
  canReview,
  authToken,
}: {
  slug: string;
  reviewer: Reviewer;
  expectedReviews: number | null;
  canReview: boolean;
  authToken?: string;
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();

  const url = `/api/v1/docs/${slug}/reviews${
    authToken ? `?token=${encodeURIComponent(authToken)}` : ""
  }`;
  // The server tells reviewers apart by account or address, so "you reviewed
  // this" is remembered per document in the browser.
  const doneKey = `draftmark:reviewed:${slug}`;

  const load = useCallback(async () => {
    const res = await fetch(url);
    if (!res.ok) return;
    setReviews((await res.json()).reviews);
    setDone(localStorage.getItem(doneKey) === "1");
  }, [url, doneKey]);

  useEffect(() => {
    // Initial load: state is only set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function handlePointer(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reviewer_name: reviewer.name.trim() || "anonymous",
      }),
    });
    setSending(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      showToast(data?.error || "Could not save your review");
      return;
    }
    localStorage.setItem(doneKey, "1");
    reviewer.persistName(reviewer.name);
    setOpen(false);
    // Reviewing twice updates the first review, so reload rather than append.
    await load();
    showToast("Marked as reviewed");
  }

  const status =
    expectedReviews == null && reviews.length === 0 ? null : (
      <>
        {reviews.length}
        {expectedReviews != null && ` of ${expectedReviews}`}
        <span className="review-noun">
          {expectedReviews == null && reviews.length === 1
            ? " review in"
            : " reviews in"}
        </span>
      </>
    );
  const canFinish = canReview && !done;

  return (
    <div className="review" ref={rootRef}>
      {status &&
        (reviews.length > 0 ? (
          <button
            type="button"
            className="text-btn review-status"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {status}
          </button>
        ) : (
          <span className="review-status">{status}</span>
        ))}
      {canFinish ? (
        <button
          type="button"
          className="btn-primary btn-small"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          I&rsquo;m done
        </button>
      ) : (
        done && <span className="review-done">You&rsquo;re done</span>
      )}

      {open && (
        <div className="review-panel">
          {reviews.length > 0 && (
            <ul>
              {reviews.map((r) => (
                <li key={r.id}>
                  <b>{r.reviewer_name}</b>
                  {r.reviewer_type === "agent" && (
                    <span className="agent-tag">agent</span>
                  )}
                  <time dateTime={r.created_at}>
                    {new Date(r.created_at).toLocaleDateString()}
                  </time>
                </li>
              ))}
            </ul>
          )}
          {canFinish && (
            <form onSubmit={handleSubmit}>
              <p>Let the author know you&rsquo;ve finished reading.</p>
              <input
                type="text"
                className="input"
                aria-label="Your name (optional)"
                placeholder="Your name (optional)"
                value={reviewer.name}
                onChange={(e) => reviewer.setName(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn-primary btn-small" disabled={sending}>
                {sending ? "Saving…" : "Mark as reviewed"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
