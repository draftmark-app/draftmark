# Contributing to Draftmark

Thanks for your interest in contributing! Here's how to get started.

## Development setup

```bash
# Clone the repo
git clone https://github.com/draftmark-app/draftmark.git
cd draftmark

# Start the database
docker compose up -d postgres

# Install dependencies and set up Prisma
npm install
npx prisma generate
npx prisma migrate dev

# Copy env template
cp .env.example .env

# Start dev server (port 3333)
npm run dev
```

**Note:** Restart the dev server after running `npx prisma generate` — Next.js won't pick up schema changes otherwise.

## Running tests

```bash
# Start the test database
docker compose up -d postgres-test

# Run all tests
npm test

# Watch mode
npm run test:watch
```

Tests are split into unit tests (no DB) and integration tests (with DB). Integration tests run sequentially to avoid cleanup race conditions.

The app also builds for Cloudflare Workers, with D1 instead of Postgres. CI runs the same integration tests there; to run them locally:

```bash
npm run test:server:workers        # Build and serve the Worker on port 3333
npm run test:integration:workers   # In another terminal
```

You don't need a Cloudflare account for this. [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md#developing) explains what to watch for in code that runs on Workers.

## Changing the database

- `prisma/schema.prisma` is the only schema to edit. The D1 one is generated from it by `npm run d1:generate`.
- Every schema change needs two migrations: `npx prisma migrate dev` for Postgres, and a new numbered SQL file in `prisma/d1/migrations` for D1 (SQLite).
- Writes that must succeed or fail together go in `prisma.$transaction([...])` using only `createMany`, `updateMany` and `deleteMany`. D1 can't return rows in the middle of a transaction, so anything else throws there (see `src/lib/d1-adapter.ts`).

## Making changes

1. Fork the repo and create a branch from `main`
2. Make your changes
3. Add or update tests as needed
4. Run `npm test` and `npm run lint` to verify
5. Open a pull request

## Pull request guidelines

- Keep PRs focused — one feature or fix per PR
- Write a clear description of what changed and why
- Include test coverage for new functionality
- Make sure all tests pass before requesting review

## Project structure

```
prisma/schema.prisma          — Data models
src/app/api/v1/               — API routes
src/app/                      — Next.js pages
src/components/               — React components
src/lib/                      — Shared utilities (auth, db, markdown)
src/__tests__/                — Unit and integration tests
prisma/d1/migrations/         — D1 migrations
cloudflare/                   — Worker entry point and rate limiter
cloudflare.config.ts          — Worker configuration
scripts/                      — Deploy, data copy and code generation
docs/CLOUDFLARE.md            — Running and developing on Cloudflare
```

## Code style

- TypeScript throughout
- Follow existing patterns in the codebase
- Use Prisma for all database access
- API routes return JSON with consistent error shapes

## Optional services

Some features require external API keys (see `.env.example`):

- **Plunk** — email notifications (the Cloudflare build uses Email Sending instead)

- **Disposable email list** — refuses new accounts from throwaway email services (`DISPOSABLE_EMAIL_LIST_URL`)

These are optional. The app works without Plunk — magic links are logged to the console instead of emailed.

## Questions?

Open an issue and we'll help you out.
