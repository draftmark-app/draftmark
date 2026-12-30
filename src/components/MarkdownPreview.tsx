"use client";

import { memo } from "react";
import { parseMarkdown } from "@/lib/markdown-document";
import MarkdownBody from "./MarkdownBody";

/** Parses markdown in the browser, for text that is still being written. */
function MarkdownPreview({ content }: { content: string }) {
  return <MarkdownBody document={parseMarkdown(content)} />;
}

export default memo(MarkdownPreview);
