import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
// Vercel does not keep local files, so the SQLite fallback would lose every write.
if (!url && process.env.VERCEL) throw new Error("Set DATABASE_URL in the Vercel project settings");

const client = createClient({ url: url || "file:./local.db", authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
export const db = drizzle(client, { schema });
