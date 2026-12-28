"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Thread } from "./useComments";

type Located = { id: string; range?: Range; element?: HTMLElement; line?: number };

/** Text that is on the page but is not part of the document. */
const NOT_DOCUMENT =
  ".heading-anchor, .code-copy-btn, .line-number, .note, .note-form, svg, style";

type TextIndex = { text: string; nodes: Text[]; starts: number[] };

/** The document's text without whitespace, so a passage still matches when the
 *  selection crossed a paragraph break or a line wrap. */
function indexText(body: HTMLElement): TextIndex {
  const walker = document.createTreeWalker(
    body,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    (node) => {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      return (node as Element).matches(NOT_DOCUMENT)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_SKIP;
    }
  );
  const nodes: Text[] = [];
  const starts: number[] = [];
  const parts: string[] = [];
  let length = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const text = node.data.replace(/\s+/g, "");
    if (!text) continue;
    nodes.push(node);
    starts.push(length);
    parts.push(text);
    length += text.length;
  }
  return { text: parts.join(""), nodes, starts };
}

function pointAt({ nodes, starts }: TextIndex, position: number) {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (starts[mid] <= position) low = mid;
    else high = mid - 1;
  }
  const { data } = nodes[low];
  let remaining = position - starts[low];
  let offset = 0;
  for (; offset < data.length; offset++) {
    if (/\s/.test(data[offset])) continue;
    if (remaining-- === 0) break;
  }
  return { node: nodes[low], offset };
}

function findPassage(index: TextIndex, passage: string): Range | null {
  const needle = passage.replace(/\s+/g, "");
  const at = needle ? index.text.indexOf(needle) : -1;
  if (at === -1) return null;
  const start = pointAt(index, at);
  const end = pointAt(index, at + needle.length - 1);
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset + 1);
  return range;
}

/** The innermost block that starts on or before `line` of the markdown. */
function findBlock(body: HTMLElement, line: number): HTMLElement | null {
  let found: HTMLElement | null = null;
  let foundLine = 0;
  for (const el of body.querySelectorAll<HTMLElement>("[data-line]")) {
    const start = Number(el.dataset.line);
    if (start <= line && start >= foundLine) {
      found = el;
      foundLine = start;
    }
  }
  return found;
}

function locate(body: HTMLElement, threads: Thread[]): Located[] {
  const located: Located[] = [];
  let index: TextIndex | null = null;
  for (const { root } of threads) {
    if (root.anchor_type === "selection" && root.anchor_text) {
      index ??= indexText(body);
      const range = findPassage(index, root.anchor_text);
      if (range) located.push({ id: root.id, range });
    } else if (root.anchor_type === "line" && root.anchor_ref != null) {
      const element = findBlock(body, root.anchor_ref);
      if (element) located.push({ id: root.id, element, line: root.anchor_ref });
    }
  }
  return located;
}

/** Vertical centre of the anchor's first line, in viewport coordinates. */
function anchorY({ range, element, line }: Located): number {
  let rect = range?.getClientRects()[0] ?? element?.getBoundingClientRect();
  if (!rect || rect.height === 0) {
    // Inside a collapsed section: point at its heading instead.
    const inside = element ?? range?.startContainer.parentElement;
    rect = inside?.closest(".collapsible-section")?.getBoundingClientRect();
    if (!rect) return 0;
  }
  if (element?.tagName === "PRE" && line != null) {
    // Blocks of code keep one line per source line, so point at the exact one.
    // The first source line is the opening fence.
    const style = getComputedStyle(element);
    const lineHeight = parseFloat(style.lineHeight);
    const row = Math.max(0, line - Number(element.dataset.line) - 1);
    const y = parseFloat(style.paddingTop) + (row + 0.5) * lineHeight;
    return rect.top + Math.min(y, rect.height);
  }
  return rect.top + Math.min(rect.height, 30) / 2;
}

const HIGHLIGHTS = ["note-human", "note-agent", "note-active"] as const;

/** Rendered as a <style> element by DocView. These belong in globals.css, but
 *  the CSS parser in Next.js 16.1 fails the whole build on ::highlight(). */
