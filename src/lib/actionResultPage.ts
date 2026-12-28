// Minimal self-contained HTML page for email-link landing routes (confirm /
// unsubscribe). Carries its own styles so it needs no client bundle. `status` controls the HTTP code (200 ok, 400 invalid link).

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function actionResultPage(opts: {
  heading: string;
  message: string;
  linkUrl?: string;
  linkLabel?: string;
  // When set, render a same-origin POST form with a single button instead of a
  // link. Used so the state-changing step (confirm / unsubscribe) requires a
  // deliberate click — a GET link-prefetch or email scanner only renders the
  // page and can't trigger the mutation.
  formAction?: string;
  formButtonLabel?: string;
  status?: number;
}): Response {
  const action =
    opts.formAction && opts.formButtonLabel
      ? `<form method="post" action="${esc(opts.formAction)}"><button type="submit" class="btn">${esc(
          opts.formButtonLabel
        )}</button></form>`
      : opts.linkUrl && opts.linkLabel
        ? `<a href="${esc(opts.linkUrl)}" class="btn">${esc(opts.linkLabel)}</a>`
        : "";
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(opts.heading)} — Draftmark</title>
<style>
:root{color-scheme:light dark;--ink:light-dark(#111,#f1f1f1);--paper:light-dark(#fff,#161616)}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.5 "Schibsted Grotesk",system-ui,sans-serif}
div{max-width:440px;margin:0 auto;padding:80px 24px}
h1{margin:0 0 12px;font-size:36px;line-height:1.1;letter-spacing:-.035em}
p{margin:0}
.btn{display:inline-block;margin-top:24px;padding:11px 20px;border:0;border-radius:3px;background:var(--ink);color:var(--paper);font:inherit;font-size:15px;font-weight:700;text-decoration:none;cursor:pointer}
</style></head>
<body>
  <div>
    <h1>${esc(opts.heading)}</h1>
    <p>${esc(opts.message)}</p>
    ${action}
  </div>
</body></html>`;
  return new Response(html, {
    status: opts.status ?? 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
