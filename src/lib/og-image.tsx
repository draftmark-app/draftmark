import { ImageResponse } from "next/og";
import { snippet } from "./format";
import { ogFonts } from "./og-fonts";

// 1200×630 social cards. Same look as the site: ink on paper, one passage
// highlighted, "mark" underlined in red.

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const INK = "#111";
const PEN = "#d92b1a";
const HIGHLIGHT = "#ffe14d";

function card(content: React.ReactNode, footer?: string) {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "64px 72px 56px",
          background: "#fff",
          color: INK,
          fontFamily: "Schibsted Grotesk",
          fontWeight: 500,
        }}
      >
        {content}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            fontSize: 26,
            color: "#5b5b5b",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span style={{ fontSize: 38, fontWeight: 800, letterSpacing: "-0.03em", color: INK }}>
              draftmark
            </span>
            <svg width="98" height="11" viewBox="0 0 90 10">
              <path
                d="M2 6c18-5 34 3 50-1s24-2 35 0"
                fill="none"
                stroke={PEN}
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          {footer ? <span style={{ paddingBottom: 12 }}>{footer}</span> : null}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: ogFonts() }
  );
}

const column = { display: "flex", flexDirection: "column" } as const;

const headline = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  fontWeight: 800,
  letterSpacing: "-0.05em",
  lineHeight: 1.08,
} as const;

/** A stroke of highlighter behind one line of a headline. */
function Marked({ children }: { children: string }) {
  return (
    <div style={{ position: "relative", display: "flex" }}>
      <div
        style={{
          position: "absolute",
          top: "18%",
          bottom: "12%",
          left: -10,
          right: -14,
          background: HIGHLIGHT,
          transform: "skewX(-8deg)",
        }}
      />
      <span style={{ position: "relative" }}>{children}</span>
    </div>
  );
}

/** Card for a landing page. The last title line is highlighted. */
export function renderOgImage({
  title,
  subtitle,
}: {
  title: string[];
  subtitle: string;
}) {
  return card(
    <div style={column}>
      <div style={{ ...headline, fontSize: 92 }}>
        {title.map((line, i) =>
          i === title.length - 1 ? (
            <Marked key={line}>{line}</Marked>
          ) : (
            <span key={line}>{line}</span>
          )
        )}
      </div>
      <div style={{ display: "flex", marginTop: 36, maxWidth: 900, fontSize: 32, lineHeight: 1.4 }}>
        {subtitle}
      </div>
    </div>
  );
}

/** Card for the site itself: the home page headline, edits and all. */
export function renderHomeOgImage() {
  return card(
    <div style={{ ...headline, fontSize: 116 }}>
      <div style={{ display: "flex" }}>
        <span>Get your</span>
        <div style={{ position: "relative", display: "flex", margin: "0 30px" }}>
          <span style={{ color: "#b9b9b9" }}>draft</span>
          <svg
            width="290"
            height="24"
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            style={{ position: "absolute", left: -10, top: 62 }}
          >
            <path d="M0 6C20 2 40 9 62 4S92 6 100 3" fill="none" stroke={PEN} strokeWidth="2.4" />
          </svg>
        </div>
        <span style={{ color: PEN }}>plan</span>
      </div>
      <Marked>marked up</Marked>
      <span>before it ships.</span>
    </div>,
    "Share markdown. People and agents mark the exact line."
  );
}

/** Card for a doc. Callers decide what may be shown of a private one. */
export function renderDocOgImage({
  title,
  content,
  footer,
}: {
  title: string;
  content: string;
  footer?: string;
}) {
  const preview = snippet(content, 200);
  return card(
    <div style={column}>
      <div style={{ ...headline, fontSize: title.length > 40 ? 64 : 80 }}>
        {title.length > 90 ? `${title.slice(0, 90).trimEnd()}…` : title}
      </div>
      {preview ? (
        <div style={{ display: "flex", marginTop: 32, fontSize: 30, lineHeight: 1.45 }}>
          {preview}
        </div>
      ) : null}
    </div>,
    footer
  );
}
