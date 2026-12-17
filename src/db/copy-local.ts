/**
 * Copies local.db into an empty hosted database, such as Turso, in one all-or-nothing batch.
 * Row IDs are kept so links stay intact. Student IDs are replaced: the key is random and never saved.
 */
import { createHmac, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { createClient, type Client, type InStatement } from "@libsql/client";

// Parents first, so every reference already exists when a row is inserted.
const TABLES = ["assessments", "questions", "clusters", "submissions"] as const;

export async function copyDatabase(source: Client, target: Client) {
  const existing = await target.execute("SELECT count(*) AS n FROM assessments");
  if (Number(existing.rows[0].n)) throw new Error("The target database already has tests. Nothing was copied.");

  const key = randomBytes(32);
  const pseudonym = (id: string) => `student-${createHmac("sha256", key).update(id).digest("hex").slice(0, 12)}`;

  const results = await source.batch(TABLES.map((table) => `SELECT * FROM ${table} ORDER BY id`), "read");
  const statements: InStatement[] = results.flatMap(({ columns, rows }, i) => {
    const sql = `INSERT INTO ${TABLES[i]} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
    return rows.map((row) => ({
      sql,
      args: columns.map((column) => (column === "student_id" ? pseudonym(String(row[column])) : row[column])),
    }));
  });
  await target.batch(statements, "write");
  return Object.fromEntries(TABLES.map((table, i) => [table, results[i].rows.length]));
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || url.startsWith("file:")) throw new Error("Set DATABASE_URL to the hosted database.");
  if (!existsSync("local.db")) throw new Error("local.db is missing.");
  const source = createClient({ url: "file:./local.db" });
  const target = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  console.log("Copied:", await copyDatabase(source, target));
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("db/copy-local.ts"))
  main().catch((e) => { console.error(e.message); process.exit(1); });
