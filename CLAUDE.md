---
tags:
  - Next.js
  - PostgreSQL
  - Prisma
  - markdown
  - Mermaid
projects:
  - Draftmark
  - PixelVault
  - ContentVitals
  - Rumbo Labs
frameworks:
  - Next.js
  - React
tools:
  - Docker
  - Prisma
  - Vitest
  - OpenAPI
  - Redoc
---
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Draftmark is a markdown sharing platform for async collaboration between humans and AI agents, part of Rumbo Labs (alongside PixelVault and ContentVitals). The core loop: agent/human writes markdown → shares link → reviewer reads + comments → agent consumes feedback via API.

## Current State

MVP complete. All core features implemented.

## Tech Stack

- **Framework:** Next.js (Node)
- **Database:** Cloudflare D1 in production; PostgreSQL for local dev and self-hosting (via Docker, port 5434)
- **ORM:** Prisma v7 with `@prisma/adapter-pg` (driver adapters required in v7)
- **Markdown rendering:** react-markdown + remark-gfm + rehype-highlight
- **Diagrams:** Mermaid.js (client-side, lazy loaded)
- **Auth model:** Per-doc magic tokens + doc API keys + read-only share tokens (all SHA-256 hashed except share tokens, which are stored unhashed for constant-time compare). Optional lightweight **user accounts** also exist: passwordless email magic-login (`User`/`LoginToken`) plus account API keys (`acct_` prefix); a `Doc` can be owned by a user (`Doc.userId`). Accounts are optional — docs still work token-only.
- **Testing:** Vitest (unit + integration split via `projects` config)
- **Domain:** draftmark.app
- **Hosting:** Cloudflare Workers, D1 and Email Sending (see "Cloudflare Workers build")

## Dev Workflow

```bash
docker compose up -d postgres   # Start DB (port 5434)
npx prisma generate             # Generate client
npx prisma migrate dev          # Run migrations
npm run dev                     # Start Next.js on port 3333
npm test                        # Run all tests
```

**Important:** Dev server must be restarted after `npx prisma generate` to pick up schema changes.

## Cloudflare Workers build

The app has two builds from one codebase: `npm run build:vinext` (Cloudflare Workers with vinext, D1; **what draftmark.app runs**) and `next build` (Docker/Kamal, Postgres; for self-hosting). Full guide: `docs/CLOUDFLARE.md`.

- **Deploy production:** merge to `main`, then approve the `deploy` job in `ci.yml` once the tests pass (`production` environment on GitHub). It runs `npm run deploy:workers`, which builds, applies D1 migrations, then deploys. The same command works on a maintainer's machine from an up-to-date `main`. `kamal deploy` does not change draftmark.app.
- The deploy job reads `config/cloudflare.json` from the `CLOUDFLARE_CONFIG` secret, so update that secret when the file changes. Actions logs are public: mask any new private value there.
- Each deploy first copies the release's `_next/static` files to KV, so old and new releases can serve each other's files while a deploy spreads (`cloudflare/static-files.ts`). Don't exclude `/_next/static` in `runWorkerFirst`: missing files would get a 404 that browsers keep for a year.
- **Undo a bad release:** `npx wrangler rollback --name draftmark`. Data in D1 is not rolled back.
- **This repository is public.** Anything specific to one installation goes in `config/cloudflare.json` or `config/deploy.yml` (both ignored by git), with a placeholder in the matching `.example` file.

- `x.workers.ts` next to `x.ts` replaces it in the Workers build (`vite.config.ts`). Used for the Prisma client, the rate-limit store and email (Plunk on Node, Cloudflare Email Sending on Workers).
- `cloudflare.config.ts` defines the Worker, its D1 databases and the `RateLimiter` Durable Object (`cloudflare/rate-limiter.ts`). It reads IDs and domains from `config/cloudflare.json`; without that file it only builds for this machine.
- Edit only `prisma/schema.prisma`; `npm run d1:generate` derives the D1 schema. Schema changes also need a SQL file in `prisma/d1/migrations`.
- Atomic writes: `prisma.$transaction([...])` with only `createMany`/`updateMany`/`deleteMany`. Anything else throws on D1 (`src/lib/d1-adapter.ts`).
- Work that runs after the response must use `after()`; Workers cancels unawaited promises.
- Previews log emails instead of sending them, unless `PREVIEW_EMAIL_TO` is set when deploying; then they can write to that address only.
- `scripts/copy-postgres-to-d1.mjs` copies production into D1 and verifies every row by hash.
- Tests: `npm run test:server:workers`, then `npm run test:integration:workers`.

