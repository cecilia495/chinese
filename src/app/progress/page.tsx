import Link from "next/link";
import { redirect } from "next/navigation";
import { betaCourse, hsk1Published } from "@/lib/curriculum/hsk1-beta";
import { publicCatalogCopy } from "@/lib/curriculum/public-catalog-copy";
import { languages, type Localized } from "../learn/pilot/content";
import { getDatabase } from "@/lib/db";
import { getDiningLesson } from "@/lib/dining";
import { dictionaries } from "@/lib/i18n";
import { learningCopy } from "@/lib/learning-i18n";
import { getLearningProgress } from "@/lib/learning-store";
import { getViewer } from "@/lib/preferences";

export default async function ProgressPage() {
  const { user, accountsEnabled, needsSetup, supportLanguage, preferences: { locale, level } } = await getViewer();
  if (needsSetup) redirect("/settings");
  const t = dictionaries[locale];
  const learning = learningCopy[locale];
  const database = getDatabase();
  const progress = user && database ? await getLearningProgress(database, user.id) : undefined;
  const betaVisited = user && database && (await database.query("SELECT 1 FROM hsk1_beta_course_views WHERE user_id = $1 AND course_id = $2", [user.id, betaCourse.id])).rowCount === 1;
  const assigned = user && database && await hsk1Published() && (await database.query(
    "SELECT 1 FROM hsk1_beta_assignments WHERE learner_id = $1 AND course_id = $2 LIMIT 1", [user.id, betaCourse.id],
  )).rowCount === 1;
  const history = user && database ? await database.query<{ id: string; hsk_level: string; kind: string; summary: string | null; ended_at: Date }>(
    `SELECT id, hsk_level, kind, summary, ended_at FROM practice_sessions
     WHERE user_id = $1 AND ended_at IS NOT NULL
       AND EXISTS (SELECT 1 FROM practice_turns WHERE session_id = practice_sessions.id)
     ORDER BY ended_at DESC LIMIT 8`, [user.id],
  ) : null;
  const courseHistory = user && database ? await database.query<{ id: string; level: number; title: Localized }>(
    `SELECT v.lesson_id AS id, d.level, d.content->'lesson'->'title' AS title
     FROM curriculum_lesson_views v JOIN curriculum_lesson_releases r USING (lesson_id)
     JOIN curriculum_lesson_revisions d USING (lesson_id, revision)
     WHERE v.user_id = $1 ORDER BY v.first_viewed_at DESC LIMIT 12`, [user.id],
  ) : null;
  const languageIndex = languages.indexOf(supportLanguage ?? locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const minutes = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "short" });
  const seconds = new Intl.NumberFormat(locale, { style: "unit", unit: "second", unitDisplay: "short" });
  const duration = progress && [
    progress.seconds >= 60 ? minutes.format(Math.floor(progress.seconds / 60)) : "",
    seconds.format(progress.seconds % 60),
  ].filter(Boolean).join(" ");
  const stats = progress && [
    [learning.runs, progress.lessonRuns],
    [learning.tasks, progress.tasks],
    [learning.sessions, progress.sessions],
    [learning.spoken, progress.spoken],
    [learning.time, duration],
    [learning.words, progress.words],
    [learning.due, progress.due],
  ];

  return (
    <section className="subpage lesson">
      <Link className="back" href="/">{t.back}</Link>
      <h1>{locale === "zh" ? "我的学习" : "My learning"}</h1>
      <nav className="lesson-actions" aria-label={t.personal}>
        <Link className="lesson-secondary" href="/curriculum/words">{publicCatalogCopy[locale].title}</Link>
        <Link className="lesson-secondary" href="/vocabulary">{t.vocabulary}</Link>
        {accountsEnabled && <Link className="lesson-secondary" href="/account">{t.account.title}</Link>}
      </nav>
      {progress && stats ? (
        <div className="panel">
          <p className="status">{t.level} · HSK {level}</p>
          <h2>{learning.topics}</h2>
          {assigned && <p>{locale === "zh" ? "老师布置" : "Assigned"} · <Link href={betaCourse.href}>{getDiningLesson("1")?.title[locale]}</Link></p>}
          {betaVisited && <p><Link href={betaCourse.href}>HSK 1 · {getDiningLesson("1")?.title[locale]}</Link></p>}
          {!!courseHistory?.rows.length && <ul className="learning-list">{courseHistory.rows.map((course) => (
            <li key={course.id}><Link href={`/learn/course/${course.id}`}>HSK {course.level} · {course.title[languageIndex]}</Link></li>
          ))}</ul>}
          {progress.levels.length
            ? <ul>{progress.levels.map((level) => <li key={level}>HSK {level} · {getDiningLesson(level)?.title[locale]}</li>)}</ul>
            : !betaVisited && !courseHistory?.rows.length && <p>{learning.noHistory}</p>}
          <dl className="progress-list">
            {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          <h2>{learning.recent}</h2>
          <p>{progress.feedback ?? learning.noFeedback}</p>
          {history && history.rows.length > 0 && <ul className="learning-list">
            {history.rows.map((item) => <li key={item.id}>
              <strong>HSK {item.hsk_level} · {item.kind === "topic" ? t.modes.topics.title : t.modes.talk.title}</strong>
              {" · "}<time dateTime={item.ended_at.toISOString()}>{date.format(item.ended_at)}</time>
              {item.summary && <p dir="auto">{item.summary}</p>}
            </li>)}
          </ul>}
          <div className="lesson-actions">
            <Link className="lesson-secondary" href="/learn/topics">{t.modes.learn.title}</Link>
          </div>
        </div>
      ) : <div className="panel">{accountsEnabled ? <Link href="/account" className="button">{learning.signIn}</Link>
        : <p>{learning.unavailable}</p>}</div>}
    </section>
  );
}
