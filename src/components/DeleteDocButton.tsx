"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  slug: string;
  label?: string;
  className: string;
  /** Where to go once it is deleted. */
  next: string;
  /** Set when the doc belongs to someone else. */
  title?: string;
};

/** Deletes a doc after asking. The API decides who may. */
export default function DeleteDocButton({ slug, label = "Delete", className, next, title }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setDeleting(true);
    setError("");
    // Auth rides on the magic-token cookie or the account session.
    const res = await fetch(`/api/v1/docs/${slug}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      router.push(next);
      router.refresh();
      return;
    }
    const data = await res?.json().catch(() => null);
    setError(data?.error || "Couldn’t delete the doc. Try again.");
    setDeleting(false);
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <div>
            <h2 id="delete-title">
              {title ? "Delete someone else’s doc?" : "Delete this doc?"}
            </h2>
            <p>
              {title && (
                <>
                  <b>{title}</b>
                  <br />
                </>
              )}
              Its versions, notes, reactions and reviews go with it. This
              can&rsquo;t be undone.
            </p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button
                type="button"
                className="btn-ghost btn-danger"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting…" : "Delete doc"}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setOpen(false)}
                disabled={deleting}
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
