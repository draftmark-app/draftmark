import { renderOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Draftmark for Writers — write, get honest feedback, publish";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgImage({
    title: ["Write the draft.", "Get honest feedback."],
    subtitle: "Share a draft as a link and get notes on the exact sentence.",
  });
}
