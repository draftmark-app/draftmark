import { renderOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Draftmark CLI — share markdown from your terminal";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgImage({
    title: ["Share markdown", "from your terminal"],
    subtitle:
      "Publish a file, read the notes as JSON and close the review from the shell.",
  });
}
