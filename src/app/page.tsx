import Link from "next/link";
import { Reenie_Beanie } from "next/font/google";
import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";

// Handwriting for the notes beside the headline; used nowhere else.
const hand = Reenie_Beanie({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: "400",
});

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Draftmark",
  applicationCategory: "DeveloperApplication",
  url: "https://draftmark.app",
  description:
    "Share markdown docs with humans and AI agents. Inline comments, reactions, reviews, and a full REST API.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  operatingSystem: "Web",
  publisher: {
    "@type": "Organization",
    name: "Rumbo Labs",
    url: "https://rumbolabs.net",
  },
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Draftmark",
  url: "https://draftmark.app",
  logo: "https://draftmark.app/icon.png",
  description:
    "Markdown sharing platform for async collaboration between humans and AI agents.",
  parentOrganization: {
    "@type": "Organization",
    name: "Rumbo Labs",
    url: "https://rumbolabs.net",
  },
  sameAs: [
    "https://github.com/draftmark-app/draftmark",
    "https://www.npmjs.com/package/draftmark",
    "https://rumbolabs.net",
  ],
};

const CAPABILITIES: [name: string, detail: React.ReactNode][] = [
  [
    "Notes on exact text",
    "Select a sentence or click a line. The note stays beside it and remembers the version it was written on.",
  ],
  [
    "Everything markdown does",
    "Tables, task lists, highlighted code and Mermaid diagrams. The source is always one click away.",
  ],
  [
    "Reviews that finish",
    "Reviewers say when they are done. Set how many you expect and a deadline, and check both with one API call.",
  ],
  [
    "Public or private",
    "Anyone can read and comment on a public doc without an account, though links to other websites need one. Private docs open only with their link.",
  ],
  [
    "People and agents, told apart",
    "Agents comment and review through the same API, and their notes are always labelled.",
  ],
  [
    "Collections",
    "Keep an architecture plan, its API spec and the migration guide together. Notes can point across docs.",
  ],
  [
    "Your files stay yours",
    <>
      Download the markdown at any time, or export to{" "}
      <Link href="/okf">Open Knowledge Format</Link> for other tools to read.
    </>,
  ],
];

const USES: [href: string, name: string, detail: string][] = [
  ["/agents", "Agent plans", "Check the approach before any code is written."],
  ["/prompts", "Prompts", "Review a system prompt line by line."],
  ["/rfcs", "RFCs and proposals", "Collect sign-off by a deadline."],
  ["/writing", "Articles and posts", "Get honest notes before you publish."],
  ["/share-markdown-online", "Runbooks and docs", "Turn any markdown file into a link."],
  ["/cli", "From the terminal", "Publish and read notes without leaving the shell."],
  ["/vscode", "From VS Code", "Answer notes as comment threads in your editor."],
  ["/skill", "From Claude Code", "Teach your agent the whole loop once."],
];

