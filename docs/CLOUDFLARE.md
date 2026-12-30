# Running Draftmark on Cloudflare

[draftmark.app](https://draftmark.app) runs on Cloudflare Workers. This guide covers running your own copy there. To use a server with Docker and Postgres instead, see [Deployment](../README.md#deployment) in the README.

Everything below is optional for contributors: `npm run dev` with Postgres is still the quickest way to work on the app.

## What runs where

| Part | On Cloudflare | On a server |
|---|---|---|
| App | Workers, built with [vinext](https://vinext.dev) | `next build` in Docker |
| Database | D1 (SQLite) | Postgres |
| Rate limits | A Durable Object per limit and visitor | In memory |
| Scripts and styles of past releases | KV | Not kept |
| Email | Email Sending | Plunk |

Both come from the same code. Where they need different code, `x.workers.ts` replaces `x.ts` in the Workers build. There are three such pairs, all in `src/lib`: `prisma`, `ratelimit-store` and `email-transport`.

## Before you start

- A Cloudflare account on the **Workers Paid** plan. The Worker is larger than the free plan allows, and the free plan can't email people who aren't in your account.
- A domain on Cloudflare DNS.
- Node.js 22.18 or later.

```bash
git clone https://github.com/draftmark-app/draftmark.git
cd draftmark
npm install
npx prisma generate
npx cf auth login
```

If your login can reach several accounts, set `CLOUDFLARE_ACCOUNT_ID` before running any command below.

## First deploy

### 1. Create the database

```bash
npx cf d1 create --name draftmark
npx cf d1 create --name draftmark-preview   # Only if you want previews
```

Add `--jurisdiction eu` to keep the data in the EU. It can't be changed later. Note the `uuid` that each command prints.

Also create a place for the scripts and styles of past releases:

```bash
npx cf kv namespaces create --title draftmark-static-files
```

Note its `id`. Without it, some visitors see a broken page for a minute or two during each deploy ([why](#what-happens-during-a-deploy)).

### 2. Write the configuration

```bash
cp config/cloudflare.json.example config/cloudflare.json
```

The file is ignored by git. It holds no secrets, only what is specific to your installation:

| Field | Meaning |
|---|---|
| `name` | Name of the Worker |
| `domain` | Hostname to serve the site on. Cloudflare creates its DNS record |
| `zone` | Optional. Set it to your Cloudflare zone if `domain` **already has a DNS record** you want to keep, for example while moving from a server. The Worker is then attached with a route, and removing the route sends visitors back to the server |
| `emailDomain` | Optional. Emails are sent from `login@` and `notifications@` this domain. Without it, emails are only written to the logs, so nobody can sign in by email |
| `databaseId` | The production database |
| `previewDatabaseId` | Optional. The database that all previews share |
| `staticFilesId` | Recommended. The KV namespace for the scripts and styles of every release |
| `disposableEmailListUrl` | Optional. Refuses new accounts from the email domains on this list, one per line. The Worker fetches it at most once a day while running, and lets people in if it can't. The example uses [disposable-email-domains](https://github.com/disposable/disposable-email-domains). Its `strict` lists also block Outlook, Hotmail and Proton |
| `moderationEmail` | Optional. Address that gets an email with new public docs of new accounts, so you can remove spam before it reaches Explore and search engines. Checked daily at 07:00 UTC, and sent only when there are any. Whoever signs in with this address can also delete anyone's public docs from the site |
| `indexNowKey` | Optional. A key of 8 to 128 letters, numbers and dashes, served at `/{key}.txt`. [IndexNow](https://www.indexnow.org) needs it before you can tell Bing and other search engines about changed pages. Draftmark doesn't send those updates itself. The key isn't a secret |
| `region` | Optional. The [cloud region](https://developers.cloudflare.com/workers/configuration/placement/) closest to your database |

To find `region`, see where D1 put your database, then pick a cloud region near that airport code:

```bash
npx cf d1 raw YOUR_D1_DATABASE_ID --sql "select 1" | jq '.[0].meta.served_by_colo'
```

A page makes several database queries, so running near the database matters more than running near the visitor.

### 3. Set up email

In the Cloudflare dashboard, open **Compute > Email Service > Email Sending** and onboard your `emailDomain`.

> **Check DMARC first.** If your domain has no DMARC record, Cloudflare adds one with `p=reject`. Mail you send from that domain through other services can then be refused. To avoid that, add a `TXT` record for `_dmarc` with `v=DMARC1; p=none;` before onboarding. Cloudflare leaves existing records alone.

### 4. Deploy

```bash
npm run deploy:workers -- --init
```

`--init` creates a random `JWT_SECRET`, which signs sessions. Use it only once: a new secret signs everyone out and changes how anonymous visitors are recognised.

A new hostname can take a few minutes to work. If your browser says it doesn't exist, your network may have remembered that from before the deploy: wait up to 30 minutes, or try another connection.

If you are moving an existing installation, keep its secret instead. Put `{"JWT_SECRET": "…"}` in a file outside the repository, run `npm run deploy:workers -- --secrets-file /path/to/file.json`, and delete the file.

## Updating

```bash
git pull
npm install
npx prisma generate
npm run deploy:workers
```

This builds the Worker, stores its scripts and styles in KV, applies new database migrations and deploys. Secrets stay as they are.

To undo a release, run `npx wrangler rollback --name draftmark`. The database is not rolled back. To restore data, use [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), which covers the last 30 days.

### Deploying from GitHub Actions

draftmark.app is deployed by the `deploy` job in `.github/workflows/ci.yml`. It runs for every push to `main` once the tests pass, then waits until a reviewer approves it under **Review deployments** on the run's page. Only the latest commit on `main` can be deployed, so an old approval can't replace a newer release.

To use it for your own copy, change the repository name and address in that job. Then, in this order:

1. In the repository's settings, create an environment called `production`. Add yourself as a required reviewer and allow only the `main` branch. Without this, GitHub creates the environment on the first run and deploys **without asking**.
2. In the Cloudflare dashboard, create an API token from the **Edit Cloudflare Workers** template. Add the **D1 Edit** permission, and limit the token to your account and zone.
3. Add three secrets to the environment. The first two commands ask for the value:

   ```bash
   gh secret set CLOUDFLARE_API_TOKEN --env production
   gh secret set CLOUDFLARE_ACCOUNT_ID --env production
   jq -c . config/cloudflare.json | gh secret set CLOUDFLARE_CONFIG --env production
   ```

Run the last command again whenever you change `config/cloudflare.json`.

### What happens during a deploy

A release takes a minute or two to reach all of Cloudflare's locations. Until then, a page from the new release can ask a location that still runs the old one for a script it has never had. Tabs left open across a deploy have the opposite problem.

So `deploy:workers` first copies the release's files to KV, where they stay for 180 days, and every release looks there for files it doesn't have (`cloudflare/static-files.ts`). In a test with constant traffic, this took broken page loads during a deploy from 426 in 10,000 to none. It only works between releases that both have it, so the first deploy after adding `staticFilesId` can still show the problem.

## Previews

```bash
npm run deploy:workers -- --preview
```

This deploys the current branch to its own `workers.dev` address, printed at the end, with a throwaway `JWT_SECRET` and the preview database.

**Previews are public, and anyone can write to them.** Never put production data in the preview database, and delete a preview when you are done:

```bash
npx cf previews delete YOUR_BRANCH --worker draftmark --force
```

Previews write emails to the logs instead of sending them. To test real email, set `PREVIEW_EMAIL_TO=you@example.com` when deploying. The preview can then write to that address and no other.

## Logs

Errors and the app's own messages are in the dashboard, under the Worker's **Observability** tab. Requests are deliberately not logged, because Draftmark links can carry access tokens (`?token=…`). Keep it that way if you change `observability` in `cloudflare.config.ts`.

## Moving from Postgres

`scripts/copy-postgres-to-d1.mjs` copies every row from Postgres to D1, then reads D1 back and compares each row by hash. Postgres is only read, and rows are never written to disk.

1. Follow steps 1 to 3 of [First deploy](#first-deploy), with `zone` set. **Don't deploy yet:** deploying sends your visitors to the Worker. Create the tables instead:

   ```bash
   npx cf d1 migrations apply YOUR_D1_DATABASE_ID --dir prisma/d1/migrations
   ```

2. Rehearse the copy while the old site keeps running:

   ```bash
   export CLOUDFLARE_ACCOUNT_ID=…
   export CLOUDFLARE_API_TOKEN=…   # Needs D1 edit permission
   node scripts/copy-postgres-to-d1.mjs YOUR_D1_DATABASE_ID -- \
     ssh root@YOUR_SERVER_IP docker exec -i draftmark-db psql -U draftmark -d draftmark_production
   ```

3. When you are ready, stop writes on the old site. With Kamal: `kamal app maintenance`.
4. Run the copy again with `--replace` after the database ID. When it reports `OK: every row matches`, deploy with your existing `JWT_SECRET`, as described in [step 4](#4-deploy).
5. To go back, delete the Worker route in the dashboard and run `kamal app live`. Anything written on Cloudflare in the meantime stays in D1.

`--replace` empties D1 first. It refuses to run if D1 has newer docs than Postgres, so it can't wipe a site that is already live.

For scale: about 30,000 rows (90 MB) took two minutes to copy and verify.

## Developing

```bash
npm run dev:vinext                 # Dev server on port 3333 with a local D1 database
npm run test:server:workers        # Build and serve the Worker on port 3333, for the tests
npm run test:integration:workers   # In another terminal
```

None of these need a Cloudflare account or `config/cloudflare.json`. The dev server reads `JWT_SECRET` from `.env`.

What to know when changing code that runs on Workers:

- **Atomic writes.** D1 can't return rows in the middle of a transaction, and Prisma's own D1 adapter silently ignores transactions. `src/lib/d1-adapter.ts` holds the writes back and sends them as one atomic batch, which works for `prisma.$transaction([...])` with `createMany`, `updateMany` and `deleteMany`. Anything else that needs two writes throws an error.
- **One Prisma client per request.** Workers stops requests that wait on each other's work, and a shared client makes them do that. `src/lib/prisma.workers.ts` handles it. Import `prisma` from `@/lib/prisma` and don't create clients yourself.
- **Work after the response.** Use `after()` from `next/server`. A promise nobody awaits is cancelled when the response ends.
- **Schema changes** need a migration for each database. See [CONTRIBUTING](../CONTRIBUTING.md#changing-the-database).

## Known limits

- **Large docs are slow to open.** The first visit to a 1 MB doc takes around 10 seconds. The parsed text is then stored, which makes later visits about three times faster until the doc changes. Workers stops a request after 30 seconds of CPU time by default.
- **OKF imports are limited to 10 MB**, because a Worker has 128 MB of memory.
- **A D1 database holds up to 10 GB.**
- **If the rate limiter is unavailable, requests are allowed.** That is a choice: failing a comment or a sign-in would be worse.
