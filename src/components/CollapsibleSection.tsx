"use client";

import { useId, useState, type ReactNode } from "react";

export default function CollapsibleSection({
  id,
  line,
  label,
  heading,
  children,
}: {
  id: string;
  line: number;
  label: string;
  heading: ReactNode;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const contentId = useId();

  return (
    <div className="collapsible-section">
      <h2 id={id} data-line={line}>
        <a href={`#${id}`} className="heading-anchor">#</a>
        {heading}
        <button
          type="button"
          className="collapse-btn"
          aria-expanded={isOpen}
          aria-controls={contentId}
          aria-label={`${isOpen ? "Collapse" : "Expand"} section: ${label}`}
          onClick={() => setIsOpen(!isOpen)}
        />
      </h2>
      {/* Hidden rather than removed: notes stay tied to the text inside. */}
      <div id={contentId} hidden={!isOpen}>
        {children}
      </div>
    </div>
  );
}
