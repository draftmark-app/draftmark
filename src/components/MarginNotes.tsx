"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import NoteThread, { type NoteContext } from "./NoteThread";
import type { Thread } from "@/lib/useComments";

const GAP = 22;
/** Space between the text and the notes; matches --gutter in globals.css. */
const GUTTER = 72;
/** Distance from a note's top to the middle of its first line. */
const FIRST_LINE = 12;

type Placed = { thread: Thread; y: number };
type Layout = { tops: Record<string, number>; height: number };

/**
 * Notes beside the text they are about. Each sits level with its passage; when
 * two would overlap the later one moves down, except that the active note keeps
 * its place and the others make room.
 */
export default function MarginNotes({
  notes,
  activeId,
  onActivate,
  context,
}: {
  /** In document order. */
  notes: Placed[];
  activeId: string | null;
  onActivate: (id: string) => void;
  context: NoteContext;
}) {
  const elements = useRef(new Map<string, HTMLElement>());
  const [layout, setLayout] = useState<Layout>({ tops: {}, height: 0 });

  const arrange = useCallback(() => {
    const items = notes.map(({ thread, y }) => ({
      id: thread.root.id,
      want: y - FIRST_LINE,
      height: elements.current.get(thread.root.id)?.offsetHeight ?? 0,
    }));
    const tops: number[] = [];
    const pivot = Math.max(0, items.findIndex((item) => item.id === activeId));
    for (let i = pivot; i < items.length; i++) {
      const below = i > pivot ? tops[i - 1] + items[i - 1].height + GAP : -Infinity;
      tops[i] = Math.max(items[i].want, below);
    }
    for (let i = pivot - 1; i >= 0; i--) {
      tops[i] = Math.min(items[i].want, tops[i + 1] - GAP - items[i].height);
    }
    // Making room upwards can run off the top; push everything back down.
    let bottom = 0;
    items.forEach((item, i) => {
      tops[i] = Math.max(tops[i], bottom);
      bottom = tops[i] + item.height + GAP;
    });
    const next: Layout = {
      tops: Object.fromEntries(items.map((item, i) => [item.id, tops[i]])),
      height: bottom,
    };
    setLayout((prev) =>
      prev.height === next.height &&
      items.every((item) => prev.tops[item.id] === next.tops[item.id])
        ? prev
        : next
    );
  }, [notes, activeId]);

  useLayoutEffect(() => {
    // Notes are sized by the browser, so placing them needs a second pass.
    arrange();
    const observer = new ResizeObserver(arrange);
    for (const el of elements.current.values()) observer.observe(el);
    return () => observer.disconnect();
  }, [arrange]);

  return (
    <div className="margin-notes" style={{ height: layout.height }}>
      <svg className="note-lines" width={GUTTER} height={layout.height} aria-hidden="true">
        {notes.map(({ thread, y }, i) => {
          const top = layout.tops[thread.root.id];
          if (top === undefined) return null;
          const end = top + FIRST_LINE;
          const bend = GUTTER - 12 - (i % 5) * 8;
          return (
            <path
              key={thread.root.id}
              d={`M0 ${y}H${bend}V${end}H${GUTTER}`}
              data-active={thread.root.id === activeId || undefined}
              data-closed={thread.root.status !== "open" || undefined}
            />
          );
        })}
      </svg>
      {notes.map(({ thread }) => {
        const { id } = thread.root;
        const top = layout.tops[id];
        return (
          <div
            key={id}
            ref={(el) => {
              if (el) elements.current.set(id, el);
              else elements.current.delete(id);
            }}
            className="margin-note"
            style={{ top, visibility: top === undefined ? "hidden" : undefined }}
            onClick={() => onActivate(id)}
            onFocus={() => onActivate(id)}
          >
            <NoteThread thread={thread} context={context} active={id === activeId} />
          </div>
        );
      })}
    </div>
  );
}
