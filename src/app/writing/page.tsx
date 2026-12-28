import Link from "next/link";
import Nav from "@/components/Nav";
import MarkedExcerpt from "@/components/MarkedExcerpt";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
  title: "Writing & Content Review",
  description:
    "Get honest feedback on drafts before publishing. Reactions, inline comments, clean share links, and access control.",
  openGraph: {
    title: "Draftmark for Writers",
    description:
      "Write the draft. Get honest feedback. Publish with confidence.",
  },
};

export default function WritingPage() {
  return (
    <>
      <Nav />
      <main>

      <section className="page-hero">
        <div>
          <h1>
            Write the draft.
            <br />
            Get <mark>honest</mark> feedback.
            <br />
            Publish with confidence.
          </h1>
          <p className="hero-desc">
            Send a draft as a link. Friends and editors mark the sentence they
            mean, and you revise without digging through email or a cluttered
            doc.
          </p>
          <div className="hero-actions">
            <Link href="/new" className="btn-primary">
              Share a draft
            </Link>
            <Link href="/explore" className="btn-ghost">
              Explore public docs
            </Link>
          </div>
        </div>
        <div>
          <MarkedExcerpt
            title="What we got wrong about onboarding"
            status="Version 2"
            note={{ author: "Sam", body: "This is the real opening. Cut the paragraph above it." }}
          >
            <p>
              Onboarding is an important part of any product.{" "}
              <mark>
                Last spring, four in ten people closed our app before the second
                screen.
              </mark>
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
              Draft your post, essay, or article in markdown. Full GFM support
              with syntax highlighting, tables, and Mermaid diagrams.
            </p>
          </div>
          <div>
            <h3>Share</h3>
            <p>
              Get a clean URL. No login needed to view or comment. Send it to
              your editor, your writing group, or post it publicly.
            </p>
          </div>
          <div>
            <h3>React &amp; Comment</h3>
            <p>
              Readers leave emoji reactions for quick signal. Editors leave
              inline comments anchored to specific lines for detailed feedback.
            </p>
          </div>
          <div>
            <h3>Revise</h3>
            <p>
              Update your draft. Old comments are tagged with their version.
              Close the review when you&apos;re ready to publish.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section">
        <h2 className="section-title">Built for writers</h2>
        <div className="points">
          <div>
            <h3>Rendered markdown</h3>
            <p>
              Publication-ready preview with full GFM support. Syntax
              highlighting, tables, and Mermaid diagrams — your draft looks
              like the final product.
            </p>
          </div>
          <div>
            <h3>Reactions</h3>
            <p>
              Quick emoji reactions on any doc. A lightweight signal — does
              this resonate? — alongside detailed comments.
            </p>
          </div>
          <div>
            <h3>Inline comments</h3>
            <p>
              Feedback anchored to specific lines. &ldquo;This paragraph
              buries the lede&rdquo; — on the exact paragraph, not lost in a
              thread.
            </p>
          </div>
          <div>
            <h3>Clean share links</h3>
            <p>
              Every doc gets a clean URL at draftmark.app/share/:slug. No
              cruft, no required login. Share it anywhere.
            </p>
          </div>
          <div>
            <h3>Access control</h3>
            <p>
              Public drafts for open feedback. Private drafts with magic links
              for trusted reviewers. You control who sees what.
            </p>
          </div>
          <div>
            <h3>Collections</h3>
            <p>
              Group a blog series, a book chapter and its outline, or related
              articles into a collection. Review them together.
            </p>
          </div>
        </div>
      </section>

      {/* EXAMPLE WORKFLOW */}
      <section className="section">
        <h2 className="section-title">Example: a blog post</h2>
        <div className="example">
          <div>
            <h3>Writer creates draft</h3>
            <div className="code">
              <span className="code-comment">
                # paste markdown in the editor or POST via API
              </span>
              <br />
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/docs</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;content&quot;</span>:{" "}
              <span className="code-string">
                &quot;# Why We Rewrote Our API\n\n...&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;visibility&quot;</span>:{" "}
              <span className="code-string">&quot;private&quot;</span>
              <br />
              {"}"}
            </div>
          </div>
          <p className="aside">Editor reviews at draftmark.app/share/abc123</p>
          <div>
            <h3>Editor leaves feedback</h3>
            <div className="code">
              <span className="code-comment">
                # inline comment on line 15
              </span>
              <br />
              <span className="code-comment">
                # &ldquo;This paragraph buries the lede — lead with the result&rdquo;
              </span>
              <br />
              <br />
              <span className="code-comment">
                # reaction: &#128077; on the doc
              </span>
              <br />
              <span className="code-comment">
                # quick signal that the overall direction is good
              </span>
            </div>
          </div>
          <p className="aside">Writer revises and closes review</p>
          <div>
            <h3>Publish with confidence</h3>
            <div className="code">
              <span className="code-method">PATCH</span>{" "}
              <span className="code-url">/api/v1/docs/abc123</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;content&quot;</span>:{" "}
              <span className="code-string">
                &quot;# Why We Rewrote Our API\n\n...&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;status&quot;</span>:{" "}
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
          Your best writing comes
          <br />
          <mark>from good feedback.</mark>
        </h2>
        <div className="hero-actions">
          <Link href="/new" className="btn-primary">
            Share a draft
          </Link>
          <Link href="/explore" className="btn-ghost">
            Explore public docs
          </Link>
        </div>
      </section>
      </main>

      <SiteFooter />
    </>
  );
}
