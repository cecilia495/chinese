import { spawnSync } from "node:child_process";
import pg from "pg";

function run(script, args, env = process.env) {
  const result = spawnSync(process.execPath, [script, ...args], { env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function databaseTarget(connectionString) {
  try {
    const url = new URL(connectionString);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.pathname.length < 2) {
      throw new Error();
    }
    const neon = url.hostname.endsWith(".neon.tech");
    const host = neon ? url.hostname.replace(/-pooler(?=\.)/, "") : url.hostname;
    return { neon, pooled: neon && host !== url.hostname, identity: [host, url.port || "5432", decodeURIComponent(url.pathname)].join("|") };
  } catch {
    throw new Error("Invalid PostgreSQL connection URL.");
  }
}

const { DATABASE_URL } = process.env;
const directUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_DIRECT_URL;
const preview = process.env.VERCEL_ENV === "preview";
const production = process.env.VERCEL_ENV === "production";
if (production) {
  const required = ["BETTER_AUTH_SECRET", "PRACTICE_API_BASE", "PRACTICE_API_KEY", "PRACTICE_CHAT_MODEL"];
  if (required.some((name) => !process.env[name])) throw new Error("Production account or AI configuration is incomplete.");
  if (process.env.AUTH_DISABLE_SIGNUP === "true") throw new Error("Production student registration is disabled.");
}
if (preview || production || DATABASE_URL || directUrl) {
  if (!DATABASE_URL || !directUrl) {
    throw new Error("Configure DATABASE_URL (pooled) and DATABASE_URL_UNPOOLED or DATABASE_DIRECT_URL (direct).");
  }
  const pooled = databaseTarget(DATABASE_URL);
  const direct = databaseTarget(directUrl);
  if (pooled.identity !== direct.identity || direct.pooled || (pooled.neon && !pooled.pooled)) {
    throw new Error("Database URLs must use the pooled and direct endpoints of the same database.");
  }
  const database = new pg.Client({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000, query_timeout: 5000 });
  try {
    await database.connect();
    await database.query("SELECT 1");
    console.log(pooled.neon ? "Neon pooled connection verified." : "PostgreSQL connection verified.");
    run("scripts/migrate.mjs", [], { ...process.env, DATABASE_URL: directUrl });
    const { rowCount } = await database.query(
      "SELECT 1 FROM app_schema_migrations WHERE filename = $1",
      ["012_practice_feedback.sql"],
    );
    if (rowCount !== 1) throw new Error("Migration 012 missing.");
    console.log("Migration 012 verified through application connection.");
  } catch {
    throw new Error("Could not verify the application database or migration 012.");
  } finally {
    await database.end();
  }
}
run("node_modules/next/dist/bin/next", ["build", "--webpack"]);
