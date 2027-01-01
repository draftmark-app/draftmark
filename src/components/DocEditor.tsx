"use client";

import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { imageFilesFromDataTransfer } from "@pixelvault-dev/paste";
import { canUploadImages, IMAGE_HOST } from "@/lib/image-host";
import { rumboLabsUrl } from "@/lib/rumbo-labs";
import type { Account } from "@/lib/useAccount";
import { useImageUploads } from "@/lib/useImageUploads";
import ConnectPixelVault from "./ConnectPixelVault";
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
  setDraft: Dispatch<SetStateAction<DraftFields>>;
  /** Undefined while loading. */
  account: Account | null | undefined;
  error: React.ReactNode;
  /** Why private is not available, if it isn't. */
  privateNote?: string;
  /** Buttons on the right of the bar. Don't save while images are uploading. */
  actions: (uploading: boolean) => React.ReactNode;
  /** More settings, shown before the shared ones. */
  children?: React.ReactNode;
};

/** The writing screen, shared by new and edit. */
export default function DocEditor({
  heading,
  draft,
  setDraft,
  account,
  error,
  privateNote,
  actions,
  children,
}: Props) {
  const [view, setView] = useState<"write" | "preview">("write");
  const onChange = (changes: Partial<DraftFields>) => setDraft((prev) => ({ ...prev, ...changes }));

  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const images = useImageUploads(fieldRef, account?.pixelvault_key ?? null, (update) =>
    setDraft((prev) => ({ ...prev, content: update(prev.content) }))
  );
  const offersImages = account !== undefined && canUploadImages();
  const isPrivate = draft.visibility === "private";
  let noImagesBecause = "";
  if (!account) noImagesBecause = "Sign in to add images.";
  else if (!account.email_verified) noImagesBecause = `Confirm your email to add images. We sent a link to ${account.email}.`;
  else if (isPrivate) noImagesBecause = "You can only add images to docs that anyone can read.";

  function addImages(files: File[]) {
    if (noImagesBecause) images.setError(noImagesBecause);
    else images.add(files);
  }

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
        <div className="editor-actions">{actions(images.uploading)}</div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {images.error && (
          <p className="form-error" role="alert">
            {images.error}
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
        <>
          <textarea
            ref={fieldRef}
            className="editor-text"
            aria-label="Markdown"
            placeholder="Write or paste markdown"
            value={draft.content}
            onChange={(e) => onChange({ content: e.target.value })}
            onPaste={(e) => {
              // Spreadsheets and word processors copy text with a picture of it.
              if (!offersImages || e.clipboardData.types.includes("text/plain")) return;
              const files = imageFilesFromDataTransfer(e.clipboardData);
              if (files.length === 0) return;
              e.preventDefault();
              addImages(files);
            }}
            onDragOver={(e) => {
              if (offersImages && e.dataTransfer.types.includes("Files")) e.preventDefault();
            }}
            onDrop={(e) => {
              if (!offersImages || !e.dataTransfer.types.includes("Files")) return;
              // Or the browser leaves the page to open the file.
              e.preventDefault();
              const files = imageFilesFromDataTransfer(e.dataTransfer);
              if (files.length > 0) addImages(files);
            }}
            spellCheck={false}
          />
          {offersImages && (
            <p className="editor-images">
              {!account ? (
                <span>
                  {/* A new tab, so the text here isn't lost. */}
                  <a href="/login" target="_blank">
                    Sign in
                  </a>{" "}
                  to add images.
                </span>
              ) : noImagesBecause ? (
                <span>{noImagesBecause}</span>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-ghost btn-small"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {images.uploading ? "Adding…" : "Add image"}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      // So that the same file can be chosen again.
                      e.target.value = "";
                      if (files.length > 0) addImages(files);
                    }}
                  />
                  <span>
                    Or paste or drop one. Images are stored in your{" "}
                    <a href={rumboLabsUrl("pixelvault", "editor")} target="_blank" rel="noopener noreferrer">
                      PixelVault
                    </a>{" "}
                    account, and stay there if you delete the doc.
                  </span>
                </>
              )}
            </p>
          )}
        </>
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
          {isPrivate && draft.content.includes(IMAGE_HOST) && (
            <small className="muted">
              The images in this doc aren&rsquo;t private: anyone with an
              image&rsquo;s address can open it.
            </small>
          )}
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

      {account && images.needsConnection && (
        <ConnectPixelVault
          email={account.email}
          onConnected={images.connected}
          onCancel={images.cancelConnection}
        />
      )}
    </main>
  );
}
