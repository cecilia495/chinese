import Link from "next/link";
import { redirect } from "next/navigation";
import { betaCourse, hsk1Published } from "@/lib/curriculum/hsk1-beta";
import { publisherAccess } from "@/lib/curriculum/word-publication";
import { teacherAccess } from "@/lib/teacher";
import { assignHsk1Course, publishHsk1Course } from "./actions";

export default async function TeacherCourses({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher");
  const [published, canPublish, query, activity] = await Promise.all([
    hsk1Published(), publisherAccess(access.database, access.teacherId), searchParams,
    access.database.query<{ student_id: string; visited: boolean; assigned: boolean }>(
      `SELECT p.student_id, v.first_viewed_at IS NOT NULL AS visited, a.assigned_at IS NOT NULL AS assigned
       FROM teacher_students g JOIN learner_profiles p ON p.user_id = g.learner_id
       LEFT JOIN hsk1_beta_course_views v ON v.user_id = g.learner_id AND v.course_id = $2
       LEFT JOIN hsk1_beta_assignments a ON a.teacher_id = g.teacher_id AND a.learner_id = g.learner_id AND a.course_id = $2
       WHERE g.teacher_id = $1 ORDER BY p.student_id LIMIT 200`, [access.teacherId, betaCourse.id]),
  ]);
  return (
    <section className="subpage teacher">
      <Link className="back" href="/teacher">返回教师端</Link>
      <h1>HSK 1 课程审核</h1>
      <Link href="/teacher/courses/materials">查看 40 单元审校素材</Link>
      <Link href="/teacher/courses/library">HSK 1–9 批量课程管理</Link>
      <div className="panel">
        <h2>点主食和茶</h2>
        <p>{published ? "已发布" : "准备中 · 待审校"}</p>
        <Link className="lesson-secondary" href={`${betaCourse.href}?review=1`}>打开审校</Link>
        {query.error && <p role="alert">无法发布，请确认审校结果和发布权限。</p>}
        {canPublish && !published && (
          <form className="preferences" action={publishHsk1Course}>
            <input type="hidden" name="revision" value={betaCourse.revision} />
            <label><input type="checkbox" name="reviewed" value="yes" required />已审校词汇、课文、五语译文和普通话录音</label>
            <button className="button" type="submit">批准并发布</button>
          </form>
        )}
      </div>
      {published && !!activity.rows.length && <section className="panel">
        <h2>学生学习情况</h2>
        <ul className="learning-list">{activity.rows.map((student) => <li key={student.student_id}>
          <p>{student.student_id} · {student.visited ? "已访问" : "尚未访问"}</p>
          {student.assigned ? <p>已布置</p> : <form action={assignHsk1Course}>
            <input type="hidden" name="student" value={student.student_id} />
            <button className="lesson-secondary" type="submit">布置课程</button>
          </form>}
        </li>)}</ul>
      </section>}
    </section>
  );
}
