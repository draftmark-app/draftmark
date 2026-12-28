"use client";

import { memo, useId, useState, useCallback, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import MermaidDiagram from "./MermaidDiagram";
import type { Components } from "react-markdown";

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [code]);

  return (
    <button type="button" className="code-copy-btn" onClick={handleCopy}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

function textContent(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textContent).join("");
  if (node && typeof node === "object" && "props" in node) {
    const props = node.props as { children?: ReactNode };
    return textContent(props.children);
  }
  return "";
}

type HastNode = {
  type: string;
  tagName?: string;
  position?: { start: { line: number } };
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const IS_BLOCK: Record<string, true> = {
  p: true, li: true, pre: true, blockquote: true, tr: true, hr: true,
  h1: true, h2: true, h3: true, h4: true, h5: true, h6: true,
};

/** Records which markdown line each block came from (`data-line`), so a note on
 *  a line can be shown beside the rendered text. */
function rehypeSourceLines({ offset }: { offset: number }) {
  return function visit(node: HastNode) {
    if (node.tagName && IS_BLOCK[node.tagName] && node.position) {
      node.properties = {
        ...node.properties,
        "data-line": node.position.start.line + offset,
      };
    }
    node.children?.forEach(visit);
  };
}

function Markdown({
  content,
  components: activeComponents,
  lineOffset,
}: {
  content: string;
  components: Components;
  lineOffset: number;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight, [rehypeSourceLines, { offset: lineOffset }]]}
      components={activeComponents}
    >
      {content}
    </ReactMarkdown>
  );
}

const sourceLine = (props: object) =>
  (props as Record<string, number | undefined>)["data-line"];

const components: Components = {
  a({ href, children, title }) {
    // User-authored content is untrusted: never hand it dofollow link equity.
    // External links get ugc + nofollow; in-page anchors stay plain.
    const isExternal = typeof href === "string" && /^https?:\/\//i.test(href);
    if (!isExternal) {
      return (
        <a href={href} title={title}>
          {children}
        </a>
      );
    }
    return (
      <a
        href={href}
        title={title}
        target="_blank"
        rel="nofollow ugc noopener noreferrer"
      >
        {children}
      </a>
    );
  },
  h2({ children, ...props }) {
    const text = textContent(children);
    const id = slugify(text);
    return (
      <h2 id={id} data-line={sourceLine(props)}>
        <a href={`#${id}`} className="heading-anchor">#</a>
        {children}
      </h2>
    );
  },
  h3({ children, ...props }) {
    const text = textContent(children);
    const id = slugify(text);
    return (
      <h3 id={id} data-line={sourceLine(props)}>
        <a href={`#${id}`} className="heading-anchor">#</a>
        {children}
      </h3>
    );
  },
  code({ className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || "");
    const lang = match?.[1];
    const content = String(children).replace(/\n$/, "");

    if (lang === "mermaid") {
      return <MermaidDiagram chart={content} />;
    }

    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },
  pre({ children, ...props }) {
    return (
      <div className="code-block-wrapper">
        <CopyButton code={textContent(children).replace(/\n$/, "")} />
        <pre data-line={sourceLine(props)}>{children}</pre>
      </div>
    );
  },
};

// When `demoteH1` is set, in-content H1s render as H2s so a page whose template
// already owns the single <h1> (the doc title) never emits a second one. Uses
// the AST node (not a text regex) so `#` inside code blocks is left untouched.
const componentsWithDemotedH1: Components = {
  ...components,
  h1({ children, ...props }) {
    const text = textContent(children);
    const id = slugify(text);
    return (
      <h2 id={id} data-line={sourceLine(props)}>
        <a href={`#${id}`} className="heading-anchor">#</a>
        {children}
      </h2>
    );
  },
};

type Section = {
  headingText: string; // may contain inline markdown
  headingId: string;
  /** Line of the heading within the content that was split, starting at 1. */
  line: number;
  /** How many lines come before `content`. */
  contentOffset: number;
  content: string;
};

