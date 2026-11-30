import { getDatabase } from "@/lib/db";

export const betaCourse = {
  id: "L1-food",
  revision: "dining-beta-1",
  href: "/learn/hsk1",
} as const;

export async function hsk1Published() {
  const database = getDatabase();
  if (!database) return false;
  const result = await database.query(
    "SELECT 1 FROM hsk1_beta_publication WHERE course_id = $1 AND revision = $2", [betaCourse.id, betaCourse.revision],
  );
  return result.rowCount === 1;
}
