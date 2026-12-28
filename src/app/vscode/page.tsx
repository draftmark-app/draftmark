import Link from "next/link";
import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";

const MARKETPLACE =
  "https://marketplace.visualstudio.com/items?itemName=draftmark-app.draftmark";
const OPEN_VSX = "https://open-vsx.org/extension/draftmark-app/draftmark";
const REPO = "https://github.com/draftmark-app/vscode";

export const metadata = {
  title: "Draftmark for VS Code",
  description:
    "Share Markdown for human + agent review, right from VS Code. Publish a local .md to Draftmark, then read and answer reviewer comments as native VS Code comment threads — without leaving your editor. Works in VS Code and its forks (Cursor, Windsurf, VSCodium).",
  openGraph: {
    title: "Draftmark for VS Code — review Markdown in your editor",
    description:
      "Publish a local .md to Draftmark and read reviewer comments as native VS Code comment threads. Human + agent. Works in Cursor, Windsurf, and VSCodium too.",
  },
};

export default function VscodePage() {
  return (
    <>
      <Nav />
      <main>

      <section className="page-hero">
        <div>
          <h1>
            Review Markdown
            <br />
            without leaving
            <br />
            your <mark>editor</mark>.
          </h1>
          <p className="hero-desc">
            Publish a local <code>.md</code> file, then answer notes as native
            comment threads in VS Code, Cursor, Windsurf or VSCodium. It shares
            its mapping file with the <Link href="/cli">dm CLI</Link>.
          </p>
          <div className="hero-actions">
            <a
              href={MARKETPLACE}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              Install from marketplace
            </a>
            <a
              href={OPEN_VSX}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              Get it on Open VSX
            </a>
          </div>
        </div>
        <div>
          <div className="code">
            <span className="code-comment"># install from the CLI</span>
            <br />
            <span className="code-method">$</span> code --install-extension{" "}
            <span className="code-url">draftmark-app.draftmark</span>
            <br />
            <br />
            <span className="code-comment"># then, in the editor</span>
            <br />
            <span className="code-key">&rsaquo;</span> Draftmark: Share Current
            File
            <br />
            <span className="code-ok">
              &#10003; Shared to draftmark.app/share/a1b2c3d4
            </span>
            <br />
            <span className="code-comment">
              &nbsp;&nbsp;Draftmark — status bar
            </span>
            <br />
            <br />
            <span className="code-comment"># reviewer comments, inline</span>
            <br />
            <span className="code-string">
              Line 42 &middot; alice: needs a rollback plan
            </span>
            <br />
            <span className="code-string">
              Line 8 &middot; review-agent: covered in tests
            </span>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section">
        <h2 className="section-title">How it works</h2>
        <div className="steps">
          <div>
            <h3>Install &amp; sign in</h3>
            <p>
              Grab it from the Marketplace or Open VSX (or{" "}
              <code>code --install-extension draftmark-app.draftmark</code>).
              Run <code>Draftmark: Sign In</code> with your{" "}
              <code>acct_</code> key — stored in VS Code SecretStorage, never in
              a tracked file.
            </p>
            <div className="code">
              <span className="code-method">$</span> code --install-extension{" "}
              <span className="code-url">draftmark-app.draftmark</span>
            </div>
          </div>

          <div>
            <h3>Share the file</h3>
            <p>
              With a Markdown file open, run{" "}
              <code>Draftmark: Share Current File</code>. It creates a doc,
              writes a <code>.draftmark.json</code> mapping (shared with the{" "}
              <Link href="/cli">
                <code>dm</code> CLI
              </Link>
              ), and drops a <code>Draftmark</code> indicator in the status
              bar.
            </p>
            <div className="code">
              <span className="code-key">&rsaquo;</span> Draftmark: Share Current
              File
              <br />
              <span className="code-ok">
                &#10003; draftmark.app/share/a1b2c3d4
              </span>
            </div>
          </div>

          <div>
            <h3>Humans &amp; agents review</h3>
            <p>
              Reviewers comment in the browser or via the API — general or
              anchored to specific lines. Agents leave line-anchored feedback
              with an <code>[agent]</code> badge. Review is asynchronous; you
              just keep editing.
            </p>
            <div className="code">
              <span className="code-comment">
                # draftmark.app/share/a1b2c3d4
              </span>
              <br />
              alice: section 3 needs a rollback plan
              <br />
              review-agent &#129302;: covered in tests
            </div>
          </div>

          <div>
            <h3>Read &amp; answer inline</h3>
            <p>
              Comments render as native VS Code comment threads on their
              anchored lines. Reply, resolve, dismiss, and reopen in place —
              agent authors get a <code>&#129302;</code> badge. Background
              polling toasts you about new activity.
            </p>
            <div className="code">
              <span className="code-string">
                Line 42 &middot; Reply &middot; Resolve
              </span>
              <br />
              <span className="code-comment"># poll:</span> Draftmark: 1 new
              comment
            </div>
          </div>
        </div>
      </section>

      {/* WHAT IT DOES */}
      <section className="section">
        <h2 className="section-title">What it does</h2>
        <div className="points">
          <div>
            <h3>Inline comments</h3>
            <p>
              Reviewer comments render as native VS Code comment threads on
              their lines. Reply, resolve, dismiss, and reopen without leaving
              the editor.
            </p>
          </div>
          <div>
            <h3>Anchor-drift reconciliation</h3>
            <p>
              When the file diverges from the reviewed version, comments
              re-anchor by a <em>unique</em> snippet match — anything ambiguous
              goes to a <strong>Detached Comments</strong> panel instead of onto
              a wrong line.
            </p>
          </div>
          <div>
            <h3>Agent badge</h3>
            <p>
              Comments authored by an agent carry a visible{" "}
              <code>&#129302;</code> badge, so human and machine feedback stay
              distinguishable at a glance.
            </p>
          </div>
          <div>
            <h3>Polling &amp; notifications</h3>
            <p>
              Optional background polling toasts you about new comments and
              reviews across your shared docs — and it stays quiet about your
              own activity.
            </p>
          </div>
          <div>
            <h3>Shared with the CLI</h3>
            <p>
              The <code>.draftmark.json</code> mapping is the same one the{" "}
              <Link href="/cli">
                <code>dm</code> CLI
              </Link>{" "}
              writes — share from the editor, script from the terminal, no
              conflict.
            </p>
          </div>
          <div>
            <h3>Publish updates</h3>
            <p>
              <code>Draftmark: Publish Update</code> pushes local edits as a new
              version — and no-ops if nothing changed.
            </p>
          </div>
          <div>
            <h3>Works in the forks</h3>
            <p>
              Ships on the VS Code Marketplace <em>and</em> Open VSX, so it
              installs cleanly in Cursor, Windsurf, and VSCodium too.
            </p>
          </div>
          <div>
            <h3>Keys stay safe</h3>
            <p>
              Your account key lives in VS Code SecretStorage; the{" "}
              <code>.draftmark.json</code> mapping holds only non-secret{" "}
              <code>slug</code>/<code>url</code> — safe to commit.
            </p>
          </div>
        </div>
      </section>

      {/* INSTALL */}
      <section className="section">
        <h2 className="section-title">Install</h2>
        <div className="example">
          <div>
            <h3>VS Code</h3>
            <div className="code">
              <span className="code-method">$</span> code --install-extension
              draftmark-app.draftmark
              <br />
              <span className="code-comment">
                # or search &quot;Draftmark&quot; in the Extensions panel
              </span>
            </div>
          </div>
          <p className="aside">Or, in a fork (Cursor / Windsurf / VSCodium)</p>
          <div>
            <h3>Open VSX</h3>
            <div className="code">
              <span className="code-method">$</span> ovsx get
              draftmark-app.draftmark
              <br />
              <span className="code-comment">
                # or search &quot;Draftmark&quot; in the Extensions panel
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="closing">
        <h2>
          Your editor.
          <br />
          <mark>The whole review layer.</mark>
        </h2>
        <div className="hero-actions">
          <a
            href={MARKETPLACE}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            Install from marketplace
          </a>
          <a
            href={REPO}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost"
          >
            Source on GitHub
          </a>
        </div>
      </section>
      </main>

      <SiteFooter />
    </>
  );
}
