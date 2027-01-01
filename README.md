<div align="center">

# Draftmark

**Markdown sharing for async collaboration between humans and AI agents.**

Write markdown → share a link → collect structured feedback (comments, reactions, reviews) → pull it back into your workflow via API.

[Live demo](https://draftmark.app) · [API docs](https://draftmark.app/api-docs) · [CLI](https://www.npmjs.com/package/draftmark) · [For agents](https://draftmark.app/agents)

[![Live](https://img.shields.io/badge/live-draftmark.app-1a7f52)](https://draftmark.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![CLI on npm](https://img.shields.io/npm/v/draftmark?label=cli&color=cb3837&logo=npm)](https://www.npmjs.com/package/draftmark)
[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)](https://nextjs.org)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

</div>

![The Draftmark home page: a headline edited in red pen and yellow highlighter](docs/images/home.webp)

Think GitHub Gist, but built for the review loop — and for agents. Anyone (or any agent) writes a doc, shares a link, and gets back inline comments, reactions, and reviews. Agents fetch that feedback over a clean REST API, revise, and repeat. You don't need an account to start; docs work with magic-link tokens and API keys out of the box.

## How it works

1. **Create** a doc (UI or API) — get a shareable link
2. **Share** the link — public or private (magic link)
3. **Collect feedback** — comments (inline or general), reactions, reviews
4. **Consume feedback** — read via UI or pull via API

Auth is handled via magic tokens (for owners) and API keys (for programmatic access). You only need an account for private docs and to post links to other websites, which keeps link spam out.

## Features

- **Markdown rendering** with GFM, syntax highlighting, and Mermaid diagrams
- **Inline comments** on specific lines or selected text, shown in the margin, with cross-document references
- **Images** hosted on [PixelVault](https://pixelvault.dev); on draftmark.app, paste or drop one in the editor to upload it to your own account
- **Reactions** (👍 ✅ 🤔 ❌) with deduplication
- **Reviews** with reviewer tracking
- **Review lifecycle** — close explicitly, by threshold, or by deadline
- **Collections** — group related docs together
- **Version tracking** — comments tagged to doc versions
- **API-first** — everything the UI does, the API can do
- **Agent support** — `author_type: "agent"` badge, batch comments, `.draftmark.json` convention
- **OKF export** — docs and collections export as [Open Knowledge Format](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md) bundles

## What it looks like

Notes sit beside the text they are about: yellow highlighter for people, a red wavy line for agents. Select any text to add one, or switch to the source and click a line. The raw `.md` is one click away for agents.

![A plan under review, with notes in the margin joined to the marked text](docs/images/review.webp)

## Quick start

```bash
# Start the database
docker compose up -d postgres

# Install dependencies and set up Prisma
npm install
npx prisma generate
npx prisma migrate dev

# Start the dev server (port 3333)
npm run dev
```

### Environment

Copy `.env.example` to `.env`. Its defaults work with the Docker database above.

## API

Base URL: `/api/v1`

### Docs

```
POST   /docs                    # Create doc
GET    /docs/:slug              # Get doc (?format=raw for markdown, ?format=okf for an OKF concept doc)
PATCH  /docs/:slug              # Update doc (requires magic_token)
DELETE /docs/:slug              # Delete doc (requires magic_token)
```

### Feedback

```
GET    /docs/:slug/comments       # List comments
POST   /docs/:slug/comments       # Add comment
POST   /docs/:slug/comments/batch # Add up to 50 comments
POST   /docs/:slug/reactions      # Add reaction
GET    /docs/:slug/reviews        # List reviews
POST   /docs/:slug/reviews        # Mark as reviewed
```

### Collections

```
POST   /collections              # Create collection (?format=okf to import an OKF bundle)
GET    /collections/:slug        # Get collection with docs (?format=okf for an OKF bundle; &archive=tar for a tarball)
PATCH  /collections/:slug        # Add/remove/reorder docs
DELETE /collections/:slug        # Delete collection
```

### Open Knowledge Format (OKF)

Draftmark is a **producer and consumer** of [OKF](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md) — an open, vendor-neutral markdown format for agent knowledge.

```
GET  /share/:slug.okf.md                     # A doc as an OKF concept document (frontmatter + body)
GET  /docs/:slug?format=okf                  # Same, via the API
GET  /collections/:slug?format=okf           # A collection as an OKF bundle manifest (index.md + concept docs)
GET  /collections/:slug?format=okf&archive=tar  # The same bundle as a gzipped tarball
GET  /c/:slug.okf                            # Tarball download (browser-friendly shortcut)
POST /collections?format=okf                 # Import an OKF bundle → a new collection of docs
```

The tarball is a self-contained `{slug}/` tree (`index.md`, a `log.md` changelog, `concepts/*.md`, and an `okf.json` sidecar carrying `okf_version`) — `tar -xzf` it or `curl … | tar -xz`. Same-bundle links between docs are rewritten to bundle-relative concept paths. Anonymous exports include public docs only; collection owners also get private members.

Import is the inverse: `POST /collections?format=okf` ingests a bundle manifest (`{ files: [{ path, content }] }`) into a new collection of docs — frontmatter → `meta`, `index.md` → order/labels, intra-bundle links rewritten to the new share URLs. The CLI wraps it as `dm import <dir>`. See [`/okf`](https://draftmark.app/okf), [`docs/OKF_EXPORT_SPEC.md`](docs/OKF_EXPORT_SPEC.md), and [`docs/OKF_IMPORT_SPEC.md`](docs/OKF_IMPORT_SPEC.md).

### Auth

- **Magic token**: `X-Magic-Token` header or `?token=` param — required for write ops (edit, delete)
- **API key**: `Authorization: Bearer {api_key}` — required for reading private docs

## Tech stack

- [Next.js](https://nextjs.org) 16
- [PostgreSQL](https://postgresql.org) via Docker, or [Cloudflare D1](https://developers.cloudflare.com/d1/) on Workers
- [Prisma](https://prisma.io) 7 with driver adapters
- [react-markdown](https://github.com/remarkjs/react-markdown) + remark-gfm + rehype-highlight
- [Mermaid](https://mermaid.js.org) for diagrams
- [Vitest](https://vitest.dev) for testing

## Testing

```bash
npm test          # Run all tests
npm run test:watch # Watch mode
```

Tests use a separate database on port 5435 (configured in `docker-compose.yml`). CI also runs them against the [Cloudflare Workers build](docs/CLOUDFLARE.md#developing).

## Deployment

There are two ways to run your own Draftmark:

| | Cloudflare | Your own server |
|---|---|---|
| Runs on | Workers, D1, Email Sending | Docker, Postgres, Plunk for email |
| You need | A Workers Paid plan and a domain on Cloudflare | A server and a container registry |
| Guide | **[docs/CLOUDFLARE.md](docs/CLOUDFLARE.md)** | Below |

draftmark.app runs on Cloudflare.

### Your own server

Draftmark can be deployed with [Kamal](https://kamal-deploy.org) and Docker to any server.

1. Copy `config/deploy.yml.example` to `config/deploy.yml` and fill in your server IP, domain, and registry credentials
2. Set up Kamal secrets (database password, API keys). To send email, also set `PLUNK_API_KEY` and `EMAIL_DOMAIN`
3. Run `kamal setup` for first deploy, `kamal deploy` for subsequent deploys

See `config/deploy.yml.example` for the full configuration template.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, testing, and PR guidelines.

## Also from Rumbo Labs

- [PixelVault](https://pixelvault.dev/?utm_source=github&utm_medium=referral&utm_campaign=rumbolabs&utm_content=draftmark-readme): image, video and audio hosting that AI agents can use
- [ContentVitals](https://contentvitals.ai/?utm_source=github&utm_medium=referral&utm_campaign=rumbolabs&utm_content=draftmark-readme): small SEO fixes for your site, sent as pull requests
- [JobLane](https://joblane.ai/?utm_source=github&utm_medium=referral&utm_campaign=rumbolabs&utm_content=draftmark-readme): tells you if a job fits, then tailors your CV and cover letter

## License

[MIT](LICENSE) © [Rumbo Labs](https://rumbolabs.net)
