import type { Pool } from "pg";

export const reviewDecisions = ["verified", "needs_check"] as const;
export type ReviewDecision = (typeof reviewDecisions)[number];

export function isReviewDecision(value: unknown): value is ReviewDecision {
  return value === "verified" || value === "needs_check";
}

export async function latestWordReviews(database: Pool, serials: number[]) {
  const { rows } = await database.query<{ word_serial: number; decision: ReviewDecision }>(
    `SELECT DISTINCT ON (word_serial) word_serial, decision
       FROM hsk_word_reviews WHERE word_serial = ANY($1::integer[])
       ORDER BY word_serial, sequence DESC`, [serials],
  );
  return new Map(rows.map(({ word_serial, decision }) => [word_serial, decision]));
}

export async function wordReviewHistory(database: Pool, serial: number) {
  const { rows } = await database.query<{ sequence: string; decision: ReviewDecision; note: string; created_at: Date; reviewer: string | null }>(
    `SELECT r.sequence, r.decision, r.note, r.created_at, u.name AS reviewer
       FROM hsk_word_reviews r LEFT JOIN "user" u ON u.id = r.teacher_id
       WHERE r.word_serial = $1 ORDER BY r.sequence DESC LIMIT 30`, [serial],
  );
  return rows;
}

export async function appendWordReview(database: Pool, input: {
  submissionId: string; serial: number; reviewer: string; decision: ReviewDecision; note: string;
}) {
  const { rows } = await database.query<{ permitted: boolean }>(
    `WITH reviewer AS (
       SELECT user_id FROM teacher_roles WHERE user_id = $3 FOR KEY SHARE
     ), written AS (
       INSERT INTO hsk_word_reviews (submission_id, word_serial, teacher_id, decision, note)
       SELECT $1, $2, user_id, $4, $5 FROM reviewer
       ON CONFLICT (submission_id) DO NOTHING
     )
     SELECT EXISTS (SELECT 1 FROM reviewer) AS permitted`,
    [input.submissionId, input.serial, input.reviewer, input.decision, input.note],
  );
  return rows[0].permitted;
}