export const HIGHLIGHT_CSS = `
::highlight(note-human), ::highlight(note-draft) { background-color: var(--highlight); }
::highlight(note-agent) { background-color: var(--pen-wash); text-decoration: underline wavy var(--pen) 1.5px; }
::highlight(note-active) { background-color: var(--highlight-strong); }
`;

/**
 * Ties comment threads to the text they are about. Marks the passages (yellow
 * for people, a red wavy line for agents) and reports how far down the document
 * each one sits, so its note can be placed beside it.
 *
 * Passages are painted with the CSS Custom Highlight API, which leaves the
 * DOM React rendered untouched.
 */
export function useNoteAnchors({
  bodyRef,
  threads,
  view,
  activeId,
  onActivate,
}: {
  bodyRef: React.RefObject<HTMLElement | null>;
  threads: Thread[];
  /** Anything that swaps the rendered document, e.g. "read" and "source". */
  view: string;
  activeId: string | null;
  onActivate: (id: string) => void;
}) {
  const [positions, setPositions] = useState<Record<string, number>>({});
  const locatedRef = useRef<Located[]>([]);

  const measure = useCallback(() => {
    const body = bodyRef.current;
    if (!body) return;
    const top = body.getBoundingClientRect().top;
    const next: Record<string, number> = {};
    for (const item of locatedRef.current) {
      next[item.id] = Math.round(anchorY(item) - top);
    }
    setPositions((prev) => {
      const ids = Object.keys(next);
      const same =
        ids.length === Object.keys(prev).length &&
        ids.every((id) => prev[id] === next[id]);
      return same ? prev : next;
    });
  }, [bodyRef]);

  // Locate and paint.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const located = locate(body, threads);
    locatedRef.current = located;

    const byId = new Map(threads.map((t) => [t.root.id, t.root]));
    const registry = globalThis.CSS?.highlights;
    const marks = { human: [] as Range[], agent: [] as Range[] };
    for (const { id, range, element } of located) {
      const root = byId.get(id);
      if (!root || root.status !== "open") continue;
      const kind = root.author_type === "agent" ? "agent" : "human";
      if (range) marks[kind].push(range);
      else if (element) element.dataset.noted = kind;
    }
    registry?.set("note-human", new Highlight(...marks.human));
    registry?.set("note-agent", new Highlight(...marks.agent));

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);

    return () => {
      observer.disconnect();
      for (const { element } of located) delete element?.dataset.noted;
      for (const name of HIGHLIGHTS) registry?.delete(name);
    };
  }, [bodyRef, threads, view, measure]);

  // Emphasise the note being looked at.
  useEffect(() => {
    const active = locatedRef.current.find((item) => item.id === activeId);
    if (active?.element) active.element.dataset.notedActive = "";
    if (active?.range) {
      globalThis.CSS?.highlights?.set("note-active", new Highlight(active.range));
    }
    return () => {
      delete active?.element?.dataset.notedActive;
      globalThis.CSS?.highlights?.delete("note-active");
    };
  }, [activeId, positions]);

  // Clicking marked text opens its note.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    function handleClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (target.closest("a, button, input, textarea, .note, .note-form")) return;
      if (!window.getSelection()?.isCollapsed) return;
      const hit = locatedRef.current.find(({ range, element }) =>
        range
          ? [...range.getClientRects()].some(
              (r) =>
                e.clientX >= r.left &&
                e.clientX <= r.right &&
                e.clientY >= r.top &&
                e.clientY <= r.bottom
            )
          : element?.contains(target) && element.dataset.noted
      );
      if (hit) onActivate(hit.id);
    }
    body.addEventListener("click", handleClick);
    return () => body.removeEventListener("click", handleClick);
  }, [bodyRef, onActivate]);

  const scrollTo = useCallback((id: string) => {
    const item = locatedRef.current.find((l) => l.id === id);
    const element = item?.element ?? item?.range?.startContainer.parentElement;
    element?.scrollIntoView({ block: "center" });
  }, []);

  return { positions, scrollTo };
}
