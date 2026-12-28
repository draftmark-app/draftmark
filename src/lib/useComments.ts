"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

export type DocComment = {
  id: string;
  body: string;
  author: string;
  author_type: string;
  anchor_type: string | null;
  anchor_ref: number | null;
  anchor_text: string | null;
  doc_version: number | null;
  status: string;
  cross_ref_slug: string | null;
  cross_ref_line: number | null;
  parent_id: string | null;
  mine?: boolean;
  created_at: string;
};

export type Thread = { root: DocComment; replies: DocComment[] };

type NewComment = {
  body: string;
  author?: string;
  parent_id?: string;
  anchor_type?: "line" | "selection";
  anchor_ref?: number;
  anchor_text?: string;
  notify_email?: string;
};

export type PostFailure = {
  ok: false;
  error: string;
  /** The link that needs an account, if that is why. */
  blockedLink?: string;
};

type PostResult = { ok: true; notifyPending: boolean } | PostFailure;

export type CommentsApi = {
  threads: Thread[];
  /** Comments with status "open", replies included. */
  openCount: number;
  post: (comment: NewComment) => Promise<PostResult>;
  /** Owner only. Resolves to an error message, or null when it worked. */
  setStatus: (
    id: string,
    status: "open" | "resolved" | "dismissed"
  ) => Promise<string | null>;
};

/** A doc's comments, grouped into threads, plus the calls that change them. */
export function useComments(slug: string, authToken?: string): CommentsApi {
  const [comments, setComments] = useState<DocComment[]>([]);
  const base = `/api/v1/docs/${slug}/comments`;
  const query = authToken ? `?token=${encodeURIComponent(authToken)}` : "";

  const refresh = useCallback(async () => {
    const res = await fetch(`${base}${query}`);
    if (res.ok) setComments((await res.json()).comments);
  }, [base, query]);

  useEffect(() => {
    // Initial load: state is only set once the request resolves, so this does
    // not cascade renders.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const threads = useMemo<Thread[]>(() => {
    const byRoot = new Map<string, Thread>();
    for (const c of comments) {
      if (!c.parent_id) byRoot.set(c.id, { root: c, replies: [] });
    }
    for (const c of comments) {
      if (c.parent_id) byRoot.get(c.parent_id)?.replies.push(c);
    }
    return [...byRoot.values()];
  }, [comments]);

  const post = useCallback<CommentsApi["post"]>(
    async (comment) => {
      const res = await fetch(`${base}${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(comment),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          ok: false,
          error: data?.error || "Could not post the note",
          blockedLink: res.status === 401 ? data?.blocked_link : undefined,
        };
      }
      await refresh();
      return { ok: true, notifyPending: !!data?.notify_pending };
    },
    [base, query, refresh]
  );

  const setStatus = useCallback<CommentsApi["setStatus"]>(
    async (id, status) => {
      const res = await fetch(`${base}/${id}${query}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        return (data?.error as string) || "Could not update the note";
      }
      await refresh();
      return null;
    },
    [base, query, refresh]
  );

  const openCount = threads.filter((t) => t.root.status === "open").length;

  return useMemo(
    () => ({ threads, openCount, post, setStatus }),
    [threads, openCount, post, setStatus]
  );
}
