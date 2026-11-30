import Link from "next/link";
import { notFound } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { getViewer } from "@/lib/preferences";
import { teacherAccess } from "@/lib/teacher";
import type { Course } from "@/lib/curriculum/course-library";
import { languages } from "../../pilot/content";
import { PilotLesson } from "../../pilot/pilot-lesson";

export default async function CoursePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ revision?: string }>;
}) {
  const [{ id }, { revision }, viewer] = await Promise.all([params, searchParams, getViewer()]);
  const db = getDatabase();
  if (!db || !/^[a-zA-Z0-9-]{1,64}$/.test(id)) notFound();
  if (revision && (!/^[a-f0-9]{64}$/.test(revision) || (await teacherAccess()).status !== 200)) notFound();
  const { rows: [row] } = revision
    ? await db.query<{ content: Course }>("SELECT content FROM curriculum_lesson_revisions WHERE lesson_id = $1 AND revision = $2", [id, revision])
    : await db.query<{ content: Course }>(
      "SELECT content FROM curriculum_lesson_releases JOIN curriculum_lesson_revisions USING (lesson_id, revision) WHERE lesson_id = $1", [id],
    );
  if (!row) notFound();
  const { level, lesson } = row.content;
  if (!revision && viewer.user) await db.query(
    "INSERT INTO curriculum_lesson_views (user_id, lesson_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [viewer.user.id, id],
  );
  const language = viewer.supportLanguage ?? viewer.preferences.locale;
  const labels = ["返回话题", "Back to topics", "Retour aux thèmes", "К темам", "العودة إلى المواضيع", "Volver a los temas"];
  return <>
    <Link className="back" href={revision ? "/teacher/courses/library" : `/learn/topics?level=${level}`}>{labels[languages.indexOf(language)]}</Link>
    <PilotLesson key={id} level={level} course={lesson} supportLanguage={language}
      published={!revision} saveToAccount={Boolean(viewer.user && !viewer.needsSetup)} />
  </>;
}
