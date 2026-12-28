import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { bindings, defineConfig, defineWorker, exports, triggers } from "cf/config";

// What differs between installations lives in config/cloudflare.json, which is
// not committed. See config/cloudflare.json.example and docs/CLOUDFLARE.md.
type Deployment = {
  /** Worker name. */
  name: string;
  /** Hostname the site is served on. */
  domain: string;
  /**
   * Set this to the Cloudflare zone to serve `domain` through a route, which
   * leaves its DNS record alone. Without it, the Worker gets a custom domain and
   * Cloudflare manages the DNS record.
   */
  zone?: string;
  /** Domain to send email from. Without it, emails are only logged. */
  emailDomain?: string;
  databaseId: string;
  /** Shared by all previews. Must never hold production data. */
  previewDatabaseId?: string;
  /** KV namespace with the scripts and styles of every release. */
  staticFilesId?: string;
  /** Refuses new accounts from the email domains listed here, one per line. */
  disposableEmailListUrl?: string;
  /**
   * Gets a daily email with new public docs of new accounts, to spot spam. The
   * account with this address can delete anyone's public docs.
   */
  moderationEmail?: string;
  /** Served at /{key}.txt, so search engines accept updates through IndexNow. */
  indexNowKey?: string;
  /** Cloud region closest to the database, e.g. "aws:eu-central-1". */
  region?: string;
};

const file = path.join(import.meta.dirname, "config/cloudflare.json");
const deployment: Deployment | null = existsSync(file)
  ? JSON.parse(readFileSync(file, "utf8"))
  : null;

// These databases exist only on your machine, so a build that uses them can't be
// deployed. Tests empty theirs, so it is not the one for development.
const LOCAL_DATABASE = {
  test: "00000000-0000-4000-8000-000000000000",
  development: "00000000-0000-4000-8000-000000000001",
};

// Set by `test:server:workers`.
const isTest = process.env.WORKERS_TEST === "1";

// Previews are public, so they only send email when this names the one address
// they may write to. Without it they log emails instead.
const previewEmailTo = process.env.PREVIEW_EMAIL_TO;

export default defineConfig(({ isPreview, mode }) => {
  // The deployment this build is for, or null when it runs on this machine.
  const target = isTest || mode === "development" ? null : deployment;

  function databaseId() {
    if (isTest) return LOCAL_DATABASE.test;
    if (!target) return LOCAL_DATABASE.development;
    if (!isPreview) return target.databaseId;
    if (!target.previewDatabaseId) throw new Error("Previews need previewDatabaseId in config/cloudflare.json");
    return target.previewDatabaseId;
  }

  function email() {
    if (!target?.emailDomain) return null;
    const allowedSenderAddresses = [`login@${target.emailDomain}`, `notifications@${target.emailDomain}`];
    if (!isPreview) return bindings.sendEmail({ allowedSenderAddresses });
    if (!previewEmailTo) return null;
    return bindings.sendEmail({
      allowedSenderAddresses,
      allowedDestinationAddresses: [previewEmailTo],
    });
  }

  const live = isPreview ? null : target;

  return {
    worker: defineWorker({
      name: target?.name ?? "draftmark",
      entrypoint: "./cloudflare/worker.ts",
      compatibilityDate: "2026-12-28",
      compatibilityFlags: ["nodejs_compat"],
      // Production is reached through its own domain only. Previews are deployed
      // to the same Worker, so their addresses have to stay on here too.
      workersDev: isPreview,
      previewUrls: true,
      triggers: [
        ...(live?.zone ? [triggers.fetch({ pattern: `${live.domain}/*`, zone: live.zone })] : []),
        // Every day at 07:00 UTC.
        ...(live?.moderationEmail ? [triggers.scheduled({ schedule: "0 7 * * *" })] : []),
      ],
      domains: live && !live.zone ? [live.domain] : [],
      // Pages make several D1 queries, so run near the database instead of near
      // the visitor.
      ...(target?.region && { placement: { region: target.region } }),
      // URLs carry credentials (?token=…), so keep requests out of the logs. What
      // the app logs itself, errors included, still shows up.
      observability: { redactQueryString: true, logs: { enabled: true, invocationLogs: false } },
      assets: {
        htmlHandling: "none",
        notFoundHandling: "none",
        // Files are served without running the Worker, which gets everything
        // else, including build files this release doesn't have. Don't exclude
        // /_next/static here: Cloudflare then answers for missing files itself,
        // with a 404 that browsers keep for a year. The two below need the
        // app's response headers and its 404.
        runWorkerFirst: ["/openapi.yaml", "/vinext-client-entry-manifest.json"],
      },
      env: {
        ASSETS: bindings.assets(),
        DB: bindings.d1({ id: databaseId() }),
        EMAIL: email(),
        STATIC_FILES: live?.staticFilesId ? bindings.kv({ id: live.staticFilesId }) : null,
        JWT_SECRET: bindings.secret(),
        ...(target?.emailDomain && { EMAIL_DOMAIN: bindings.text(target.emailDomain) }),
        ...(target?.disposableEmailListUrl && {
          DISPOSABLE_EMAIL_LIST_URL: bindings.text(target.disposableEmailListUrl),
        }),
        ...(live?.moderationEmail && { MODERATION_EMAIL: bindings.text(live.moderationEmail) }),
        ...(live?.indexNowKey && { INDEXNOW_KEY: bindings.text(live.indexNowKey) }),
        ...(isTest && {
          MODERATION_EMAIL: bindings.text("moderator@draftmark.test"),
          INDEXNOW_KEY: bindings.text("indexnow-test-key"),
          RATE_LIMIT_DISABLED: bindings.text("1"),
          DISPOSABLE_EMAIL_LIST_URL: bindings.text("data:,throwaway.test"),
        }),
      },
      exports: {
        RateLimiter: exports.durableObject({ storage: "sqlite" }),
      },
    }),
  };
});
