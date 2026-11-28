import type { Pool } from "pg";

export type DraftDecision = "approved" | "returned";

export type DraftReviewState = {
    draft_sequence: string; decision: DraftDecision | null; note: string;
    submitted_at: Date; reviewed_at: Date | null; reviewer: string | null;
  };

export async function draftReviewStates(database: Pool, versions: string[]) {
  const { rows } = await database.query<DraftReviewState>(`SELECT r.draft_sequence, r.decision, r.note, r.submitted_at, r.reviewed_at, u.name AS reviewer
      FROM hsk_draft_reviews r LEFT JOIN "user" u ON u.id = r.reviewed_by
      WHERE r.draft_sequence = ANY($1::bigint[])`, [versions]);
  return new Map(rows.map((row) => [row.draft_sequence, row]));
}

export async function submitDraftForReview(database: Pool, serial: number, sequence: string, teacher: string) {
  const result = await database.query(
    `WITH editor AS (
       SELECT user_id FROM teacher_roles WHERE user_id = $3 FOR KEY SHARE
     )
     INSERT INTO hsk_draft_reviews (draft_sequence, submitted_by)
     SELECT d.sequence, editor.user_id FROM hsk_word_drafts d JOIN editor ON editor.user_id = d.teacher_id
     WHERE d.sequence = $2 AND d.word_serial = $1
       AND NOT EXISTS (SELECT 1 FROM hsk_word_drafts newer WHERE newer.word_serial = $1 AND newer.sequence > d.sequence)
     ON CONFLICT (draft_sequence) DO NOTHING`, [serial, sequence, teacher],
  );
  return result.rowCount === 1;
}

export async function decideDraftReview(database: Pool, input: {
  serial: number; sequence: string; teacher: string; decision: DraftDecision; note: string;
}) {
  const result = await database.query(
    `WITH reviewer AS (
       SELECT user_id FROM teacher_roles WHERE user_id = $3 FOR KEY SHARE
     )
     UPDATE hsk_draft_reviews r
     SET decision = $4, reviewed_by = reviewer.user_id, reviewed_at = now(), note = $5
     FROM hsk_word_drafts d, reviewer
     WHERE r.draft_sequence = d.sequence AND d.word_serial = $1 AND d.sequence = $2
       AND r.decision IS NULL
       AND d.teacher_id IS DISTINCT FROM reviewer.user_id
       AND r.submitted_by IS DISTINCT FROM reviewer.user_id`,
    [input.serial, input.sequence, input.teacher, input.decision, input.note],
  );
  return result.rowCount === 1;
}

export function isDraftSequence(value: unknown): value is string {
  return typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value)
    && (value.length < 19 || value <= "9223372036854775807");
}

const reviewPageSize = 25;

export async function pendingDraftReviews(database: Pool, teacherId: string, after: string) {
  const { rows } = await database.query<{
    draft_sequence: string; word_serial: number; submitted_at: Date; author: string | null;
  }>(`SELECT r.draft_sequence, d.word_serial, r.submitted_at, u.name AS author
      FROM hsk_draft_reviews r
      JOIN hsk_word_drafts d ON d.sequence = r.draft_sequence
      LEFT JOIN "user" u ON u.id = d.teacher_id
      WHERE r.decision IS NULL AND r.draft_sequence > $2
        AND r.submitted_by IS DISTINCT FROM $1 AND d.teacher_id IS DISTINCT FROM $1
      ORDER BY r.draft_sequence LIMIT $3`, [teacherId, after, reviewPageSize + 1]);
  return {
    entries: rows.slice(0, reviewPageSize),
    next: rows.length > reviewPageSize ? rows[reviewPageSize - 1].draft_sequence : null,
  };
}

export async function submittedDraftVersion(database: Pool, serial: number, version: string) {
  const { rows: [row] } = await database.query<DraftReviewState & {
    teacher_id: string | null; author: string | null; gloss: string; example: string;
  }>(`SELECT r.draft_sequence, r.decision, r.note, r.submitted_at, r.reviewed_at, reviewer.name AS reviewer,
             d.teacher_id, author.name AS author, d.gloss, d.example
      FROM hsk_draft_reviews r
      JOIN hsk_word_drafts d ON d.sequence = r.draft_sequence
      LEFT JOIN "user" reviewer ON reviewer.id = r.reviewed_by
      LEFT JOIN "user" author ON author.id = d.teacher_id
      WHERE d.word_serial = $1 AND r.draft_sequence = $2`, [serial, version]);
  return row;
}
