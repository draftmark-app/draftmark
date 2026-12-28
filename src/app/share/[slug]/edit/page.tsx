"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import DocEditor, { type DraftFields } from "@/components/DocEditor";
import LinkNeedsAccount from "@/components/LinkNeedsAccount";

export default function EditDocPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [draft, setDraft] = useState<DraftFields>({
    title: "",
    content: "",
    visibility: "public",
    expectedReviews: "",
    reviewDeadline: "",
  });
  const [versionNote, setVersionNote] = useState("");
  const [closed, setClosed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<React.ReactNode>("");
  const [loaded, setLoaded] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    async function loadDoc() {
      // Auth rides on cookies: the httpOnly magic-token cookie set by the
      // token->cookie exchange, or the account session. No token in the URL.
      const res = await fetch(`/api/v1/docs/${slug}`);
      if (!res.ok) {
        setError("You don't have access to edit this document.");
        return;
      }
      const data = await res.json();

      setDraft({
        title: data.title || "",
        content: data.content,
        visibility: data.visibility,
        expectedReviews: data.expected_reviews?.toString() || "",
        reviewDeadline: data.review_deadline ? data.review_deadline.slice(0, 16) : "",
      });
      setClosed(data.status === "review_closed");
      setLoaded(true);
    }

    loadDoc();
  }, [slug]);

  async function handleSave() {
    if (!draft.content.trim()) {
      setError("Write something first.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      // Auth rides on the httpOnly magic-token cookie or account session.
      const res = await fetch(`/api/v1/docs/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: draft.content,
          title: draft.title || undefined,
          visibility: draft.visibility,
          version_note: versionNote || undefined,
          status: closed ? "review_closed" : "open",
          expected_reviews: draft.expectedReviews
            ? parseInt(draft.expectedReviews)
            : null,
          review_deadline: draft.reviewDeadline
            ? new Date(draft.reviewDeadline).toISOString()
            : null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(
          res.status === 401 && data.blocked_link ? (
            <LinkNeedsAccount link={data.blocked_link} />
          ) : (
            data.error || "Failed to save"
          )
        );
        return;
      }

      router.push(`/share/${slug}`);
    } catch {
      setError("Failed to save document");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    setSubmitting(true);
    setError("");

    try {
      // Auth rides on the httpOnly magic-token cookie or account session.
      const res = await fetch(`/api/v1/docs/${slug}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to delete");
        return;
      }

      router.push("/");
    } catch {
      setError("Failed to delete document");
    } finally {
      setSubmitting(false);
    }
  }

  if (!loaded) {
    return (
      <>
        <Nav />
        <main className="editor-page">
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : (
            <p className="muted">Loading…</p>
          )}
        </main>
      </>
    );
  }

  return (
    <>
      <Nav />
      <DocEditor
        heading="Edit draft"
        draft={draft}
        onChange={(changes) => setDraft((prev) => ({ ...prev, ...changes }))}
        error={error}
        actions={
          <>
            <button
              type="button"
              className="btn-ghost btn-danger"
              onClick={() => setShowDelete(true)}
              disabled={submitting}
            >
              Delete
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleSave}
              disabled={submitting}
            >
              {submitting ? "Saving…" : "Save version"}
            </button>
          </>
        }
      >
        <label className="field">
          What changed
          <input
            type="text"
            className="input"
            placeholder="Lowered the page size"
            value={versionNote}
            onChange={(e) => setVersionNote(e.target.value)}
          />
          <small>Kept with this version. Optional.</small>
        </label>
        <fieldset>
          <legend>Review</legend>
          <label className="choice">
            <input
              type="radio"
              name="review"
              checked={!closed}
              onChange={() => setClosed(false)}
            />
            Open for notes
          </label>
          <label className="choice">
            <input
              type="radio"
              name="review"
              checked={closed}
              onChange={() => setClosed(true)}
            />
            Closed
          </label>
        </fieldset>
      </DocEditor>

      {showDelete && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <div>
            <h2 id="delete-title">Delete this doc?</h2>
            <p>
              Its versions, notes, reactions and reviews go with it. This
              can&rsquo;t be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-ghost btn-danger"
                onClick={handleDelete}
                disabled={submitting}
              >
                {submitting ? "Deleting…" : "Delete doc"}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setShowDelete(false)}
                disabled={submitting}
                autoFocus
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
