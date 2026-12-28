"use client";

import { useEffect, useRef, useState } from "react";
import CommentMarkdown from "./CommentMarkdown";
import LinkNeedsAccount from "./LinkNeedsAccount";
import { useToast } from "./Toast";
import { timeAgo } from "@/lib/format";
import type { CommentsApi, DocComment, PostFailure, Thread } from "@/lib/useComments";
import type { Reviewer } from "@/lib/useReviewerName";

export type NoteContext = {
  comments: CommentsApi;
  reviewer: Reviewer;
  currentVersion: number;
  isOwner?: boolean;
  /** False once the review is closed or past its deadline. */
  canComment: boolean;
};

type Props = {
  thread: Thread;
  context: NoteContext;
  active?: boolean;
  /** Name the passage the note is about. For notes shown away from it. */
  showAnchor?: boolean;
  onJump?: () => void;
};

export default function NoteThread({
  thread: { root, replies },
  context,
  active,
  showAnchor,
  onJump,
}: Props) {
  const [replying, setReplying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const closed = root.status !== "open";

  if (closed && !expanded) {
    return (
      <article className="note note-closed" data-active={active || undefined}>
        <button type="button" className="text-btn" onClick={() => setExpanded(true)}>
          {root.author}&rsquo;s note, {root.status}
        </button>
      </article>
    );
  }

  return (
    <article className="note" data-active={active || undefined}>
      {showAnchor && root.anchor_type && (
        <Anchor comment={root} onJump={onJump} />
      )}
      <Comment
        comment={root}
        context={context}
        onReply={context.canComment ? () => setReplying((r) => !r) : undefined}
      />
      {replies.map((reply) => (
        <Comment key={reply.id} comment={reply} context={context} />
      ))}
      {replying && (
        <ReplyForm
          parentId={root.id}
          context={context}
          onDone={() => setReplying(false)}
        />
      )}
    </article>
  );
}

function Anchor({ comment, onJump }: { comment: DocComment; onJump?: () => void }) {
  const label =
    comment.anchor_type === "line"
      ? `Line ${comment.anchor_ref}`
      : `“${(comment.anchor_text ?? "").trim()}”`;
  return onJump ? (
    <button type="button" className="note-anchor" onClick={onJump}>
      {label}
    </button>
  ) : (
    <span className="note-anchor">{label}</span>
  );
}

function Comment({
  comment,
  context: { comments, currentVersion, isOwner },
  onReply,
}: {
  comment: DocComment;
  context: NoteContext;
  onReply?: () => void;
}) {
  const { showToast } = useToast();

  async function setStatus(status: "open" | "resolved" | "dismissed") {
    const error = await comments.setStatus(comment.id, status);
    showToast(error ?? (status === "open" ? "Note reopened" : `Note ${status}`));
  }

  return (
    <div className="note-comment">
      <p className="note-by">
        <b>{comment.author}</b>
        {comment.author_type === "agent" && <span className="agent-tag">agent</span>}
        <time dateTime={comment.created_at}>{timeAgo(comment.created_at)}</time>
        {comment.doc_version != null && comment.doc_version < currentVersion && (
          <span title="Written on an earlier version">on version {comment.doc_version}</span>
        )}
        {comment.status !== "open" && <span>{comment.status}</span>}
      </p>
      <Clamped>
        <CommentMarkdown content={comment.body} />
      </Clamped>
      {comment.cross_ref_slug && (
        <a href={`/share/${comment.cross_ref_slug}`} className="note-ref">
          See {comment.cross_ref_slug}
          {comment.cross_ref_line ? `, line ${comment.cross_ref_line}` : ""}
        </a>
      )}
      {(onReply || isOwner) && (
        <div className="note-actions">
          {onReply && (
            <button type="button" className="text-btn" onClick={onReply}>
              Reply
            </button>
          )}
          {isOwner &&
            (comment.status === "open" ? (
              <>
                <button type="button" className="text-btn" onClick={() => setStatus("resolved")}>
                  Resolve
                </button>
                <button type="button" className="text-btn" onClick={() => setStatus("dismissed")}>
                  Dismiss
                </button>
              </>
            ) : (
              <button type="button" className="text-btn" onClick={() => setStatus("open")}>
                Reopen
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

/** Agents write long notes; keep one from pushing the rest away. */
function Clamped({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (el.dataset.clamped) setOverflows(el.scrollHeight > el.clientHeight + 8);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={ref} className="note-body" data-clamped={open ? undefined : "true"}>
        {children}
      </div>
      {overflows && (
        <button type="button" className="text-btn" onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Show all"}
        </button>
      )}
    </>
  );
}

function ReplyForm({
  parentId,
  context: { comments, reviewer },
  onDone,
}: {
  parentId: string;
  context: NoteContext;
  onDone: () => void;
}) {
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
      parent_id: parentId,
      notify_email: email.trim() || undefined,
    });
    setSending(false);
    if (!result.ok) return setFailure(result);
    reviewer.persistName(reviewer.name);
    showToast(
      result.notifyPending
        ? "Reply posted. Check your email to turn on notifications."
        : "Reply posted"
    );
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="note-form">
      <textarea
        className="input"
        aria-label="Your reply"
        placeholder="Write a reply"
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        autoFocus
      />
      <NameAndEmail reviewer={reviewer} email={email} setEmail={setEmail} />
      <NoteError failure={failure} />
      <div className="note-form-actions">
        <button
          type="submit"
          className="btn-primary btn-small"
          disabled={sending || !body.trim()}
        >
          {sending ? "Posting…" : "Reply"}
        </button>
        <button type="button" className="text-btn" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function NoteError({ failure }: { failure: PostFailure | null }) {
  if (!failure) return null;
  return (
    <p className="form-error" role="alert">
      {failure.blockedLink ? (
        <LinkNeedsAccount link={failure.blockedLink} />
      ) : (
        failure.error
      )}
    </p>
  );
}

export function NameAndEmail({
  reviewer,
  email,
  setEmail,
}: {
  reviewer: Reviewer;
  email: string;
  setEmail: (value: string) => void;
}) {
  return (
    <>
      <input
        type="text"
        className="input"
        aria-label="Your name (optional)"
        placeholder="Your name (optional)"
        value={reviewer.name}
        onChange={(e) => reviewer.setName(e.target.value)}
      />
      <input
        type="email"
        className="input"
        aria-label="Email for reply notifications (optional)"
        placeholder="Email me about replies (optional)"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </>
  );
}
