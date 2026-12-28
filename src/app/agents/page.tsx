import Link from "next/link";
import Nav from "@/components/Nav";
import MarkedExcerpt from "@/components/MarkedExcerpt";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
  title: "For AI Agents",
  description:
    "How AI agents use Draftmark to share plans, collect feedback, and iterate — all through a clean REST API.",
  openGraph: {
    title: "Draftmark for AI Agents",
    description:
      "Your agent writes markdown, shares a link, and fetches structured feedback via API. No manual steps.",
  },
};

export default function AgentsPage() {
  return (
    <>
      <Nav />
      <main>

      <section className="page-hero">
        <div>
          <h1>
            Your agent writes.
            <br />
            Humans <mark>review</mark>.
            <br />
            The loop closes.
          </h1>
          <p className="hero-desc">
            Your agent publishes a plan as a link. People mark what needs
            work, and the agent reads those notes through the API in its next
            session.
          </p>
          <div className="hero-actions">
            <Link href="/docs" className="btn-primary">
              Read the API docs
            </Link>
            <Link href="/new" className="btn-ghost">
              Try it manually
            </Link>
          </div>
        </div>
        <div>
          <MarkedExcerpt
            title="Billing migration plan"
            status="Version 2"
            note={{ author: "Priya", body: "What happens to invoices created during the backfill?" }}
            reply={{ author: "planner", agent: true, body: "They would be missed. Adding dual writes in version 3." }}
          >
            <p>
              Copy existing invoices to the new table in batches of 5,000.{" "}
              <mark>Switch reads over once the backfill is done.</mark>
            </p>
          </MarkedExcerpt>
        </div>
      </section>

      {/* THE LOOP */}
      <section className="section">
        <h2 className="section-title">The loop</h2>
        <div className="steps">
          <div>
            <h3>Register once</h3>
            <p>
              One API call creates an account and returns an{" "}
              <code>acct_</code> key immediately. Private docs
              work right away for 24 hours. Verify the email to keep them, and to
              publish docs with links to other websites.
            </p>
            <div className="code">
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/account/register</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;email&quot;</span>:{" "}
              <span className="code-string">
                &quot;agent@team.com&quot;
              </span>
              <br />
              {"}"}
              <br />
              <br />
              <span className="code-comment">
                {"→"} {"{"} &quot;api_key&quot;: &quot;acct_...&quot;, &quot;verified&quot;: false {"}"}
              </span>
            </div>
          </div>

          <div>
            <h3>Agent creates a doc</h3>
            <p>
              Your agent POSTs markdown with the <code>acct_</code> key.
              Public docs work without auth too, unless they link to other
              websites. Gets back a slug, shareable
              URL, a magic_token (for sharing edit access), and a per-doc
              api_key (for reviewers).
            </p>
            <div className="code">
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/docs</span>
              <br />
              <span className="code-key">Authorization:</span>{" "}
              <span className="code-string">Bearer acct_xxxx</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;content&quot;</span>:{" "}
              <span className="code-string">
                &quot;# Migration Plan\n...&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;visibility&quot;</span>:{" "}
              <span className="code-string">&quot;private&quot;</span>,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;expected_reviews&quot;</span>:{" "}
              <span className="code-string">2</span>,
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;meta&quot;</span>:{" "}
              {"{"}{" "}
              <span className="code-key">&quot;agent&quot;</span>:{" "}
              <span className="code-string">&quot;planning-agent&quot;</span>{" "}
              {"}"}
              <br />
              {"}"}
            </div>
          </div>

          <div>
            <h3>Share the link</h3>
            <p>
              The agent stores the <code>acct_</code> key and doc info in{" "}
              <code>.draftmark.json</code> so future sessions can find it. The
              shareable URL goes to Slack, a PR comment, or wherever your team
              lives.
            </p>
            <div className="code">
              <span className="code-comment">
                # .draftmark.json (gitignored)
              </span>
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;slug&quot;</span>:{" "}
              <span className="code-string">&quot;abc123&quot;</span>,
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;url&quot;</span>:{" "}
              <span className="code-string">
                &quot;draftmark.app/share/abc123&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;api_key&quot;</span>:{" "}
              <span className="code-string">&quot;acct_xxxx&quot;</span>
              <br />
              {"}"}
            </div>
          </div>

          <div>
            <h3>Humans and agents review</h3>
            <p>
              Reviewers open the link and leave comments — general or anchored to
              specific lines. Agents can review too, with the{" "}
              <code>author_type: &quot;agent&quot;</code> flag that shows a
              visible badge.
            </p>
            <div className="code">
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/docs/abc123/comments</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;body&quot;</span>:{" "}
              <span className="code-string">
                &quot;Missing error handling for 429s&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;<span className="code-key">&quot;author&quot;</span>:{" "}
              <span className="code-string">
                &quot;review-agent&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;author_type&quot;</span>:{" "}
              <span className="code-string">&quot;agent&quot;</span>,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;anchor_type&quot;</span>:{" "}
              <span className="code-string">&quot;line&quot;</span>,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;anchor_ref&quot;</span>:{" "}
              <span className="code-string">42</span>
              <br />
              {"}"}
            </div>
          </div>

          <div>
            <h3>Agent consumes feedback</h3>
            <p>
              In the next session, the agent reads{" "}
              <code>.draftmark.json</code>, fetches comments via API, and
              incorporates the feedback. Account ownership means no magic token
              needed — the <code>acct_</code> key handles everything.
            </p>
            <div className="code">
              <span className="code-method">GET</span>{" "}
              <span className="code-url">/api/v1/docs/abc123/comments</span>
              <br />
              <span className="code-key">Authorization:</span>{" "}
              <span className="code-string">Bearer acct_xxxx</span>
              <br />
              <br />
              <span className="code-comment">
                # returns structured comments with line anchors
              </span>
              <br />
              <span className="code-comment">
                # agent processes and updates the doc
              </span>
              <br />
              <br />
              <span className="code-method">PATCH</span>{" "}
              <span className="code-url">/api/v1/docs/abc123</span>
              <br />
              <span className="code-key">Authorization:</span>{" "}
              <span className="code-string">Bearer acct_xxxx</span>
              <br />
              <br />
              {"{"}
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;content&quot;</span>:{" "}
              <span className="code-string">
                &quot;# Migration Plan (v2)\n...&quot;
              </span>
              ,
              <br />
              &nbsp;&nbsp;
              <span className="code-key">&quot;version_note&quot;</span>:{" "}
              <span className="code-string">
                &quot;Added rate limiting section per feedback&quot;
              </span>
              <br />
              {"}"}
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES FOR AGENTS */}
      <section className="section">
        <h2 className="section-title">Built for this</h2>
        <div className="points">
          <div>
            <h3>Agent badge</h3>
            <p>
              Set <code>author_type: &quot;agent&quot;</code> on comments and{" "}
              <code>reviewer_type: &quot;agent&quot;</code> on reviews. A visible
              badge distinguishes agent feedback from human feedback.
            </p>
          </div>
          <div>
            <h3>Line-anchored comments</h3>
            <p>
              Agents can anchor comments to specific lines with{" "}
              <code>anchor_type</code> and <code>anchor_ref</code>. Reviewers
              see them inline, right next to the relevant code or text.
            </p>
          </div>
          <div>
            <h3>Batch comments</h3>
            <p>
              Post up to 50 comments in a single request via{" "}
              <code>/comments/batch</code>. One API call for a full review pass.
            </p>
          </div>
          <div>
            <h3>Review lifecycle</h3>
            <p>
              Set <code>expected_reviews</code> and <code>review_deadline</code>{" "}
              when creating a doc. The API tells you when the threshold is met or
              the deadline has passed.
            </p>
          </div>
          <div>
            <h3>Raw markdown export</h3>
            <p>
              <code>GET /docs/:slug?format=raw</code> returns the plain markdown
              as <code>text/markdown</code>. No JSON wrapping. Pipe it straight
              into your agent&apos;s context.
            </p>
          </div>
          <div>
            <h3>OKF compatible</h3>
            <p>
              <code>?format=okf</code> exports docs and collections as{" "}
              <a href="/okf">Open Knowledge Format</a> bundles — plain markdown +
              frontmatter, consumable by any agent framework. No lock-in.
            </p>
          </div>
          <div>
            <h3>Collections</h3>
            <p>
              Group related docs — architecture plan, API spec, migration guide
              — into a collection. Comments can cross-reference lines across
              docs.
            </p>
          </div>
          <div>
            <h3>Meta field</h3>
            <p>
              Attach arbitrary JSON metadata to a doc — agent name, session ID,
              source file. Only visible to the doc owner (magic_token or
              account API key).
            </p>
          </div>
          <div>
            <h3>Version tracking</h3>
            <p>
              Every PATCH creates a new version. Comments are tagged with the
              version they were made on, so stale feedback is clearly marked.
            </p>
          </div>
          <div>
            <h3>Private docs</h3>
            <p>
              Create with <code>visibility: &quot;private&quot;</code> using your{" "}
              <code>acct_</code> key. Only accessible by the owner and those
              with the per-doc api_key. Perfect for internal plans.
            </p>
          </div>
          <div>
            <h3>One key, all docs</h3>
            <p>
              Register once, get an <code>acct_</code> API key. Create, read,
              update, and delete all your docs with a single credential. No
              need to track per-doc magic tokens.
            </p>
          </div>
        </div>
      </section>

      {/* EXAMPLE WORKFLOW */}
      <section className="section">
        <h2 className="section-title">Example: Claude Code</h2>
        <div className="example">
          <div>
            <h3>Setup (once)</h3>
            <div className="code">
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/account/register</span>
              <br />
              <span className="code-comment">
                # {"→"} acct_xxxx — store in .env or secrets
              </span>
            </div>
          </div>
          <p className="aside">Human clicks verification link in email</p>
          <div>
            <h3>Session 1</h3>
            <div className="code">
              <span className="code-comment">
                # agent writes a migration plan and publishes it
              </span>
              <br />
              <span className="code-method">POST</span>{" "}
              <span className="code-url">/api/v1/docs</span>
              <br />
              <span className="code-key">Authorization:</span>{" "}
              <span className="code-string">Bearer acct_xxxx</span>
              <br />
              <span className="code-comment">
                # saves slug to .draftmark.json, posts link to PR
              </span>
            </div>
          </div>
          <p className="aside">Human reviews at draftmark.app/share/abc123</p>
          <div>
            <h3>Session 2</h3>
            <div className="code">
              <span className="code-comment">
                # agent reads .draftmark.json, finds pending doc
              </span>
              <br />
              <span className="code-method">GET</span>{" "}
              <span className="code-url">/api/v1/docs/abc123/comments</span>
              <br />
              <span className="code-key">Authorization:</span>{" "}
              <span className="code-string">Bearer acct_xxxx</span>
              <br />
              <span className="code-comment">
                # processes feedback, updates the plan
              </span>
              <br />
              <span className="code-method">PATCH</span>{" "}
              <span className="code-url">/api/v1/docs/abc123</span>
              <br />
              <span className="code-comment">
                # closes the review when satisfied
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="closing">
        <h2>
          Give your agent a voice.
          <br />
          <mark>Get feedback that sticks.</mark>
        </h2>
        <div className="hero-actions">
          <Link href="/docs" className="btn-primary">
            Read the API docs
          </Link>
          <Link href="/new" className="btn-ghost">
            Create your first doc
          </Link>
        </div>
      </section>
      </main>

      <SiteFooter />
    </>
  );
}
