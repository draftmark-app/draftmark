import { Fragment, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Options } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

/** Text, or an element with its props and children. Plain JSON. */
export type MarkdownNode =
  | string
  | [tag: string, props: Record<string, unknown>, ...children: MarkdownNode[]];

export type MarkdownSection = {
  headingText: string; // may contain inline markdown
  headingId: string;
  heading: MarkdownNode[];
  /** Line of the heading in the original markdown, starting at 1. */
  line: number;
  body: MarkdownNode[];
};

/**
 * Parsed and highlighted markdown, ready for <MarkdownBody>. Parsing is by far
 * the slowest part of showing a doc, so long ones are stored (rendered-doc.ts).
 * When this shape or what parsing puts in it changes, raise FORMAT there.
 */
export type MarkdownDocument = {
  preamble: MarkdownNode[];
  sections: MarkdownSection[];
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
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

// Setting up the highlighter registers every language, and each section is
// parsed on its own, so they all share one.
const highlight = rehypeHighlight();
const rehypeSharedHighlight = () => highlight;

function toNodes(node: ReactNode): MarkdownNode[] {
  if (typeof node === "string") return [node];
  if (Array.isArray(node)) return node.flatMap(toNodes);
  if (!isValidElement<{ children?: ReactNode }>(node)) return [];
  const { children, ...props } = node.props;
  if (node.type === Fragment) return toNodes(children);
  return [[node.type as string, props, ...toNodes(children)]];
}

// Without `components`, react-markdown returns only plain HTML elements, with
// unsafe links and raw HTML already dealt with.
const parse = (options: Options) => toNodes(ReactMarkdown(options));

function parseBlocks(content: string, lineOffset: number): MarkdownNode[] {
  return parse({
    children: content,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSharedHighlight, [rehypeSourceLines, { offset: lineOffset }]],
  });
}

/** A heading's inline markdown, without the paragraph around it. */
function parseInline(text: string): MarkdownNode[] {
  const nodes = parse({
    children: text,
    allowedElements: ["p", "code", "em", "strong", "del"],
    unwrapDisallowed: true,
    remarkPlugins: [remarkGfm],
  });
  return nodes.flatMap((node) => {
    if (typeof node === "string" || node[0] !== "p") return [node];
    const [, , ...children] = node;
    return children;
  });
}

type RawSection = {
  headingText: string;
  /** Line of the heading within the content that was split, starting at 1. */
  line: number;
  /** How many lines come before the section's text. */
  contentOffset: number;
  lines: string[];
};

function splitIntoSections(content: string): { preamble: string; sections: RawSection[] } {
  const lines = content.split("\n");
  let preamble = "";
  const sections: RawSection[] = [];
  let current: RawSection | null = null;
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
      const headingLine = i + 1;
      // For setext, skip the underline
      if (isSetext) i++;
      current = {
        headingText: atxMatch ? atxMatch[1].trim() : line.trim(),
        line: headingLine,
        contentOffset: i + 1,
        lines: [],
      };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      preamble += line + "\n";
    }
  }

  return { preamble, sections };
}

/** `lineOffset`: lines of the original markdown that come before `content`. */
export function parseMarkdown(content: string, lineOffset = 0): MarkdownDocument {
  const { preamble, sections } = splitIntoSections(content);
  return {
    preamble: preamble.trim() ? parseBlocks(preamble, lineOffset) : [],
    sections: sections.map(({ headingText, line, contentOffset, lines }) => ({
      headingText,
      headingId: slugify(headingText),
      heading: parseInline(headingText),
      line: line + lineOffset,
      body: parseBlocks(lines.join("\n"), contentOffset + lineOffset),
    })),
  };
}
