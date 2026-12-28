"use client";

import { useEffect, useRef, useState } from "react";

export default function MermaidDiagram({ chart }: { chart: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      const mermaid = (await import("mermaid")).default;

      // Mermaid needs literal colours, so read them from the active theme.
      const style = getComputedStyle(document.documentElement);
      const color = (name: string) => style.getPropertyValue(name).trim();
      const [paper, surface, ink] = ["--paper", "--surface", "--ink"].map(color);
      mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        themeVariables: {
          primaryColor: paper,
          primaryTextColor: ink,
          primaryBorderColor: ink,
          lineColor: ink,
          secondaryColor: surface,
          tertiaryColor: paper,
          background: paper,
          mainBkg: paper,
          nodeBorder: ink,
          clusterBkg: surface,
          clusterBorder: color("--line"),
          edgeLabelBackground: paper,
          fontFamily: "inherit",
        },
      });

      if (cancelled || !containerRef.current) return;

      try {
        const id = `mermaid-${Math.random().toString(36).slice(2, 9)}`;
        const { svg } = await mermaid.render(id, chart);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render diagram");
        }
      }
    }

    render();

    // Re-render on theme change
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === "data-theme") {
          render();
          break;
        }
      }
    });
    observer.observe(document.documentElement, { attributes: true });

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [chart]);

  if (error) {
    return (
      <div className="mermaid-error">
        <pre>{chart}</pre>
        <p className="form-error">This diagram could not be drawn: {error}</p>
      </div>
    );
  }

  return <div ref={containerRef} className="mermaid-container" />;
}
