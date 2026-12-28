"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import NoteThread, { NameAndEmail, NoteError, type NoteContext } from "./NoteThread";
import { useToast } from "./Toast";
import type { PostFailure, Thread } from "@/lib/useComments";

type Props = {
  slug: string;
  /** Threads that are not already shown beside the text. */
  threads: Thread[];
  context: NoteContext;
  /** Ids whose passage is on the page, so the note can link to it. */
  located: Record<string, number>;
  onJump: (id: string) => void;
};

/** Notes under the document: about the whole draft, or without a place in it. */
export default function CommentSection({ slug, threads, context, located, onJump }: Props) {
  return (
    <section className="notes-below" aria-labelledby="notes-heading">
      <h2 id="notes-heading">
        {threads.length > 0 || !context.canComment
          ? "Notes"
          : "Anything about the whole draft?"}
      </h2>
      <UnreadReplies slug={slug} threads={context.comments.threads} />
      {threads.map((thread) => (
        <NoteThread
          key={thread.root.id}
          thread={thread}
          context={context}
          showAnchor
          onJump={
            thread.root.id in located ? () => onJump(thread.root.id) : undefined
          }
        />
      ))}
      {context.canComment ? (
        <GeneralNoteForm context={context} />
      ) : (
        <p className="muted">This review is closed, so new notes are off.</p>
      )}
    </section>
  );
}

function GeneralNoteForm({ context: { comments, reviewer } }: { context: NoteContext }) {
  const [body, setBody] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<PostFailure | null>(null);
  const { showToast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setFailure(null);
    const result = await comments.post({
      body: body.trim(),
      author: reviewer.name.trim() || undefined,
      notify_email: email.trim() || undefined,
    });
    setSending(false);
    if (!result.ok) return setFailure(result);
    setBody("");
    setEmail("");
    reviewer.persistName(reviewer.name);
    showToast(
      result.notifyPending
        ? "Note posted. Check your email to turn on notifications."
        : "Note posted"
    );
  }

  return (
    <form onSubmit={handleSubmit} className="note-form note-form-general">
      <textarea
        className="input"
        aria-label="Your note"
        placeholder="Leave a note about the whole draft"
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <div className="note-form-row">
        <NameAndEmail reviewer={reviewer} email={email} setEmail={setEmail} />
      </div>
      <NoteError failure={failure} />
      <button type="submit" className="btn-primary" disabled={sending || !body.trim()}>
        {sending ? "Posting…" : "Post note"}
      </button>
    </form>
  );
}

/**
 * Replies to your own notes that arrived since you last looked. "Your own" is
 * resolved by the server (`mine`); the browser only stores the time you last
 * acknowledged them. The first visit starts from now, not the whole backlog.
 */
function UnreadReplies({ slug, threads }: { slug: string; threads: Thread[] }) {
  const seenKey = `draftmark:comments_seen:${slug}`;
  const [seenAt, setSeenAt] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    const stored = localStorage.getItem(seenKey);
    return stored ? parseInt(stored, 10) : Date.now();
  });

  useEffect(() => {
    if (!localStorage.getItem(seenKey)) {
      localStorage.setItem(seenKey, String(seenAt));
    }
  }, [seenKey, seenAt]);

  const count = useMemo(
    () =>
      !seenAt
        ? 0
        : threads
            .filter((t) => t.root.mine)
            .flatMap((t) => t.replies)
            .filter((r) => !r.mine && new Date(r.created_at).getTime() > seenAt)
            .length,
    [threads, seenAt]
  );

  const markRead = useCallback(() => {
    const now = Date.now();
    localStorage.setItem(seenKey, String(now));
    setSeenAt(now);
  }, [seenKey]);

  if (count === 0) return null;
  return (
    <p className="notice" role="status">
      {count === 1 ? "1 new reply" : `${count} new replies`} to your notes.
      <button type="button" className="text-btn" onClick={markRead}>
        Mark as read
      </button>
    </p>
  );
}