function splitIntoSections(content: string): { preamble: string; sections: Section[] } {
  const lines = content.split("\n");
  let preamble = "";
  const sections: Section[] = [];
  let current: (Omit<Section, "content"> & { lines: string[] }) | null = null;

  function finishSection() {
    if (!current) return;
    const { lines: sectionLines, ...section } = current;
    sections.push({ ...section, content: sectionLines.join("\n") });
  }
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trimStart().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
    }

    if (inCodeBlock) {
      if (current) current.lines.push(line);
      else preamble += line + "\n";
      continue;
    }

    // ATX h2: ## heading
    const atxMatch = line.match(/^##\s+(.+?)(?:\s+#+)?$/);
    // Setext h2: text followed by line of ---
    const isSetext = !atxMatch && i + 1 < lines.length &&
      lines[i + 1].match(/^-{3,}\s*$/) &&
      line.trim().length > 0 &&
      !line.startsWith("#") &&
      !line.startsWith(">") &&
      !line.startsWith("-") &&
      !line.startsWith("*");

    if (atxMatch || isSetext) {
      finishSection();
      const headingText = atxMatch ? atxMatch[1].trim() : line.trim();
      const headingLine = i + 1;
      // For setext, skip the underline
      if (isSetext) i++;
      current = {
        headingText,
        headingId: slugify(headingText),
        line: headingLine,
        contentOffset: i + 1,
        lines: [],
      };
    } else {
      if (current) {
        current.lines.push(line);
      } else {
        preamble += line + "\n";
      }
    }
  }

  finishSection();

  return { preamble, sections };
}

/** Renders a heading's inline markdown without wrapping it in a paragraph. */
const inlineComponents: Components = {
  p: ({ children }) => <>{children}</>,
};

function CollapsibleSection({
  section,
  components: activeComponents,
  lineOffset,
}: {
  section: Section;
  components: Components;
  lineOffset: number;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const contentId = useId();

  return (
    <div className="collapsible-section">
      <h2 id={section.headingId} data-line={section.line + lineOffset}>
        <a href={`#${section.headingId}`} className="heading-anchor">#</a>
        <ReactMarkdown
          allowedElements={["p", "code", "em", "strong", "del"]}
          unwrapDisallowed
          remarkPlugins={[remarkGfm]}
          components={inlineComponents}
        >
          {section.headingText}
        </ReactMarkdown>
        <button
          type="button"
          className="collapse-btn"
          aria-expanded={isOpen}
          aria-controls={contentId}
          aria-label={`${isOpen ? "Collapse" : "Expand"} section: ${section.headingText}`}
          onClick={() => setIsOpen(!isOpen)}
        />
      </h2>
      {/* Hidden rather than removed: notes stay tied to the text inside. */}
      <div id={contentId} hidden={!isOpen}>
        <Markdown
          content={section.content}
          components={activeComponents}
          lineOffset={section.contentOffset + lineOffset}
        />
      </div>
    </div>
  );
}

function MarkdownPreview({
  content,
  demoteH1 = false,
  lineOffset = 0,
}: {
  content: string;
  demoteH1?: boolean;
  /** Lines of the original markdown that come before `content`. */
  lineOffset?: number;
}) {
  const activeComponents = demoteH1 ? componentsWithDemotedH1 : components;
  const { preamble, sections } = splitIntoSections(content);

  return (
    <div className="markdown-body">
      {preamble.trim() && (
        <Markdown
          content={preamble}
          components={activeComponents}
          lineOffset={lineOffset}
        />
      )}
      {sections.map((section) => (
        <CollapsibleSection
          key={section.line}
          section={section}
          components={activeComponents}
          lineOffset={lineOffset}
        />
      ))}
    </div>
  );
}

// Rendering a long document is the costly part of the page, and the notes
// around it change often.
export default memo(MarkdownPreview);
