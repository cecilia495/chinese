import { isLevel } from "@/lib/learner";
import { hsk1Published } from "@/lib/curriculum/hsk1-beta";
import { hsk1Phrase } from "@/lib/hsk1-dialogue";
import { getDiningLesson } from "@/lib/dining";
import { isKind, isMode, isSessionId, maxLearnerText, maxPracticeTurns, type TopicFeedback } from "@/lib/practice";
import { assessRestaurantPractice, practiceReply, practiceServices, practiceSummary } from "@/lib/practice-provider";
import { authorizePractice, practiceFailure as fail, readPracticeJson } from "@/lib/practice-request";
import { discardUnsubmittedRecordings } from "@/lib/research";
import { consumeQuota, loadPractice, savePracticeChange, storeMode, storeTurn } from "@/lib/practice-store";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const access = await authorizePractice(request);
    if (access.error) return access.error;
    const { database, user, preferences } = access;
    const feedbackLanguage = access.supportLanguage ?? preferences.locale;
    const input = await readPracticeJson(request);
    if (!input) return fail(400);

    if (input.action === "start") {
      if (!practiceServices().model) return fail(503);
      if (!isKind(input.kind)) return fail(400);
      if (input.level !== undefined && !isLevel(input.level)) return fail(400);
      const level = input.kind === "topic" ? "1" : input.level ?? preferences.level;
      const lesson = getDiningLesson("1");
      if (input.kind === "topic" && (!lesson || !await hsk1Published())) return fail(404);
      let retry: { id: string; prompt: string } | undefined;
      if (input.retryOf !== undefined) {
        if (input.kind !== "topic" || !isSessionId(input.retryOf)) return fail(400);
        const original = await loadPractice(database, user.id, input.retryOf);
        if (!original || original.kind !== "topic" || !original.ended || original.level !== "1"
            || !original.topicFeedback?.retryPrompt) return fail(404);
        retry = { id: original.id, prompt: hsk1Phrase(original.topicFeedback.retryPrompt) ? original.topicFeedback.retryPrompt : "你想吃什么？" };
      }
      const opening = retry?.prompt ?? (input.kind === "topic" && lesson ? lesson.scenario[0].prompt
        : "你好！你今天好吗？");
      const { rows } = await database.query<{ id: string }>(
        `INSERT INTO practice_sessions (user_id, kind, topic_id, hsk_level, interface_language, feedback_mode, opening, voice_id, speech_rate, retry_of)
         SELECT user_id, $2, $3, $4, $5, default_feedback_mode, $6, voice_id, speech_rate, $7
         FROM learner_profiles WHERE user_id = $1 RETURNING id`,
        [user.id, input.kind, input.kind === "topic" ? "dining" : null, level, preferences.locale, opening, retry?.id ?? null],
      );
      return Response.json({ session: await loadPractice(database, user.id, rows[0].id) });
    }

    if (!isSessionId(input.id)) return fail(400);
    const session = await loadPractice(database, user.id, input.id);
    if (!session) return fail(404);
    if (input.action === "load") return Response.json({ session });
    if (session.kind === "topic" && (session.level !== "1" || !await hsk1Published())) return fail(404);
    if (session.ended || input.revision !== session.revision) return fail(409);

    let saved: boolean;
    if (input.action === "mode") {
      const { mode } = input;
      if (!isMode(mode)) return fail(400);
      if (mode === session.mode) return Response.json({ session });
      saved = await savePracticeChange(database, user.id, session, (client) => storeMode(client, session, mode));
    } else if (input.action === "reply") {
      if (!practiceServices().model) return fail(503);
      const { learner } = input;
      if (typeof learner !== "string" || learner.length > maxLearnerText || !learner.trim()) return fail(400);
      if (session.turns.length >= maxPracticeTurns) return fail(409);
      if (!await consumeQuota(database, user.id, "model")) return fail(429);

      let reply;
      try {
        reply = await practiceReply(session, learner.trim(), feedbackLanguage, getDiningLesson(session.level)?.goal.zh);
      } catch {
        return fail(502);
      }
      const turn = { ...reply, learner: learner.trim(), position: session.turns.length + 1, mode: session.mode };
      const previous = session.turns.at(-1);
      const revisionOf = input.revisionReply === true && previous?.feedback ? previous.position : null;
      saved = await savePracticeChange(database, user.id, session, (client) =>
        storeTurn(client, session.id, turn, preferences.locale,
          isSessionId(input.transcriptionId) ? input.transcriptionId : null, revisionOf));
    } else if (input.action === "finish") {
      let summary: string | null = null;
      let topicFeedback: TopicFeedback | null = null;
      if (session.turns.length && input.withSummary === true) {
        if (!practiceServices().model) return fail(503);
        if (!await consumeQuota(database, user.id, "model")) return fail(429);
        try {
          const lesson = session.kind === "topic" ? getDiningLesson(session.level) : undefined;
          if (lesson) {
            topicFeedback = await assessRestaurantPractice(session, feedbackLanguage, lesson.goal.zh);
            summary = topicFeedback.strength || topicFeedback.improvements[0] || null;
          } else {
            summary = await practiceSummary(session, feedbackLanguage);
          }
        } catch {
          return fail(502);
        }
      }
      saved = await savePracticeChange(database, user.id, session, async (client) => {
        await client.query("UPDATE practice_sessions SET ended_at = now(), summary = $2, topic_feedback = $3 WHERE id = $1", [session.id, summary, topicFeedback]);
        await client.query("DELETE FROM practice_transcriptions WHERE session_id = $1", [session.id]);
      });
    } else {
      return fail(400);
    }

    if (!saved) return fail(409);
    if (input.action === "finish") {
      await discardUnsubmittedRecordings(database, user.id, session.id).catch(() => {
        // The consent page can retry deletion if storage was unavailable.
      });
    }
    return Response.json({ session: await loadPractice(database, user.id, session.id) });
  } catch {
    return fail(503);
  }
}
