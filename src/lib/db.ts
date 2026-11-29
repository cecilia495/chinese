import { Pool } from "pg";

let pool: Pool | undefined;

export function getDatabase(): Pool | undefined {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return undefined;

  if (!pool) {
    pool = new Pool({
      connectionString,
      connectionTimeoutMillis: 5000,
      query_timeout: 5000,
      ...(process.env.VERCEL === "1" && { max: 2, idleTimeoutMillis: 5000, allowExitOnIdle: true }),
    });
    pool.on("error", () => console.error("An idle PostgreSQL connection failed"));
  }
  return pool;
}
