"use client";

import { useEffect, useRef, useState } from "react";
import InlineCommentForm from "./InlineCommentForm";
import type { NoteContext } from "./NoteThread";

type Selected = {
  text: string;
  range: Range;
  top: number;
  bottom: number;
  left: number;
};

const FORM_WIDTH = 320;

/** Select any text in the document to leave a note on it. */
export default function SelectionCommentPopover({
  containerRef,
  context,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
  context: NoteContext;
}) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const [writing, setWriting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (writing) return;
    function handleMouseUp() {
      const container = containerRef.current;
      const selection = window.getSelection();
      const text = selection?.toString().trim();
      if (!container || !selection || selection.isCollapsed || !text) {
        setSelected(null);
        return;
      }
      const range = selection.getRangeAt(0);
      const inside = range.commonAncestorContainer;
      const element = inside instanceof Element ? inside : inside.parentElement;
      if (!container.contains(inside) || element?.closest(".note, .note-form")) {
        return;
      }
      const rect = range.getBoundingClientRect();
      const box = container.getBoundingClientRect();
      setSelected({
        text,
        range: range.cloneRange(),
        top: rect.top - box.top,
        bottom: rect.bottom - box.top,
        left: Math.min(
          Math.max(0, rect.left - box.left + rect.width / 2),
          box.width
        ),
      });
    }
    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [containerRef, writing]);

  function close() {
    setWriting(false);
    setSelected(null);
    window.getSelection()?.removeAllRanges();
  }

  useEffect(() => {
    if (!writing) return;
    function handleMouseDown(e: MouseEvent) {
      if (!formRef.current?.contains(e.target as Node)) close();
    }
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [writing]);

  // The browser drops the selection once the form has focus; keep the passage
  // marked while the note is being written.
  useEffect(() => {
    if (!writing || !selected) return;
    globalThis.CSS?.highlights?.set("note-draft", new Highlight(selected.range));
    return () => {
      globalThis.CSS?.highlights?.delete("note-draft");
    };
  }, [writing, selected]);

  if (!selected) return null;

  if (!writing) {
    return (
      <button
        type="button"
        className="selection-btn"
        style={{ top: selected.top - 42, left: selected.left }}
        onClick={() => setWriting(true)}
      >
        Add a note
      </button>
    );
  }

  return (
    <div
      ref={formRef}
      className="selection-form"
      style={{
        top: selected.bottom + 8,
        left: `clamp(0px, ${selected.left - FORM_WIDTH / 2}px, calc(100% - ${FORM_WIDTH}px))`,
        width: FORM_WIDTH,
      }}
    >
      <InlineCommentForm
        anchor={{ anchor_type: "selection", anchor_text: selected.text }}
        context={context}
        onDone={close}
      />
    </div>
  );
}
