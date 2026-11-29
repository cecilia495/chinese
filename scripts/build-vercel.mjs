import { spawnSync } from "node:child_process";

function run(script, args, env = process.env) {
  const result = spawnSync(process.execPath, [script, ...args], { env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const { DATABASE_URL, DATABASE_DIRECT_URL } = process.env;
if (DATABASE_URL || DATABASE_DIRECT_URL) {
  if (!DATABASE_URL || !DATABASE_DIRECT_URL) {
    throw new Error("Configure both DATABASE_URL (pooled) and DATABASE_DIRECT_URL (direct).");
  }
  run("scripts/migrate.mjs", [], { ...process.env, DATABASE_URL: DATABASE_DIRECT_URL });
}
run("node_modules/next/dist/bin/next", ["build", "--webpack"]);
