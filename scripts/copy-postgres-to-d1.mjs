// Copies every row from Postgres to D1, then reads D1 back and compares hashes.
//
//   CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… \
//   node scripts/copy-postgres-to-d1.mjs <d1-database-id> [--replace] -- <psql command…>
//
// The psql command must accept SQL on stdin, for example:
//   ssh root@SERVER docker exec -i draftmark-db psql -U draftmark -d draftmark_production
//
// Postgres is only read, in one snapshot. Rows are streamed and never written to
// disk. The D1 migrations must already be applied. --replace empties D1 first.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";

// Parents before children, so foreign keys hold at every step.
const TABLES = [
  "users",
  "login_tokens",
  "account_api_keys",
  "docs",
  "doc_versions",
  "doc_renders",
  "comments",
  "comment_subscriptions",
  "reactions",
  "reviews",
  "collections",
  "collection_docs",
];
const MAX_BATCH_BYTES = 4_000_000;
const MAX_BATCH_ROWS = 400;

const separator = process.argv.indexOf("--");
const [databaseId, ...flags] = process.argv.slice(2, separator);
const psqlCommand = process.argv.slice(separator + 1);
const { CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token } = process.env;
if (separator < 0 || !databaseId || psqlCommand.length === 0 || !accountId || !token) {
  console.error("Usage: see the top of scripts/copy-postgres-to-d1.mjs");
  process.exit(2);
}

async function d1(batch) {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/raw`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ batch }),
    }
  );
  const body = await res.json();
  if (!body.success) throw new Error(`D1: ${JSON.stringify(body.errors)}`);
  return body.result.map((r) => ({ rows: r.results.rows, changes: r.meta.changes }));
}

/** Run SQL through psql and yield its output lines. */
async function* psql(sql) {
  const child = spawn(psqlCommand[0], [...psqlCommand.slice(1), "-qAt", "-v", "ON_ERROR_STOP=1"], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  const exited = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });
  child.stdin.end(sql);
  // Not readline: it also splits on U+2028, which can appear inside a doc.
  let rest = "";
  for await (const chunk of child.stdout.setEncoding("utf8")) {
    const parts = (rest + chunk).split("\n");
    rest = parts.pop();
    yield* parts;
  }
  const code = await exited;
  if (code !== 0) throw new Error(`psql exited with ${code}`);
}

async function lines(sql) {
  const out = [];
  for await (const line of psql(sql)) out.push(line);
  return out;
}

const hash = (row) => createHash("sha256").update(JSON.stringify(row)).digest("base64");

// --- Both databases must have the same columns.
const columns = new Map(TABLES.map((t) => [t, []]));
for (const line of await lines(
  `SELECT table_name || ' ' || column_name || ' ' || data_type FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'
   ORDER BY table_name, column_name;`
)) {
  const [table, name, ...type] = line.split(" ");
  if (!columns.has(table)) throw new Error(`Table ${table} is not in TABLES`);
  columns.get(table).push({ name, type: type.join(" ") });
}
const infos = await d1(
  TABLES.map((t) => ({ sql: `SELECT name FROM pragma_table_info('${t}') ORDER BY name` }))
);
TABLES.forEach((table, i) => {
  const source = columns.get(table).map((c) => c.name).sort().join();
  const target = infos[i].rows.map(([name]) => name).sort().join();
  if (source !== target) throw new Error(`${table}: columns differ\n  pg: ${source}\n  d1: ${target}`);
});

// --- Never overwrite a database that has moved on since the last copy.
const counts = await d1(TABLES.map((t) => ({ sql: `SELECT count(*) FROM ${t}` })));
if (counts.some((c) => c.rows[0][0] > 0)) {
  if (!flags.includes("--replace")) throw new Error("D1 is not empty. Pass --replace to empty it first.");
  const [{ rows }] = await d1([{ sql: "SELECT max(created_at) FROM docs" }]);
  const [newest] = await lines("SELECT max(created_at) FROM docs;");
  if (rows[0][0] && new Date(rows[0][0]) > new Date(`${newest.replace(" ", "T")}Z`)) {
    throw new Error("D1 has newer docs than Postgres: it is in use. Refusing to replace it.");
  }
  for (const table of [...TABLES].reverse()) {
    // In steps: D1 can't delete hundreds of MB in one statement.
    const sql = `DELETE FROM ${table} WHERE id IN (SELECT id FROM ${table} LIMIT 1000)`;
    while ((await d1([{ sql }]))[0].changes > 0);
  }
}

// --- Copy. Values are formatted in SQL exactly as Prisma's D1 adapter writes them.
function selectAsJson(table) {
  const values = columns.get(table).map(({ name, type }) => {
    if (type.startsWith("timestamp")) return `to_char("${name}", 'YYYY-MM-DD"T"HH24:MI:SS.MS"+00:00"')`;
    if (type === "jsonb") return `"${name}"::text`;
    if (type === "text" || type === "integer") return `"${name}"`;
    throw new Error(`${table}.${name}: no conversion for ${type}`);
  });
  // Oldest first, so a comment is copied before its replies.
  return `\\echo ${table}\nSELECT json_build_array(${values.join(", ")}) FROM ${table} ORDER BY created_at, id;`;
}

const started = Date.now();
const expected = new Map(TABLES.map((t) => [t, new Map()]));
let table;
let batch = [];
let bytes = 0;

async function flush() {
  if (batch.length > 0) await d1(batch);
  batch = [];
  bytes = 0;
}

for await (const line of psql(
  `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\n${TABLES.map(selectAsJson).join("\n")}\nCOMMIT;`
)) {
  if (columns.has(line)) {
    table = line;
    continue;
  }
  const names = columns.get(table).map((c) => c.name);
  const params = JSON.parse(line);
  if (batch.length >= MAX_BATCH_ROWS || (bytes > 0 && bytes + line.length > MAX_BATCH_BYTES)) await flush();
  batch.push({
    sql: `INSERT INTO ${table} (${names.map((n) => `"${n}"`).join()}) VALUES (${names.map(() => "?").join()})`,
    params,
  });
  bytes += line.length;
  expected.get(table).set(params[names.indexOf("id")], hash(params));
}
await flush();
const copied = Date.now();

// --- Verify by reading back every value.
let failed = false;
const report = [];
for (const name of TABLES) {
  const names = columns.get(name).map((c) => c.name);
  const idIndex = names.indexOf("id");
  const wanted = expected.get(name);
  let seen = 0;
  let different = 0;
  for (let last = ""; ; ) {
    const [{ rows }] = await d1([
      {
        sql: `SELECT ${names.map((n) => `"${n}"`).join()} FROM ${name} WHERE id > ? ORDER BY id LIMIT 500`,
        params: [last],
      },
    ]);
    if (rows.length === 0) break;
    for (const row of rows) if (wanted.get(row[idIndex]) !== hash(row)) different += 1;
    seen += rows.length;
    last = rows.at(-1)[idIndex];
  }
  if (seen !== wanted.size || different > 0) failed = true;
  report.push({ table: name, postgres: wanted.size, d1: seen, different });
}
console.table(report);
const [{ rows: orphans }] = await d1([{ sql: "PRAGMA foreign_key_check" }]);
if (orphans.length > 0) failed = true;
console.log(
  `foreign key problems: ${orphans.length}; copied in ${((copied - started) / 1000).toFixed(0)}s, ` +
    `verified in ${((Date.now() - copied) / 1000).toFixed(0)}s`
);
console.log(failed ? "FAILED: D1 does not match Postgres" : "OK: every row matches");
process.exit(failed ? 1 : 0);
