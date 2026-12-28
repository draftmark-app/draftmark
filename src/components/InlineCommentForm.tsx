"use client";

import { useState } from "react";
import { useToast } from "./Toast";
import { NoteError, type NoteContext } from "./NoteThread";
import type { PostFailure } from "@/lib/useComments";

type Anchor =
  | { anchor_type: "line"; anchor_ref: number }
  | { anchor_type: "selection"; anchor_text: string };

/** Leave a note on one line or on a selected passage. */
export default function InlineCommentForm({
  anchor,
  context: { comments, reviewer },
  onDone,
}: {
  anchor: Anchor;
  context: NoteContext;
  onDone: () => void;
}) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<PostFailure | null>(null);
  const { showToast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setFailure(null);
    const result = await comments.post({
      ...anchor,
      body: body.trim(),
      author: reviewer.name.trim() || undefined,
    });
    setSending(false);
    if (!result.ok) return setFailure(result);
    reviewer.persistName(reviewer.name);
    showToast("Note posted");
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="note-form">
      <textarea
        className="input"
        aria-label={
          anchor.anchor_type === "line"
            ? `Note on line ${anchor.anchor_ref}`
            : "Note on the selected text"
        }
        placeholder={
          anchor.anchor_type === "line"
            ? `Note on line ${anchor.anchor_ref}`
            : "What about this part?"
        }
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        autoFocus
      />
      <input
        type="text"
        className="input"
        aria-label="Your name (optional)"
        placeholder="Your name (optional)"
        value={reviewer.name}
        onChange={(e) => reviewer.setName(e.target.value)}
      />
      <NoteError failure={failure} />
      <div className="note-form-actions">
        <button
          type="submit"
          className="btn-primary btn-small"
          disabled={sending || !body.trim()}
        >
          {sending ? "Posting…" : "Post note"}
        </button>
        <button type="button" className="text-btn" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
