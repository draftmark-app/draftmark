"use client";

import { useState, useMemo } from "react";
import InlineCommentForm from "./InlineCommentForm";
import NoteThread, { type NoteContext } from "./NoteThread";
import type { Thread } from "@/lib/useComments";

type Props = {
  content: string;
  context: NoteContext;
  /** Line notes to show under their line. Empty when the margin shows them. */
  threads: Thread[];
};

/** The markdown itself, with line numbers. Click a line to leave a note on it. */
export default function LineNumberedMarkdown({ content, context, threads }: Props) {
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const lines = useMemo(() => content.split("\n"), [content]);

  const codeBlockLines = useMemo(() => {
    const inCode = new Set<number>();
    let inside = false;
    lines.forEach((line, i) => {
      if (line.trimStart().startsWith("```")) {
        inCode.add(i + 1);
        inside = !inside;
      } else if (inside) {
        inCode.add(i + 1);
      }
    });
    return inCode;
  }, [lines]);

  const threadsByLine = useMemo(() => {
    const map = new Map<number, Thread[]>();
    for (const thread of threads) {
      const line = thread.root.anchor_ref;
      if (line == null) continue;
      map.set(line, [...(map.get(line) ?? []), thread]);
    }
    return map;
  }, [threads]);

  function toggleLine(lineNum: number) {
    // Selecting text to copy it is not a request to comment.
    if (!context.canComment || !window.getSelection()?.isCollapsed) return;
    setActiveLine((prev) => (prev === lineNum ? null : lineNum));
  }

  return (
    <div className="source" data-can-comment={context.canComment || undefined}>
      {lines.map((line, i) => {
        const lineNum = i + 1;
        const text = (
          <FormattedLine line={line} inCodeBlock={codeBlockLines.has(lineNum)} />
        );
        return (
          <div key={lineNum}>
            <div
              className="source-line"
              data-line={lineNum}
              data-active={activeLine === lineNum || undefined}
              onClick={() => toggleLine(lineNum)}
            >
              {context.canComment ? (
                <button
                  type="button"
                  className="line-number"
                  aria-label={`Leave a note on line ${lineNum}`}
                >
                  {lineNum}
                </button>
              ) : (
                <span className="line-number">{lineNum}</span>
              )}
              <span className="line-text">{text}</span>
            </div>
            {threadsByLine.get(lineNum)?.map((thread) => (
              <NoteThread key={thread.root.id} thread={thread} context={context} />
            ))}
            {activeLine === lineNum && (
              <InlineCommentForm
                anchor={{ anchor_type: "line", anchor_ref: lineNum }}
                context={context}
                onDone={() => setActiveLine(null)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function FormattedLine({ line, inCodeBlock }: { line: string; inCodeBlock: boolean }) {
  if (!line) return <>{"\u00A0"}</>;

  // Code fence markers
  if (line.trimStart().startsWith("```")) {
    const lang = line.trimStart().slice(3).trim();
    return (
      <span className="md-code-fence">
        {line.slice(0, line.indexOf("```"))}```{lang && <span className="md-code-lang">{lang}</span>}
      </span>
    );
  }

  // Inside code blocks — no formatting
  if (inCodeBlock) return <span className="md-code-line">{line}</span>;

  // Headings
  const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
  if (headingMatch) {
    const level = headingMatch[1].length;
    return (
      <span className={`md-heading md-h${level}`}>
        <span className="md-heading-marker">{headingMatch[1]} </span>
        <span className="md-heading-text">{formatInline(headingMatch[2])}</span>
      </span>
    );
  }

  // Horizontal rules
  if (/^(-{3,}|_{3,}|\*{3,})\s*$/.test(line)) {
    return <span className="md-hr">{line}</span>;
  }

  // List items
  const listMatch = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
  if (listMatch) {
    return (
      <span className="md-list-item">
        {listMatch[1]}<span className="md-list-marker">{listMatch[2]}</span> {formatInline(listMatch[3])}
      </span>
    );
  }

  // Blockquote
  if (line.startsWith(">")) {
    return (
      <span className="md-blockquote">
        <span className="md-blockquote-marker">&gt;</span>{formatInline(line.slice(1))}
      </span>
    );
  }

  // Table rows
  if (line.includes("|")) {
    // Separator row
    if (/^\|?[\s-:|]+\|?$/.test(line)) {
      return <span className="md-table-sep">{line}</span>;
    }
    return <span className="md-table-row">{formatInline(line)}</span>;
  }

  return <>{formatInline(line)}</>;
}

function formatInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  // Match: **bold**, `code`, *italic*, [link](url)
  const regex = /(\*\*(.+?)\*\*|`([^`]+)`|\*(.+?)\*|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[2]) {
      // **bold**
      parts.push(
        <span key={match.index} className="md-bold">
          <span className="md-marker">**</span>{match[2]}<span className="md-marker">**</span>
        </span>
      );
    } else if (match[3]) {
      // `code`
      parts.push(
        <span key={match.index} className="md-inline-code">
          <span className="md-marker">`</span>{match[3]}<span className="md-marker">`</span>
        </span>
      );
    } else if (match[4]) {
      // *italic*
      parts.push(
        <span key={match.index} className="md-italic">
          <span className="md-marker">*</span>{match[4]}<span className="md-marker">*</span>
        </span>
      );
    } else if (match[5] && match[6]) {
      // [link](url)
      parts.push(
        <span key={match.index} className="md-link">
          <span className="md-marker">[</span>{match[5]}<span className="md-marker">](</span>
          <span className="md-link-url">{match[6]}</span><span className="md-marker">)</span>
        </span>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? <>{parts}</> : <>{text}</>;
}