## Project Structure

```
prisma/schema.prisma          — Data models
src/app/api/v1/docs/          — Doc CRUD API
src/app/api/v1/docs/[slug]/   — Doc read/update/delete + comments, reactions, reviews
src/app/api/v1/collections/   — Collection CRUD API
src/app/new/page.tsx               — Create doc UI
src/app/share/[slug]/page.tsx      — View doc (server component)
src/app/share/[slug]/edit/page.tsx — Edit doc (client component)
src/app/c/[slug]/page.tsx          — View collection
src/components/                — DocView, MarginNotes, NoteThread, DocEditor, Nav, etc.
src/lib/                       — prisma, auth, tokens, slug, markdown helpers
src/__tests__/                 — Unit tests (lib/) and integration tests (api/)
```

## Data Model

Main models: Doc, DocVersion, DocRender, Comment, Collection, CollectionDoc, Reaction, Review.

**DocRender** holds the parsed markdown of docs over 8,000 characters, because parsing takes most of the time to show one. `getRenderedDoc` (`src/lib/rendered-doc.ts`) fills it the first time a version is opened and must only be called after the access check. Raise `FORMAT` there when `parseMarkdown` would return something else for the same text, for example after updating react-markdown, remark-gfm or rehype-highlight. `MarkdownBody` turns parsed markdown into the page, on the server and in the editor's preview, so changes to it need nothing.

**Doc** fields: slug (nanoid 8), title, content, visibility (public|private), status (open|review_closed), magic_token, api_key, views_count, expected_reviews, review_deadline, meta (JSONB).

Slugs are nanoid, 8 chars, URL-safe. Visibility is "public" or "private" (magic link only).

## API Design

Base: `/api/v1`. Auth via `Authorization: Bearer {api_key}` for read ops on private docs. `X-Magic-Token` header or `?token=` param for write ops (PATCH/DELETE).

**Links need an account:** creating, editing or importing a doc with links to other websites, or posting them in a comment on a public doc, needs an account with a confirmed email (401 anonymous, 403 unconfirmed). `src/lib/web-links.ts` finds the links with the same parser that renders docs; `checkWebLinks` in `src/lib/auth.ts` holds the rule. Any new way to write doc or comment text must call it. Comments on private docs are exempt: only invited people can see them. Images from PixelVault follow the same rule; the security policy in `next.config.ts` blocks images from anywhere else (`src/lib/image-host.ts`). New accounts from throwaway email services are refused (`src/lib/disposable-email.ts`, off unless `DISPOSABLE_EMAIL_LIST_URL` is set).

**Images:** the editor uploads to the user's own PixelVault account, straight from the browser (`src/lib/useImageUploads.ts`). `ConnectPixelVault` creates or connects the account with a code PixelVault emails, and gets a publishable key that only works for uploads from draftmark.app; it is stored in `User.pixelvaultKey`. Never store a secret PixelVault key. Uploads are for public docs only, and only on draftmark.app, because PixelVault lists the sites that may connect accounts (`CONNECTED_APPS` in its API). Set `NEXT_PUBLIC_PIXELVAULT_API` to test with another API.

**Explore and search engines:** only public docs of accounts that confirmed their email at least 7 days ago are listed on Explore, indexable (at `/public/{seoSlug}`) and in the sitemap. The rule is in `src/lib/listing.ts`. On Cloudflare, `moderationEmail` gets a daily email with new docs of new accounts, each reported once (`src/lib/new-docs-report.ts`, run by `scheduled` in `cloudflare/worker.ts`). `/share`, `/c` and all anonymous docs stay `noindex`.

**Moderation:** the account of `MODERATION_EMAIL` (`moderationEmail` on Cloudflare) sees a Delete button on other people's public docs. `isModerator` in `src/lib/moderation.ts` takes the session's user only, so an account API key can't do it.

