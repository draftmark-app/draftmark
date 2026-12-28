"use client";

import { useEffect, useState } from "react";

type Heading = { id: string; text: string; level: 2 | 3 };

/** A column beside the document on wide screens, a collapsed list above it on
 *  narrow ones. */
export default function TableOfContents({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
}) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const elements = [
      ...container.querySelectorAll<HTMLElement>(
        ".markdown-body h2[id], .markdown-body h3[id]"
      ),
    ].filter((el) => el.id);

    // Headings only exist once the markdown has rendered.
    setHeadings(
      elements.map((el) => ({
        id: el.id,
        text: el.textContent?.replace(/^#/, "") ?? "",
        level: el.tagName === "H2" ? 2 : 3,
      }))
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActiveId(visible.target.id);
      },
      { rootMargin: "-80px 0px -60% 0px" }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [containerRef]);

  // Keeps its place in the layout either way.
  if (headings.length < 2) return <div className="toc" />;

  return (
    <nav className="toc" aria-label="Contents" data-open={open || undefined}>
      <button
        type="button"
        className="text-btn toc-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide contents" : "Contents"}
      </button>
      <ul>
        {headings.map((h, i) => (
          <li key={`${h.id}-${i}`} data-level={h.level}>
            <a
              href={`#${h.id}`}
              aria-current={activeId === h.id ? "true" : undefined}
              onClick={() => setOpen(false)}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
