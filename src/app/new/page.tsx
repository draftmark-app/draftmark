"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import DocEditor, { type DraftFields } from "@/components/DocEditor";
import LinkNeedsAccount from "@/components/LinkNeedsAccount";
import { useAccount } from "@/lib/useAccount";

export default function NewDocPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftFields>({
    title: "",
    content: "",
    visibility: "public",
    expectedReviews: "",
    reviewDeadline: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<React.ReactNode>("");
  const account = useAccount();

  async function handleCreate() {
    if (!draft.content.trim()) {
      setError("Write something first.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/v1/docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: draft.content,
          visibility: draft.visibility,
          title: draft.title || undefined,
          expected_reviews: draft.expectedReviews
            ? parseInt(draft.expectedReviews)
            : undefined,
          review_deadline: draft.reviewDeadline || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(
          res.status === 401 && data.blocked_link ? (
            <LinkNeedsAccount link={data.blocked_link} />
          ) : (
            data.error || "Something went wrong"
          )
        );
        return;
      }

      const data = await res.json();
      // Store tokens in localStorage for the success page and dashboard
      localStorage.setItem(
        `doc_${data.slug}`,
        JSON.stringify({
          magic_token: data.magic_token,
          api_key: data.api_key,
          url: data.url,
          ...(data.share_token && {
            share_token: data.share_token,
            share_url: data.share_url,
          }),
        })
      );
      router.push(`/created/${data.slug}`);
    } catch {
      setError("Failed to create document");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Nav />
      <DocEditor
        heading="New draft"
        draft={draft}
        setDraft={setDraft}
        account={account}
        error={error}
        privateNote={account === null ? "Sign in to make private docs." : undefined}
        actions={(uploading) => (
          <button
            type="button"
            className="btn-primary"
            onClick={handleCreate}
            disabled={submitting || uploading}
          >
            {submitting ? "Publishing…" : "Publish"}
          </button>
        )}
      />
    </>
  );
}
