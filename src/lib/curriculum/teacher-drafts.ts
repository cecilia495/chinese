import type { Pool } from "pg";

export async function wordDraftHistory(database: Pool, serial: number) {
  const { rows } = await database.query<{
    sequence: string; gloss: string; example: string; created_at: Date; teacher_id: string | null; editor: string | null;
  }>(`SELECT d.sequence, d.gloss, d.example, d.created_at, d.teacher_id, u.name AS editor
        FROM hsk_word_drafts d LEFT JOIN "user" u ON u.id = d.teacher_id
        WHERE d.word_serial = $1 ORDER BY d.sequence DESC LIMIT 30`, [serial]);
  return rows;
}

export async function appendWordDraft(database: Pool, input: {
  submission: string; serial: number; teacher: string; previous: string; gloss: string; example: string;
}) {
  const { rows: [result] } = await database.query<{ permitted: boolean; saved: boolean }>(
    `WITH editor AS (
       SELECT user_id FROM teacher_roles WHERE user_id = $3 FOR KEY SHARE
     ), written AS (
       INSERT INTO hsk_word_drafts (submission_id, word_serial, teacher_id, previous_sequence, gloss, example)
       SELECT $1, $2, user_id, $4, $5, $6 FROM editor
       WHERE COALESCE((SELECT max(sequence) FROM hsk_word_drafts WHERE word_serial = $2), 0) = $4
       ON CONFLICT DO NOTHING RETURNING 1
     )
     SELECT EXISTS (SELECT 1 FROM editor) AS permitted,
            EXISTS (SELECT 1 FROM written) OR EXISTS (
              SELECT 1 FROM hsk_word_drafts WHERE submission_id = $1 AND word_serial = $2
                AND teacher_id = $3 AND previous_sequence = $4 AND gloss = $5 AND example = $6
            ) AS saved`,
    [input.submission, input.serial, input.teacher, input.previous, input.gloss, input.example],
  );
  return !result.permitted ? "denied" : result.saved ? "saved" : "conflict";
}
