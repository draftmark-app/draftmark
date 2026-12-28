import { renderOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Draftmark is OKF compatible — markdown your agents can read";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgImage({
    title: ["Markdown your", "agents can read"],
    subtitle:
      "Export docs and collections as Open Knowledge Format, readable by any agent.",
  });
}
