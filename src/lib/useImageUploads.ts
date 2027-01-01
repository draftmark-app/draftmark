import { useState, type RefObject } from "react";
import {
  buildImageMarkdown,
  buildPlaceholder,
  PixelVaultPasteError,
  replaceFirst,
  uploadImage,
} from "@pixelvault-dev/paste";
import { PIXELVAULT_API } from "./image-host";

/** Types into the field, so the caret and React both follow. */
function edit(field: HTMLTextAreaElement, text: string, start: number, end: number, caret: SelectionMode) {
  field.setRangeText(text, start, end, caret);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Uploads images to the user's PixelVault account and puts them in the markdown,
 * with a placeholder in the meantime. Images added before there is a connection
 * wait for it.
 */
export function useImageUploads(
  fieldRef: RefObject<HTMLTextAreaElement | null>,
  savedKey: string | null,
  setContent: (update: (content: string) => string) => void
) {
  // Set once the user connects, or when PixelVault refuses the saved key.
  const [newKey, setNewKey] = useState<string | null>();
  const key = newKey === undefined ? savedKey : newKey;
  const [waiting, setWaiting] = useState<File[]>([]);
  const [active, setActive] = useState(0);
  const [error, setError] = useState("");

  async function upload(file: File, separator: string, withKey: string) {
    const placeholder = buildPlaceholder(file.name, crypto.randomUUID());
    const field = fieldRef.current;
    if (field) {
      edit(field, separator + placeholder, field.selectionStart, field.selectionEnd, "end");
    } else {
      setContent((content) => content + separator + placeholder);
    }

    setActive((n) => n + 1);
    let result = "";
    try {
      const { url } = await uploadImage(file, {
        publishableKey: withKey,
        endpoint: `${PIXELVAULT_API}/v1/images`,
      });
      result = buildImageMarkdown(url, file.name);
    } catch (err) {
      if (err instanceof PixelVaultPasteError && err.status === 401) {
        // The key was deleted in PixelVault: connect again, then retry.
        setNewKey(null);
        setWaiting((files) => [...files, file]);
      } else {
        setError(`Couldn’t add ${file.name}. ${err instanceof Error ? err.message : ""}`);
      }
    }

    // The field is gone while the preview is open.
    const current = fieldRef.current;
    if (current) {
      const at = current.value.indexOf(placeholder);
      if (at !== -1) edit(current, result, at, at + placeholder.length, "preserve");
    } else {
      setContent((content) => replaceFirst(content, placeholder, result));
    }
    setActive((n) => n - 1);
  }

  function start(files: File[], withKey: string) {
    setError("");
    files.forEach((file, i) => upload(file, i === 0 ? "" : "\n\n", withKey));
  }

  return {
    uploading: active > 0,
    error,
    setError,
    /** Images are waiting for the user to connect an account. */
    needsConnection: waiting.length > 0,
    add(files: File[]) {
      if (key) start(files, key);
      else setWaiting(files);
    },
    connected(withKey: string) {
      setNewKey(withKey);
      setWaiting([]);
      start(waiting, withKey);
    },
    cancelConnection: () => setWaiting([]),
  };
}
