import type { Pool } from "pg";

export type PublicationAction = "publish" | "withdraw";

export async function activePublishedWord(database: Pool, serial: number) {
  const { rows: [word] } = await database.query<{ draft_sequence: string; gloss: string; example: string }>(
    `SELECT p.draft_sequence, d.gloss, d.example
     FROM hsk_word_publications p JOIN hsk_word_drafts d ON d.sequence = p.draft_sequence
     JOIN hsk_draft_reviews r ON r.draft_sequence = d.sequence AND r.decision = 'approved'
     WHERE p.word_serial = $1`, [serial],
  );
  return word;
}

export async function publishedWordSerials(database: Pool) {
  const { rows } = await database.query<{ word_serial: number }>(
    `SELECT p.word_serial FROM hsk_word_publications p
     JOIN hsk_draft_reviews r ON r.draft_sequence = p.draft_sequence AND r.decision = 'approved'`,
  );
  return new Set(rows.map(({ word_serial }) => word_serial));
}

export async function publisherAccess(database: Pool, teacher: string) {
  const { rowCount } = await database.query("SELECT 1 FROM curriculum_publisher_roles WHERE user_id = $1", [teacher]);
  return rowCount === 1;
}

export async function wordPublicationHistory(database: Pool, serial: number) {
  const { rows } = await database.query<{
    sequence: string; draft_sequence: string; action: PublicationAction; created_at: Date; publisher: string | null;
  }>(`SELECT e.sequence, e.draft_sequence, e.action, e.created_at, u.name AS publisher
      FROM hsk_word_publication_events e LEFT JOIN "user" u ON u.id = e.publisher_id
      WHERE e.word_serial = $1 ORDER BY e.sequence DESC LIMIT 30`, [serial]);
  return rows;
}

export async function changeWordPublication(database: Pool, input: {
  serial: number; version: string; teacher: string; expected: string | null; action: PublicationAction;
}) {
  const change = input.action === "publish"
    ? `INSERT INTO hsk_word_publications AS current (word_serial, draft_sequence)
       SELECT d.word_serial, d.sequence FROM hsk_word_drafts d
       JOIN hsk_draft_reviews r ON r.draft_sequence = d.sequence AND r.decision = 'approved'
       CROSS JOIN publisher
       WHERE d.word_serial = $1 AND d.sequence = $2
         AND (SELECT p.draft_sequence FROM hsk_word_publications p WHERE p.word_serial = $1)
               IS NOT DISTINCT FROM $4::bigint
       ON CONFLICT (word_serial) DO UPDATE SET draft_sequence = EXCLUDED.draft_sequence
       WHERE current.draft_sequence IS NOT DISTINCT FROM $4::bigint
         AND current.draft_sequence IS DISTINCT FROM EXCLUDED.draft_sequence
       RETURNING word_serial`
    : `UPDATE hsk_word_publications p SET draft_sequence = NULL
       FROM publisher WHERE p.word_serial = $1 AND p.draft_sequence = $2 AND p.draft_sequence = $4::bigint
       RETURNING p.word_serial`;
  const result = await database.query(
    `WITH publisher AS (
       SELECT user_id FROM curriculum_publisher_roles WHERE user_id = $3 FOR KEY SHARE
     ), changed AS (${change})
     INSERT INTO hsk_word_publication_events (word_serial, draft_sequence, publisher_id, action)
     SELECT changed.word_serial, $2, publisher.user_id, $5 FROM changed CROSS JOIN publisher`,
    [input.serial, input.version, input.teacher, input.expected, input.action],
  );
  return result.rowCount === 1;
}
