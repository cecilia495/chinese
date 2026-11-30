import Link from "next/link";
import { redirect } from "next/navigation";
import { publisherAccess } from "@/lib/curriculum/word-publication";
import { teacherAccess } from "@/lib/teacher";
import { importCourses, publishCourses } from "./actions";

export default async function CourseLibrary({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher");
  const [canPublish, { rows }, { result }] = await Promise.all([
    publisherAccess(access.database, access.teacherId),
    access.database.query<{ id: string; revision: string; level: number; title: string; live: boolean; learners: number }>(
      `SELECT d.lesson_id AS id, d.revision, d.level, d.content->'lesson'->'title'->>0 AS title,
       COALESCE(p.revision = d.revision, false) AS live,
       (SELECT count(*) FROM curriculum_lesson_views v JOIN teacher_students g ON g.learner_id = v.user_id
        WHERE g.teacher_id = $1 AND v.lesson_id = d.lesson_id)::int AS learners
       FROM curriculum_lesson_revisions d LEFT JOIN curriculum_lesson_releases p USING (lesson_id)
       ORDER BY d.level, d.lesson_id, d.imported_at DESC`, [access.teacherId],
    ),
    searchParams,
  ]);
  return <section className="subpage teacher">
    <Link className="back" href="/teacher/courses">返回课程审核</Link>
    <h1>HSK 1–9 课程库</h1>
    <form className="panel preferences" action={importCourses}>
      <label>批量检查并导入课程 JSON <input name="courses" type="file" accept=".json,application/json" required /></label>
      <button className="button">检查并导入草稿</button>
    </form>
    {result === "invalid" && <p role="alert">未能处理整批课程。请核对文件格式、课目版本、词汇等级、五语译文、音频路径和发布权限。</p>}
    {result === "imported" && <p role="status">已通过结构检查并导入草稿，等待教学审核。</p>}
    {result === "published" && <p role="status">所选版本已发布。</p>}
    <form className="panel preferences" action={publishCourses}>
      <ul className="learning-list">{rows.map((row) => <li key={row.id + row.revision}>
        <Link href={`/learn/course/${row.id}?revision=${row.revision}`}>HSK {row.level} · {row.title} · {row.revision.slice(0, 8)}</Link>
        <small>{row.live ? `已发布 · 所带学生中 ${row.learners} 人已访问` : "待发布"}</small>
        {canPublish && !row.live && <label><input type="checkbox" name="selection" value={`${row.id}:${row.revision}`} />选中这个版本</label>}
      </li>)}</ul>
      {!rows.length && <p>暂无通过结构检查的课程。</p>}
      {canPublish && rows.some((row) => !row.live) && <>
        <label><input type="checkbox" name="reviewed" value="yes" required />我已检查所选版本的词义、分级、五语译文与普通话录音</label>
        <button className="button">批量发布所选版本</button>
      </>}
    </form>
  </section>;
}
