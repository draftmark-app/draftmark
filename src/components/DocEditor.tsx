"use client";

import { useState } from "react";
import MarkdownPreview from "./MarkdownPreview";

type Visibility = "public" | "private";

export type DraftFields = {
  title: string;
  content: string;
  visibility: Visibility;
  /** Kept as typed; empty means not set. */
  expectedReviews: string;
  reviewDeadline: string;
};

type Props = {
  heading: string;
  draft: DraftFields;
  onChange: (changes: Partial<DraftFields>) => void;
  error: React.ReactNode;
  /** Why private is not available, if it isn't. */
  privateNote?: string;
  /** Buttons on the right of the bar. */
  actions: React.ReactNode;
  /** More settings, shown before the shared ones. */
  children?: React.ReactNode;
};

/** Shown when someone without an account publishes a link to another website. */
export function LinkNeedsAccount({ link }: { link: string }) {
  return (
    <>
      To keep spam out, you need an account to link to other websites, like{" "}
      <span className="blocked-link">{link}</span>.{" "}
      {/* A new tab, so the text here isn't lost. */}
      <a href="/login" target="_blank">
        Sign in
      </a>{" "}
      in a new tab, then come back and publish.
    </>
  );
}

/** The writing screen, shared by new and edit. */
export default function DocEditor({
  heading,
  draft,
  onChange,
  error,
  privateNote,
  actions,
  children,
}: Props) {
  const [view, setView] = useState<"write" | "preview">("write");

  return (
    <main className="editor-page">
      <div className="editor-bar">
        <h1>{heading}</h1>
        <div className="switch" role="group" aria-label="View">
          <button
            type="button"
            aria-pressed={view === "write"}
            onClick={() => setView("write")}
          >
            Write
          </button>
          <button
            type="button"
            aria-pressed={view === "preview"}
            onClick={() => setView("preview")}
          >
            Preview
          </button>
        </div>
        <div className="editor-actions">{actions}</div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <input
        type="text"
        className="editor-title"
        aria-label="Title"
        placeholder="Title, or leave it to the first heading"
        value={draft.title}
        onChange={(e) => onChange({ title: e.target.value })}
      />

      {view === "write" ? (
        <textarea
          className="editor-text"
          aria-label="Markdown"
          placeholder="Write or paste markdown"
          value={draft.content}
          onChange={(e) => onChange({ content: e.target.value })}
          spellCheck={false}
        />
      ) : (
        <div className="editor-preview">
          {draft.content ? (
            <MarkdownPreview content={draft.content} />
          ) : (
            <p className="muted">Nothing to preview yet.</p>
          )}
        </div>
      )}

      <div className="editor-settings">
        {children}
        <fieldset>
          <legend>Who can read it</legend>
          <label className="choice">
            <input
              type="radio"
              name="visibility"
              checked={draft.visibility === "public"}
              onChange={() => onChange({ visibility: "public" })}
            />
            Anyone
          </label>
          <label className="choice">
            <input
              type="radio"
              name="visibility"
              checked={draft.visibility === "private"}
              disabled={!!privateNote}
              onChange={() => onChange({ visibility: "private" })}
            />
            Only people with the private link
          </label>
          {privateNote && <small className="muted">{privateNote}</small>}
        </fieldset>
        <label className="field">
          Reviews you expect
          <input
            type="number"
            className="input"
            min="1"
            placeholder="Any number"
            value={draft.expectedReviews}
            onChange={(e) => onChange({ expectedReviews: e.target.value })}
          />
        </label>
        <label className="field">
          Review deadline
          <input
            type="datetime-local"
            className="input"
            value={draft.reviewDeadline}
            onChange={(e) => onChange({ reviewDeadline: e.target.value })}
          />
          <small>Notes are turned off after this.</small>
        </label>
      </div>
    </main>
  );
}