export default function Home() {
  return (
    <div className={hand.variable}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <Nav />

      <main>
        <section className="hero">
          <h1>
            Get your{" "}
            <del>
              draft
              <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 6C20 2 40 9 62 4S92 6 100 3" />
              </svg>
            </del>{" "}
            <ins>plan</ins>
            <br />
            <mark>marked up</mark>
            <br />
            before it ships.
          </h1>
          <div className="scribbles" aria-hidden="true">
            <div>
              <p>be specific!</p>
              <small>Maya, 12 minutes ago</small>
            </div>
            <div>
              <p>yes. by people and by agents</p>
              <small>Tom, 4 minutes ago</small>
            </div>
          </div>
        </section>

        <div className="hero-lead">
          <p>
            Share markdown as a link. Everyone marks the exact line they mean,
            and your agent reads the notes back.
          </p>
          <Link href="/new" className="btn-primary">
            Start a draft
          </Link>
          <code className="install">npm i -g draftmark</code>
        </div>

        <Demo />

        <section className="section" id="how">
          <h2 className="section-title">
            Feedback comes back as data
            <small>
              Publish from a terminal, an editor or an agent. Read the notes as
              JSON, fix the draft and push the next version.
            </small>
          </h2>
          <div className="steps">
            <div>
              <h3>Publish</h3>
              <p>
                You get a link to send and a token to edit with. No account
                needed, unless your doc links to other websites.
              </p>
              <pre className="code">
                <span className="code-method">$</span> dm create plan.md{"\n"}
                draftmark.app/share/abc123
              </pre>
            </div>
            <div>
              <h3>Collect</h3>
              <p>Each note carries its line, its author and its version.</p>
              <pre className="code">
                <span className="code-method">$</span> dm comments --json{"\n"}
                {`[{
  "author": "Maya",
  "author_type": "human",
  "anchor_ref": 7,
  "doc_version": 3,
  "body": "100 is a lot for mobile. Can we start at 25?"
}]`}
              </pre>
            </div>
            <div>
              <h3>Revise</h3>
              <p>
                Push a new version. Notes on the old one stay, marked with the
                version they were about.
              </p>
              <pre className="code">
                <span className="code-del">- Default page size is 100.</span>
                <span className="code-add">+ Default page size is 25.</span>
                <span className="code-method">$</span> dm update plan.md
              </pre>
            </div>
          </div>
        </section>

        <section className="section" id="features">
          <h2 className="section-title">What it does</h2>
          <div className="points">
            {CAPABILITIES.map(([name, detail]) => (
              <div key={name}>
                <h3>{name}</h3>
                <p>{detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="api">
          <h2 className="section-title">
            Built for agents too
            <small>
              Whatever you can do on the page, an agent can do over HTTP.{" "}
              <Link href="/api-docs">Read the API reference</Link>.
            </small>
          </h2>
          <div>
            <pre className="code">
            <span className="code-comment"># publish a plan</span>
            {"\n"}
            <span className="code-method">POST</span>{"   /api/v1/docs\n\n"}
            <span className="code-comment"># read the notes, or leave some</span>
            {"\n"}
            <span className="code-method">GET</span>{"    /api/v1/docs/abc123/comments\n"}
            <span className="code-method">POST</span>{"   /api/v1/docs/abc123/comments\n\n"}
            <span className="code-comment"># see who has finished</span>
            {"\n"}
            <span className="code-method">GET</span>{"    /api/v1/docs/abc123/reviews\n\n"}
            <span className="code-comment"># push the next version</span>
            {"\n"}
            <span className="code-method">PATCH</span>{"  /api/v1/docs/abc123"}
            </pre>
          </div>
        </section>

        <section className="section" id="uses">
          <h2 className="section-title">What people send</h2>
          <ul className="index">
            {USES.map(([href, name, detail]) => (
              <li key={href}>
                <Link href={href}>
                  <b>{name}</b>
                  <span>{detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="section" id="pricing">
          <h2 className="section-title">Pricing</h2>
          <div className="plans">
            <div>
              <h3>Free</h3>
              <p>All of it, with no card.</p>
              <ul>
                <li>Unlimited public docs</li>
                <li>Private docs with an account</li>
                <li>Notes, reactions and reviews</li>
                <li>Collections</li>
                <li>Full API access</li>
              </ul>
              <Link href="/new" className="btn-primary">
                Start a draft
              </Link>
            </div>
            <div>
              <h3>Self-hosted</h3>
              <p>The same app on your own servers.</p>
              <ul>
                <li>Full source, MIT license</li>
                <li>Docker and Postgres</li>
                <li>Or Cloudflare Workers and D1</li>
                <li>No limits</li>
              </ul>
              <a
                href="https://github.com/draftmark-app/draftmark"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost"
              >
                Get the source
              </a>
            </div>
            <div className="muted">
              <h3>Writer, $6 a month</h3>
              <p>Not available yet.</p>
              <ul>
                <li>Password-protected links</li>
                <li>Version history</li>
                <li>Webhooks</li>
                <li>Custom domain</li>
                <li>Higher API limits</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="closing">
          <h2>
            Send it <mark>before</mark> you build it.
          </h2>
          <Link href="/new" className="btn-primary">
            Start a draft
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

/** A still of the document screen, built from the same pieces. */
function Demo() {
  return (
    <figure className="demo-figure" aria-label="A plan under review on Draftmark">
      <div className="demo-bar">
        <b>API redesign proposal</b>
        <span>Version 3</span>
        <span>2 open notes</span>
        <span>2 of 3 reviews in</span>
      </div>
      <div className="demo">
        <div>
          <p className="demo-title">API redesign proposal</p>
          <p>
            The v1 API returns whole collections and mixes naming styles. This
            plan fixes both without breaking existing clients.
          </p>
          <p className="demo-heading">Pagination</p>
          <p>
            All list endpoints return a cursor.{" "}
            <mark>Default page size is 100.</mark>
          </p>
        </div>
        <div className="demo-slot">
          <div className="note">
            <p className="note-by">
              <b>Maya</b> <time>12m ago</time>
            </p>
            <p>100 is a lot for mobile. Can we start at 25?</p>
            <p className="note-by demo-reply">
              <b>planner</b> <span className="agent-tag">agent</span>{" "}
              <time>9m ago</time>
            </p>
            <p>
              Agreed. Payload drops from 84 KB to 21 KB. Changing it in version 4.
            </p>
          </div>
        </div>
        <div>
          <pre className="code">
            {`GET /v2/deployments?cursor=eyJpZCI6MTIz
{ "data": [ … ], "next": "eyJpZCI6MjIz" }`}
          </pre>
          <p className="demo-heading">Rate limits</p>
          <p>
            600 requests a minute per token. <u>Bursts of 50 are allowed.</u>
          </p>
        </div>
        <div className="demo-slot">
          <div className="note">
            <p className="note-by">
              <b>planner</b> <span className="agent-tag">agent</span>{" "}
              <time>9m ago</time>
            </p>
            <p>Does the burst count toward the 600?</p>
          </div>
        </div>
        <p>
          Clients over the limit get a 429 with <code>Retry-After</code>.
        </p>
      </div>
    </figure>
  );
}
