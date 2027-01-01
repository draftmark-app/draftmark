// Builds the Worker, stores its scripts and styles, applies D1 migrations and
// deploys. See docs/CLOUDFLARE.md.
//
//   npm run deploy:workers                 Production
//   npm run deploy:workers -- --init       First deploy: also creates JWT_SECRET
//   npm run deploy:workers -- --preview    A separate public copy for this branch
//
// Other flags are passed on to `cf`, e.g. --secrets-file or --message.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const CONFIG = "config/cloudflare.json";
const ASSETS = ".cloudflare/output/v1/workers/default/assets";
const CONTENT_TYPES = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
const KEEP_STATIC_FILES_FOR = 180 * 24 * 60 * 60; // seconds
if (!existsSync(CONFIG)) {
  console.error(`${CONFIG} is missing. Copy ${CONFIG}.example and fill it in (docs/CLOUDFLARE.md).`);
  process.exit(1);
}
const { domain, databaseId, previewDatabaseId, staticFilesId } = JSON.parse(readFileSync(CONFIG, "utf8"));

const args = process.argv.slice(2);
const isPreview = args.includes("--preview");
const isInit = args.includes("--init");
const passedOn = args.filter((arg) => arg !== "--preview" && arg !== "--init");

const env = {
  ...process.env,
  // Links and metadata. Set even when empty, so a local .env can't leak its
  // localhost address into the build. Previews use the address of the request.
  NEXT_PUBLIC_BASE_URL: isPreview ? "" : `https://${domain}`,
  NEXT_PUBLIC_PIXELVAULT_API: "",
  ...(isPreview && { CLOUDFLARE_PREVIEW_BUILD: "true" }),
};
delete env.WORKERS_TEST;

function run(command, commandArgs) {
  const { status } = spawnSync(command, commandArgs, { stdio: "inherit", env });
  if (status !== 0) process.exit(status ?? 1);
}

// Lets the release that is live serve the files of the one about to replace it,
// and the other way round. See cloudflare/static-files.ts.
function storeStaticFiles() {
  const entries = readdirSync(path.join(ASSETS, "_next/static"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      return {
        key: `/${path.relative(ASSETS, file).split(path.sep).join("/")}`,
        value: readFileSync(file, "base64"),
        base64: true,
        metadata: { type: CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream" },
        expiration_ttl: KEEP_STATIC_FILES_FOR,
      };
    });
  const list = path.join(workDir, "static-files.json");
  writeFileSync(list, JSON.stringify(entries));
  // `cf kv keys bulk-put` only takes its data as an argument, which is too small.
  // Pinned, because it runs with access to production.
  run("npx", ["--yes", "wrangler@4.177.0", "kv", "bulk", "put", list, "--namespace-id", staticFilesId, "--remote"]);
}

const workDir = mkdtempSync(path.join(tmpdir(), "draftmark-"));
process.on("exit", () => rmSync(workDir, { recursive: true, force: true }));
if (isPreview || isInit) {
  const secretsFile = path.join(workDir, "secrets.json");
  const JWT_SECRET = randomBytes(32).toString("base64");
  writeFileSync(secretsFile, JSON.stringify({ JWT_SECRET }), { mode: 0o600 });
  passedOn.push("--secrets-file", secretsFile);
}

run("npm", ["run", "build:vinext"]);
if (staticFilesId && !isPreview) storeStaticFiles();
run("npx", [
  "cf", "d1", "migrations", "apply", isPreview ? previewDatabaseId : databaseId,
  "--dir", "prisma/d1/migrations",
]);
run("npx", [
  "cf", ...(isPreview ? ["previews", "deploy"] : ["deploy"]),
  "--prebuilt", "--mode", "production", ...passedOn,
]);
