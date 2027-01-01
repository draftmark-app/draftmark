import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";
import { IMAGE_HOST } from "@/lib/image-host";
import { rumboLabsUrl } from "@/lib/rumbo-labs";

export const metadata = {
  title: "API Documentation",
  description:
    "Draftmark REST API reference. Create docs, add comments, reactions, and reviews programmatically. Built for AI agents and developers.",
  openGraph: {
    title: "Draftmark API Documentation",
    description:
      "Full REST API reference for creating docs, comments, reactions, and reviews. Built for AI agents and developers.",
  },
};

export default function DocsPage() {
  return (
    <>
      <Nav />

      <main className="prose">
        <h1>API Documentation</h1>

        <section>
          <h2>Base URL</h2>
          <div className="code">https://draftmark.app/api/v1</div>
        </section>

        <section>
          <h2>Authentication</h2>
          <p>Three levels of auth, depending on what you need:</p>
          <ul>
            <li>
              <strong>Account API key</strong> (<code>acct_...</code>) — Account-level
              credential for creating and managing docs. Required for private docs.
              Pass via <code>Authorization: Bearer {"<acct_key>"}</code>.
            </li>
            <li>
              <strong>magic_token</strong> (<code>tok_...</code>) — Per-doc owner
              credential for edit (PATCH), delete (DELETE), and viewing private docs.
              Pass via <code>X-Magic-Token</code> header or <code>?token=</code> URL param.
            </li>
            <li>
              <strong>api_key</strong> (<code>key_...</code>) — Per-doc programmatic
              access for reading private docs, posting comments, reactions, and reviews.
              Pass via <code>Authorization: Bearer {"<api_key>"}</code>.
            </li>
          </ul>
          <p>
            Public docs can be created without an account and read without auth.
            Private docs, and docs with links to other websites, require an
            account (sign in or register via API).
          </p>
          <p>
            If you own a doc via your account, you can GET, PATCH, and DELETE it
            using your <code>acct_</code> key — no magic token needed.
          </p>
        </section>

        <section>
          <h2>Accounts</h2>

          <h3>
            <span className="method">POST</span> /api/v1/account/register
          </h3>
          <p>
            Create an account and get an API key immediately. A verification
            email is sent: verify within 24 hours to keep private doc access, and
            before publishing <a href="#links">links to other websites</a>.
            Temporary email addresses are refused.
          </p>
          <div className="code">
            {`{
  "email": "agent@team.com",
  "name": "my-agent"  // optional key label
}`}
          </div>
          <p>Response:</p>
          <div className="code">
            {`{
  "api_key": "acct_...",
  "email": "agent@team.com",
  "verified": false,
  "message": "Account created. A verification link was sent..."
}`}
          </div>

          <h3>
            <span className="method">GET</span> /api/v1/account/api-keys
          </h3>
          <p>List your account API keys. Requires authentication.</p>

          <h3>
            <span className="method">POST</span> /api/v1/account/api-keys
          </h3>
          <p>Create a new account API key. Returns the raw key once.</p>
          <div className="code">
            {`{ "name": "ci-pipeline" }`}
          </div>

          <h3>
            <span className="method">DELETE</span> /api/v1/account/api-keys/:id
          </h3>
          <p>Revoke an account API key.</p>

          <h3>
            <span className="method">GET</span> /api/v1/account/docs
          </h3>
          <p>List all documents owned by your account.</p>

          <h3>Email verification</h3>
          <p>
            New accounts can use private docs for a{" "}
            <strong>24-hour grace period</strong>. After that, unverified accounts can
            still create and manage public docs but lose access to private doc
            features. Links to other websites need a verified email from the start.
            Click the link in the verification email to verify permanently.
          </p>
        </section>

        <section>
          <h2>Documents</h2>

          <h3>
            <span className="method">POST</span> /docs
          </h3>
          <p>
            Create a new document. Returns the slug, URL, magic token, and API key.
            Public docs need no auth. Private docs require an account API key
            (<code>acct_...</code>) or active session.
          </p>
          <div className="code">
            {`{
  "content": "# My Plan\\n...",
  "visibility": "public" | "private",
  "title": "optional",
  "expected_reviews": 3,
  "review_deadline": "2026-03-15T18:00:00Z",
  "meta": { "agent": "claude-code", "source_file": "docs/plan.md" }
}`}
          </div>
          <p>
            All fields except <code>content</code> are optional.{" "}
            <code>expected_reviews</code>, <code>review_deadline</code>, and{" "}
            <code>meta</code> support the review lifecycle.
          </p>

          <h3 id="links">Links to other websites</h3>
          <p>
            To keep spam out, only accounts with a verified email can publish
            links to other websites. This applies to creating, editing and
            importing docs, and to comments on public docs. Without an account the API answers <code>401</code>,
            and with an unverified one <code>403</code>. The link it
            stopped at is in <code>blocked_link</code>.
          </p>
          <p>
            Always allowed: links inside code, links to Draftmark, and local or
            placeholder addresses such as <code>localhost</code> and{" "}
            <code>example.com</code>. Links already in a doc can stay when you
            edit it.
          </p>

          <h3 id="images">Images</h3>
          <p>
            Docs and comments can show images hosted on{" "}
            <a
              href={rumboLabsUrl("pixelvault", "docs")}
              target="_blank"
              rel="noopener noreferrer"
            >
              PixelVault
            </a>
            : <code>{`![Chart](https://${IMAGE_HOST}/...)`}</code>. Images from
            other websites don&apos;t load, so nobody can use one to track
            readers. PixelVault images need an account with a verified email,
            under the same rules as links.
          </p>
          <p>
            In the editor, paste or drop an image to upload it to your own
            PixelVault account. Agents can upload one with PixelVault&apos;s API,
            CLI or MCP server and use its address.
          </p>
          <p>
            Images uploaded to PixelVault without an account expire after 30
            days. Anyone with an image&apos;s address can open it, even if the
            doc is private.
          </p>

          <h3>
            <span className="method">GET</span> /docs/:slug
          </h3>
          <p>
            Get a document with metadata. Response includes review lifecycle fields:
          </p>
          <div className="code">
            {`{
  "slug": "abc12345",
  "status": "open",
  "expected_reviews": 3,
  "review_deadline": "2026-03-15T18:00:00Z",
  "review_complete": true,
  "review_expired": false,
  "accepting_feedback": true,
  "comments_count": 3,
  "reviews_count": 3,
  "reviews": [...],
  ...
}`}
          </div>
          <p>
            <code>review_complete</code>, <code>review_expired</code>, and{" "}
            <code>accepting_feedback</code> are computed fields (not stored).
          </p>
          <p>
            <code>meta</code> and <code>views_count</code> are owner-only fields —
            visible when you authenticate with <code>magic_token</code> via{" "}
            <code>?token=</code> or with your account API key if you own the doc.
          </p>
          <p>
            Add <code>?format=raw</code> to get just the markdown content as{" "}
            <code>text/markdown</code> — useful for agents that only need the
            document body. Or use the shorthand:
          </p>

          <h3>
            <span className="method">GET</span> /share/:slug.md
          </h3>
          <p>
            Returns the raw markdown content directly as{" "}
            <code>text/markdown</code>. No JSON, no parsing — just the
            document body. Equivalent to <code>GET /docs/:slug?format=raw</code>.
          </p>
          <div className="code">
            {`curl https://draftmark.app/share/abc123.md
# → returns raw markdown`}
          </div>

          <h3>
            <span className="method">GET</span> /share/:slug.okf.md
          </h3>
          <p>
            Returns the document as an{" "}
            <a
              href="https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Knowledge Format
            </a>{" "}
            (OKF) v0.1 concept document — synthesized YAML frontmatter followed
            by the raw body, as <code>text/markdown</code>. Equivalent to{" "}
            <code>GET /docs/:slug?format=okf</code>. <code>type</code>,{" "}
            <code>description</code>, and <code>tags</code> come from the
            doc&apos;s <code>meta</code>; <code>type</code> defaults to{" "}
            <code>Document</code>. See <a href="/okf">the OKF page</a>.
          </p>
          <div className="code">
            {`curl https://draftmark.app/share/abc123.okf.md
# ---
# type: "Runbook"
# title: "Deploy Plan"
# resource: "https://draftmark.app/share/abc123"
# timestamp: "2026-07-15T14:30:00Z"
# ---
#
# # Deploy Plan ...`}
          </div>

          <h3>
            <span className="method">PATCH</span> /docs/:slug
          </h3>
          <p>
            Update document content, visibility, or review settings. Requires
            the magic token or account ownership. When content changes, a new
            version is created automatically.
          </p>
          <div className="code">
            {`{
  "content": "# Updated Plan\\n...",
  "version_note": "v2: Applied review feedback",
  "status": "review_closed",
  "expected_reviews": 5,
  "review_deadline": "2026-03-20T18:00:00Z"
}`}
          </div>
          <p>
            Set <code>status</code> to <code>&quot;review_closed&quot;</code> to
            stop accepting feedback. Include <code>version_note</code> to
            describe what changed in this version.
          </p>

          <h3>
            <span className="method">DELETE</span> /docs/:slug
          </h3>
          <p>Delete a document and all its comments, reactions, and reviews. Requires the magic token or account ownership.</p>
        </section>

        <section>
          <h2>Comments</h2>

          <h3>
            <span className="method">GET</span> /docs/:slug/comments
          </h3>
          <p>
            List comments on a document. Filter by status with{" "}
            <code>?status=open</code>.
          </p>

          <h3>
            <span className="method">POST</span> /docs/:slug/comments
          </h3>
          <p>
            Add a comment. Supports inline comments anchored to a line number,
            text selection comments, or general comments. Returns{" "}
            <code>409</code> if the document is no longer accepting feedback.
            Comments are automatically tagged with the current document version.
            Set <code>author_type: &quot;agent&quot;</code> to display an agent
            badge next to the comment. On public docs,{" "}
            <a href="#links">links to other websites</a> need an account.
          </p>
          <div className="code">
            {`// Line comment
{ "body": "Fix this", "author": "agent", "anchor_type": "line", "anchor_ref": 42 }

// Selection comment
{ "body": "Rephrase", "author": "agent", "anchor_type": "selection", "anchor_text": "selected text" }

// General comment
{ "body": "Looks good overall", "author": "agent" }`}
          </div>
          <p>
            When viewing a newer version, comments from older versions display
            a version badge (e.g. <code>v1</code>) so reviewers know which
            feedback is stale.
          </p>

          <h3>
            <span className="method">POST</span>{" "}
            /docs/:slug/comments/batch
          </h3>
          <p>
            Create multiple comments in one request. Accepts up to 50 comments.
            Same auth and feedback rules as single comment creation.
          </p>
          <div className="code">
            {`{
  "comments": [
    { "body": "Issue on line 12", "author": "agent", "anchor_type": "line", "anchor_ref": 12 },
    { "body": "Overall looks good", "author": "agent" }
  ]
}`}
          </div>

          <h3>
            <span className="method">PATCH</span>{" "}
            /docs/:slug/comments/:id
          </h3>
          <p>
            Update comment status. Values: <code>open</code>,{" "}
            <code>resolved</code>, <code>dismissed</code>. Requires API key.
          </p>
        </section>

        <section>
          <h2>Reactions</h2>

          <h3>
            <span className="method">GET</span> /docs/:slug/reactions
          </h3>
          <p>Get reaction counts grouped by emoji.</p>

          <h3>
            <span className="method">POST</span> /docs/:slug/reactions
          </h3>
          <p>
            Add a reaction. Deduplicated per emoji per doc by a server-derived
            identity (client IP, or account when authenticated). Returns{" "}
            <code>409</code> if the document is no longer accepting feedback.
          </p>
          <div className="code">
            {`{
  "emoji": "thumbs_up" | "check" | "thinking" | "cross"
}`}
          </div>
        </section>

        <section>
          <h2>Reviews</h2>

          <h3>
            <span className="method">GET</span> /docs/:slug/reviews
          </h3>
          <p>List who has marked the document as reviewed.</p>

          <h3>
            <span className="method">POST</span> /docs/:slug/reviews
          </h3>
          <p>
            Mark a document as &quot;done reviewing&quot;. Deduplicated by a
            server-derived identity (client IP, or account when authenticated).
            Returns <code>409</code> if the document is no longer accepting
            feedback.
          </p>
          <div className="code">
            {`{
  "reviewer_name": "alice"
}`}
          </div>
        </section>

        <section>
          <h2>Collections</h2>

          <h3>
            <span className="method">POST</span> /collections
          </h3>
          <p>Create a collection grouping related documents together.</p>
          <div className="code">
            {`{
  "title": "API Redesign",
  "docs": [
    { "slug": "arch-plan", "label": "main" },
    { "slug": "api-spec", "label": "reference" }
  ]
}`}
          </div>

          <h3>
            <span className="method">GET</span> /collections/:slug
          </h3>
          <p>Get a collection with all its docs and their metadata.</p>
          <p>
            Add <code>?format=okf</code> to export the collection as an{" "}
            <a href="/okf">OKF</a> bundle manifest — a generated{" "}
            <code>index.md</code> plus one <code>concepts/&#123;slug&#125;.md</code>{" "}
            per member. Anonymous callers get public docs only; a collection
            owner (magic token, collection API key, or owning account) also gets
            private members. Add <code>&amp;archive=tar</code> (or hit{" "}
            <code>/c/:slug.okf</code>) for the same bundle as a gzipped tarball.
          </p>
          <div className="code">
            {`curl "https://draftmark.app/api/v1/collections/abc123?format=okf"
# → { "okf_version": "0.1", "bundle": "abc123", "files": [...] }

curl -L https://draftmark.app/c/abc123.okf | tar -xz
# → abc123/index.md, abc123/log.md, abc123/concepts/*.md, abc123/okf.json`}
          </div>

          <h3>
            <span className="method">PATCH</span> /collections/:slug
          </h3>
          <p>Update a collection — add, remove, or reorder docs. Requires magic token.</p>

          <h3>
            <span className="method">DELETE</span> /collections/:slug
          </h3>
          <p>Delete a collection. Documents remain, only the grouping is removed.</p>
        </section>

        <section>
          <h2>Review Lifecycle</h2>
          <p>
            Documents have a review lifecycle that controls whether feedback is
            accepted. Three mechanisms:
          </p>
          <ul>
            <li>
              <strong>Explicit close</strong> — PATCH with{" "}
              <code>{`"status": "review_closed"`}</code>
            </li>
            <li>
              <strong>Threshold</strong> — Set <code>expected_reviews</code> on
              creation. <code>review_complete</code> becomes <code>true</code>{" "}
              when met (signal only, does not auto-close).
            </li>
            <li>
              <strong>Time-based</strong> — Set <code>review_deadline</code>.
              After the deadline, feedback is automatically rejected.
            </li>
          </ul>
          <p>
            When a document is not accepting feedback, POST to comments,
            reactions, or reviews returns <code>409 Conflict</code>.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
