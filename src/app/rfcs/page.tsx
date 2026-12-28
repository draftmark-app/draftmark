import Link from "next/link";
import Nav from "@/components/Nav";
import MarkedExcerpt from "@/components/MarkedExcerpt";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
  title: "RFCs & Technical Proposals",
  description:
    "Structured async review for RFCs and technical proposals. Deadlines, review tracking, inline comments, and Mermaid diagrams.",
  openGraph: {
    title: "Draftmark for RFCs & Proposals",
    description:
      "Write the proposal. Get the sign-off. Move on.",
  },
};

export default function RfcsPage() {
  return (
    <>
      <Nav />
      <main>

      <section className="page-hero">
        <div>
          <h1>
            Write the proposal.
            <br />
            Get the <mark>sign-off</mark>.
            <br />
            Move on.
          </h1>
          <p className="hero-desc">
            A proposal needs a decision, not a comment thread that fades out.
            Set a deadline and the number of reviewers, collect notes on exact
            lines, and see who has signed off.
          </p>
          <div className="hero-actions">
            <Link href="/new" className="btn-primary">
              Start an RFC
            </Link>
            <Link href="/docs" className="btn-ghost">
              Read the API docs
            </Link>
          </div>
        </div>
        <div>
          <MarkedExcerpt
            title="RFC 14: move sessions to Redis"
            status="2 of 3 reviews in"
            note={{ author: "Jonas", body: "Then nobody can sign in while it is down. Can we fall back to signed cookies?" }}
          >
            <p>
              Sessions leave Postgres and live in one Redis instance with a
              30-day expiry. <mark>If Redis is down, requests are rejected.</mark>
            </p>
          </MarkedExcerpt>
        </div>
      </section>

      {/* THE LOOP */}
      <section className="section">
        <h2 className="section-title">The loop</h2>
        <div className="steps">
          <div>
            <h3>Write</h3>
            <p>
              Draft your RFC in markdown. Add Mermaid diagrams for architecture,
              code blocks for API examples, tables for comparisons.
            </p>
          </div>
          <div>
            <h3>Configure</h3>
            <p>
              Set <code>expected_reviews</code> and a{" "}
              <code>review_deadline</code>. The API tracks progress and
              auto-rejects feedback after the deadline.
            </p>
          </div>
          <div>
            <h3>Share</h3>
            <p>
              Post the link in your team channel. Reviewers see a clean rendered
              doc with inline commenting — no login needed for public RFCs.
            </p>
          </div>
          <div>
            <h3>Review</h3>
            <p>
              Reviewers leave inline comments on specific lines and mark
              themselves as &ldquo;done reviewing.&rdquo; You can see who has
              reviewed and who hasn&apos;t.
            </p>
          </div>
          <div>
            <h3>Resolve</h3>
            <p>
              When <code>review_complete: true</code>, close the review. The
              RFC is now a record of the decision, with all feedback preserved.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section">
        <h2 className="section-title">Built for proposals</h2>
        <div className="points">
          <div>
            <h3>Review lifecycle</h3>
            <p>
              Set <code>expected_reviews</code> and{" "}
              <code>review_deadline</code>. The API tells you when the
              threshold is met or the deadline has passed.
            </p>
          </div>
          <div>
            <h3>Mermaid diagrams</h3>
            <p>
              Embed architecture diagrams, sequence diagrams, and flowcharts
              directly in your markdown. Rendered client-side with Mermaid.js.
            </p>
          </div>
          <div>
            <h3>Inline comments</h3>
            <p>
              Feedback anchored to specific lines. &ldquo;This migration step
              needs a rollback plan&rdquo; — on the exact line, not buried in
              a thread.
            </p>
          </div>
          <div>
            <h3>Collections</h3>
            <p>
              Group your RFC with the API spec, migration guide, and ADR into a
              single collection. Cross-reference between docs in comments.
            </p>
          </div>
          <div>
            <h3>Version tracking</h3>
            <p>
              Every update creates a new version. See exactly what changed
              between drafts, and which comments apply to which version.
            </p>
          </div>
          <div>
            <h3>Done reviewing</h3>
            <p>
              Reviewers mark themselves done. Check who has reviewed and who
              hasn&apos;t — in the UI or via a single API call.
            </p>
          </div>
        </div>
      </section>

      {/* EXAMPLE WORKFLOW */}
      <section className="section">
        <h2 className="section-title">Example: a planning agent writes an RFC</h2>
        <div className="example">
          <div>
            <h3>Agent creates RFC</h3>
            <div className="code">
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/docs</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;content&quot;</span>:{" "}
              <span className="code-string">
                &quot;# RFC: Database Migration\n\n## Context\n...&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;expected_reviews&quot;</span>:{" "}
              <span className="code-string">3</span>,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;review_deadline&quot;</span>:{" "}
              <span className="code-string">&quot;2026-03-19T00:00:00Z&quot;</span>
              <br />
              {"}"}
            </div>
          </div>
          <p className="aside">Engineers review at draftmark.app/share/abc123</p>
          <div>
            <h3>Check review status</h3>
            <div className="code">
              <span className="code-method">GET</span>{" "}
              <span className="code-url">/api/v1/docs/abc123</span>
              <br />
              <br />
              <span className="code-comment">
                # {"→"} review_complete: true, reviews_count: 3
              </span>
            </div>
          </div>
          <p className="aside">Threshold met — decision made</p>
          <div>
            <h3>Close the review</h3>
            <div className="code">
              <span className="code-method">PATCH</span>{" "}
              <span className="code-url">/api/v1/docs/abc123</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;status&quot;</span>:{" "}
              <span className="code-string">&quot;review_closed&quot;</span>
              <br />
              {"}"}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="closing">
        <h2>
          Your proposals deserve better
          <br />
          <mark>than a Google Doc.</mark>
        </h2>
        <div className="hero-actions">
          <Link href="/new" className="btn-primary">
            Start an RFC
          </Link>
          <Link href="/docs" className="btn-ghost">
            Read the API docs
          </Link>
        </div>
      </section>
      </main>

      <SiteFooter />
    </>
  );
}
