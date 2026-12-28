"use client";

import { useState } from "react";

type Props = {
  url: string;
  rawUrl?: string | null;
};

export default function ShareBanner({ url, rawUrl }: Props) {
  const [copied, setCopied] = useState<"url" | "raw" | null>(null);

  function handleCopy(value: string, which: "url" | "raw") {
    navigator.clipboard.writeText(value);
    setCopied(which);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="share-banner">
      <span>This doc is private. Anyone with this link can read it:</span>
      <code>{url}</code>
      <button type="button" className="text-btn" onClick={() => handleCopy(url, "url")}>
        {copied === "url" ? "Copied" : "Copy link"}
      </button>
      {rawUrl && (
        <button type="button" className="text-btn" onClick={() => handleCopy(rawUrl, "raw")}>
          {copied === "raw" ? "Copied" : "Copy .md link"}
        </button>
      )}
    </div>
  );
}