Key endpoints:
- `POST /docs` — Create doc (accepts content, visibility, expected_reviews, review_deadline, meta)
- `GET /docs/:slug` — Get doc with metadata (includes computed fields: review_complete, review_expired, accepting_feedback). Owner-only fields (meta, views_count) require `?token=` magic_token. Supports `?format=raw` to return raw markdown as `text/markdown`.
- `GET /share/:slug.md` — Raw markdown shortcut (rewrites to API via middleware `x-format` header). Agents can `curl https://draftmark.app/share/abc123.md` directly.
- `PATCH /docs/:slug` — Update content, status, review settings (requires magic_token)
- `DELETE /docs/:slug` — Delete (requires magic_token)
- `GET/POST /docs/:slug/comments` — List/add comments (409 if review closed/expired). Accepts `author_type: "agent"` to display agent badge.
- `POST /docs/:slug/comments/batch` — Batch create comments (max 50, same auth as single comment). Each comment accepts `author_type`.
- `POST /docs/:slug/reactions` — Add reaction (409 if review closed/expired)
- `GET/POST /docs/:slug/reviews` — List/mark reviewed (409 if review closed/expired). Accepts `reviewer_type: "agent"` to display agent badge.
- `POST /collections` — Create collection
- `GET/PATCH/DELETE /collections/:slug` — Collection CRUD

## Review Lifecycle

Three mechanisms:
1. **Explicit close**: PATCH with `status: "review_closed"`
2. **Threshold**: Set `expected_reviews` — `review_complete: true` when met (signal only, doesn't auto-close)
3. **Time-based**: Set `review_deadline` — auto-rejects feedback after deadline

Feedback gates: POST comments/reactions/reviews return 409 when doc not accepting feedback.

## CLI

`npm install -g draftmark` installs the `dm` CLI ([draftmark-app/cli](https://github.com/draftmark-app/cli)).

Commands: `create`, `update`, `status`, `comments`, `comment`, `react`, `review`, `raw`, `browse`, `list`, `close`, `open`, `delete`, `login`, `logout`, `whoami`, `config`.

Config resolves from: CLI flags → env vars (`DM_API_KEY`, `DM_MAGIC_TOKEN`) → `.draftmark.json` → global config (`~/.config/draftmark/config.json` via `dm login`).

Key features: stdin support (`dm create -`), `--agent` flag (create-only — for agent-authored feedback use `--author-type agent` on `comment` and `--type agent` on `review`; not auto-inherited), `--meta <json>`, `--format table|json|minimal`, `--since` date filter, `-q` quiet mode, `--base-url` override, structured JSON errors, exit codes (0 ok, 1 error, 2 auth, 3 not found, 4 conflict). Note: `comment` and `react` take a required second arg (`<body>`/`<emoji>`), so the slug must be passed explicitly for those two even when `.draftmark.json` exists. `dm login` saves an `--api-key`/`--magic-token` you already have (it does not send a magic email link).

## API Documentation

OpenAPI 3.1 spec at `openapi.yaml` (source of truth) and `public/openapi.yaml` (served). Interactive docs at `/api-docs` (Redoc, standalone route handler with dark/light theme support; the Redoc version is pinned because v3 broke the page).

## Cross-Session Context

`.draftmark.json` convention: agents write this file after creating a doc so future sessions can discover pending reviews. `dm create` stores `slug`, `url`, `api_key`, `magic_token`, and `author_type` per doc. Should be `.gitignore`d (it contains a magic token).

## Design

Draftmark looks like a draft that has been marked up. The rules, all in `src/app/globals.css` (one file, custom properties in `:root` and `[data-theme="dark"]`):

- Ink on paper. Yellow highlighter (`--highlight`) and red pen (`--pen`) only mean "someone marked this", plus errors and destructive actions. Don't use them as decoration.
- In a doc, people's passages are highlighted and agents' get a red wavy underline.
- Structure comes from rules and alignment, not cards, icons or shadows. Sentence case everywhere.
- Schibsted Grotesk for text, JetBrains Mono for code, Reenie Beanie only for the notes beside the home page headline.
- `layout.tsx` sets `data-theme` before the first paint, from the saved choice or the system setting.

The document screen: `DocView` lays out contents, document and margin. `useNoteAnchors` finds each comment's passage (by text, or by `data-line` for line comments), paints it with the CSS Custom Highlight API and reports its position; `MarginNotes` places the notes. Below 1100px there is no margin: notes go under the document, and tapping a passage opens its note.

Social cards are drawn in `src/lib/og-image.tsx`, with fonts inlined in `src/lib/og-fonts.ts`.
