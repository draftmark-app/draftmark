// Scripts and styles that this release doesn't have.
//
// Each release has its own set, with a hash in every name. A deploy takes a
// minute or two to reach all of Cloudflare, so a page from one release can ask
// a location running another for its files. The same happens when a tab stays
// open across a deploy. `deploy:workers` therefore copies every release's files
// to KV, and any release can serve them from there.

type StaticFilesEnv = {
  STATIC_FILES?: {
    getWithMetadata<Metadata>(
      key: string,
      type: "stream"
    ): Promise<{ value: ReadableStream | null; metadata: Metadata | null }>;
  };
};

/** Null when the request isn't for a build file. Cloudflare serves the files
 *  this release does have before the Worker runs. */
export async function serveMissingStaticFile(
  request: Request,
  env: StaticFilesEnv
): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith("/_next/static/")) return null;

  const file = await env.STATIC_FILES?.getWithMetadata<{ type: string }>(pathname, "stream");
  if (!file?.value) {
    // Never cached: the file may be about to arrive with the next release.
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }
  return new Response(file.value, {
    headers: {
      "Content-Type": file.metadata?.type ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
