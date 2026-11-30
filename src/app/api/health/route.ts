import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA;
  const headers = commit && /^[a-f0-9]{40}$/.test(commit) ? { "X-Chinese-Commit": commit } : undefined;
  try {
    const database = getDatabase();
    if (!database) return Response.json({ app: "ok", database: "not_configured" }, { headers });

    await database.query("SELECT 1");
    return Response.json({ app: "ok", database: "ok" }, { headers });
  } catch {
    return Response.json({ app: "ok", database: "unavailable" }, { status: 503, headers });
  }
}
