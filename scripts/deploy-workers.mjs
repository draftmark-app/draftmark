// Builds the Worker, applies D1 migrations and deploys. See docs/CLOUDFLARE.md.
//
//   npm run deploy:workers                 Production
//   npm run deploy:workers -- --init       First deploy: also creates JWT_SECRET
//   npm run deploy:workers -- --preview    A separate public copy for this branch
//
// Other flags are passed on to `cf`, e.g. --secrets-file or --message.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const CONFIG = "config/cloudflare.json";
if (!existsSync(CONFIG)) {
  console.error(`${CONFIG} is missing. Copy ${CONFIG}.example and fill it in (docs/CLOUDFLARE.md).`);
  process.exit(1);
}
const { domain, databaseId, previewDatabaseId } = JSON.parse(readFileSync(CONFIG, "utf8"));

const args = process.argv.slice(2);
const isPreview = args.includes("--preview");
const isInit = args.includes("--init");
const passedOn = args.filter((arg) => arg !== "--preview" && arg !== "--init");

const env = {
  ...process.env,
  // Links and metadata. Set even when empty, so a local .env can't leak its
  // localhost address into the build. Previews use the address of the request.
  NEXT_PUBLIC_BASE_URL: isPreview ? "" : `https://${domain}`,
  ...(isPreview && { CLOUDFLARE_PREVIEW_BUILD: "true" }),
};
delete env.WORKERS_TEST;

function run(command, commandArgs) {
  const { status } = spawnSync(command, commandArgs, { stdio: "inherit", env });
  if (status !== 0) process.exit(status ?? 1);
}

const secretsDir = mkdtempSync(path.join(tmpdir(), "draftmark-"));
process.on("exit", () => rmSync(secretsDir, { recursive: true, force: true }));
if (isPreview || isInit) {
  const secretsFile = path.join(secretsDir, "secrets.json");
  const JWT_SECRET = randomBytes(32).toString("base64");
  writeFileSync(secretsFile, JSON.stringify({ JWT_SECRET }), { mode: 0o600 });
  passedOn.push("--secrets-file", secretsFile);
}

run("npm", ["run", "build:vinext"]);
run("npx", [
  "cf", "d1", "migrations", "apply", isPreview ? previewDatabaseId : databaseId,
  "--dir", "prisma/d1/migrations",
]);
run("npx", [
  "cf", ...(isPreview ? ["previews", "deploy"] : ["deploy"]),
  "--prebuilt", "--mode", "production", ...passedOn,
]);
