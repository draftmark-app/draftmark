import { renderOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Draftmark for RFCs & Proposals — write, get sign-off, move on";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgImage({
    title: ["Write the proposal.", "Get the sign-off."],
    subtitle: "Async review with a deadline, a reviewer count and notes on exact lines.",
  });
}
