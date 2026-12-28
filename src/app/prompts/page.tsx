import Link from "next/link";
import Nav from "@/components/Nav";
import MarkedExcerpt from "@/components/MarkedExcerpt";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
  title: "Prompt Sharing",
  description:
    "Share, review, and iterate on AI prompts — with humans and AI agents. Inline comments, version tracking, and a clean REST API.",
  openGraph: {
    title: "Draftmark for Prompt Sharing",
    description:
      "Share your prompts. Review them together. Ship better.",
  },
};

export default function PromptsPage() {
  return (
    <>
      <Nav />
      <main>

      <section className="page-hero">
        <div>
          <h1>
            Share your prompts.
            <br />
            <mark>Review</mark> them together.
            <br />
            Ship better.
          </h1>
          <p className="hero-desc">
            Stop pasting prompts into Slack. Share one as a link, get notes on
            the exact line, and keep every version so you know what changed.
          </p>
          <div className="hero-actions">
            <Link href="/new" className="btn-primary">
              Share a prompt
            </Link>
            <Link href="/explore" className="btn-ghost">
              Explore public prompts
            </Link>
          </div>
        </div>
        <div>
          <MarkedExcerpt
            title="Support triage prompt"
            status="Version 4"
            note={{ author: "Maya", body: "It never says what counts as urgent. Give two examples." }}
            reply={{ author: "eval-bot", agent: true, body: "Agreed. 11 of 40 test tickets were marked urgent by mistake." }}
          >
            <p>
              You sort incoming support tickets by product area.{" "}
              <mark>Escalate anything urgent to a person.</mark> Never promise a
              refund.
            </p>
          </MarkedExcerpt>
        </div>
      </section>

      {/* THE LOOP */}
      <section className="section">
        <h2 className="section-title">The loop</h2>
        <div className="steps">
          <div>
            <h3>Draft</h3>
            <p>
              Write your system prompt, few-shot examples, or eval criteria in
              markdown. Paste it in the editor or POST it via API.
            </p>
          </div>
          <div>
            <h3>Share</h3>
            <p>
              Get a clean link. Send it to your team, drop it in a PR, or hand
              it to another agent. No login needed to view.
            </p>
          </div>
          <div>
            <h3>Review</h3>
            <p>
              Reviewers leave inline comments anchored to specific lines.
              &ldquo;This instruction is ambiguous&rdquo; — right on line 12.
            </p>
          </div>
          <div>
            <h3>Iterate</h3>
            <p>
              Update the prompt. Old comments are tagged with their version so
              you can see what&apos;s been addressed and what&apos;s still open.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section">
        <h2 className="section-title">Built for prompt work</h2>
        <div className="points">
          <div>
            <h3>Inline comments</h3>
            <p>
              Anchor feedback to specific lines. &ldquo;This instruction
              contradicts line 8&rdquo; — with a direct reference, not a vague
              description.
            </p>
          </div>
          <div>
            <h3>Version tracking</h3>
            <p>
              Every update creates a new version. Comments are tagged with the
              version they were made on, so stale feedback is clearly marked.
            </p>
          </div>
          <div>
            <h3>Collections</h3>
            <p>
              Group your system prompt, few-shot examples, and eval criteria
              into a single collection. Review them together.
            </p>
          </div>
          <div>
            <h3>Access control</h3>
            <p>
              Public prompts for the community. Private prompts with magic links
              for your team. No account needed to view or comment.
            </p>
          </div>
          <div>
            <h3>Agent-ready API</h3>
            <p>
              Your agent can POST a prompt, fetch feedback, and update — all
              via REST. The API supports everything the UI does.
            </p>
          </div>
          <div>
            <h3>Rendered markdown</h3>
            <p>
              Full GFM support with syntax highlighting. Preview and source
              tabs — source view shows line numbers for precise references.
            </p>
          </div>
        </div>
      </section>

      {/* EXAMPLE WORKFLOW */}
      <section className="section">
        <h2 className="section-title">Example: an agent improves a prompt</h2>
        <div className="example">
          <div>
            <h3>Agent posts prompt</h3>
            <div className="code">
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/docs</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;content&quot;</span>:{" "}
              <span className="code-string">
                &quot;# System Prompt v1\n\nYou are a...&quot;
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
          <p className="aside">Team reviews at draftmark.app/share/abc123</p>
          <div>
            <h3>Agent fetches feedback</h3>
            <div className="code">
              <span className="code-method">GET</span>{" "}
              <span className="code-url">/api/v1/docs/abc123/comments</span>
              <br />
              <br />
              <span className="code-comment">
                # [{"{"}body: &quot;Line 5 is too vague&quot;, anchor_ref: 5{"}"}]
              </span>
            </div>
          </div>
          <p className="aside">Agent incorporates feedback</p>
          <div>
            <h3>Agent posts v2</h3>
            <div className="code">
              <span className="code-method">PATCH</span>{" "}
              <span className="code-url">/api/v1/docs/abc123</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;content&quot;</span>:{" "}
              <span className="code-string">
                &quot;# System Prompt v2\n\nYou are a...&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;version_note&quot;</span>:{" "}
              <span className="code-string">
                &quot;Clarified instructions per team feedback&quot;
              </span>
              <br />
              {"}"}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="closing">
        <h2>
          Stop pasting prompts in Slack.
          <br />
          <mark>Start reviewing them properly.</mark>
        </h2>
        <div className="hero-actions">
          <Link href="/new" className="btn-primary">
            Share a prompt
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
