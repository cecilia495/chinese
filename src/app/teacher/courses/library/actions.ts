"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkCourse } from "@/lib/curriculum/course-library";
import { teacherAccess } from "@/lib/teacher";

const library = "/teacher/courses/library";

export async function importCourses(form: FormData) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher");
  let batch: Awaited<ReturnType<typeof checkCourse>>[];
  try {
    const file = form.get("courses");
    if (!(file instanceof File) || !file.size || file.size > 750_000) throw new Error("file");
    const values: unknown = JSON.parse(await file.text());
    if (!Array.isArray(values) || !values.length || values.length > 30) throw new Error("batch");
    batch = await Promise.all(values.map(checkCourse));
    if (new Set(batch.map(({ course }) => course.id)).size !== batch.length) throw new Error("duplicate");
  } catch {
    redirect(library + "?result=invalid");
  }
  await access.database.query(
    `INSERT INTO curriculum_lesson_revisions (lesson_id, revision, topic_id, level, content, imported_by)
     SELECT x.id, x.revision, x.topic, x.level, x.content, $2
     FROM jsonb_to_recordset($1::jsonb) x(id text, revision text, topic text, level smallint, content jsonb)
     ON CONFLICT DO NOTHING`,
    [JSON.stringify(batch.map(({ course, revision }) => ({ ...course, revision, content: course }))), access.teacherId],
  );
  redirect(library + "?result=imported");
}

export async function publishCourses(form: FormData) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher");
  const selected = [...new Set(form.getAll("selection"))];
  if (form.get("reviewed") !== "yes" || !selected.length || selected.length > 80
    || selected.some((item) => typeof item !== "string" || !/^[a-zA-Z0-9-]{1,64}:[a-f0-9]{64}$/.test(item))) {
    redirect(library + "?result=invalid");
  }
  const ids = selected.map((item) => String(item).split(":")[0]);
  if (new Set(ids).size !== selected.length) redirect(library + "?result=invalid");
  const result = await access.database.query(
    `WITH approved AS (
       SELECT d.lesson_id, d.revision, p.user_id FROM curriculum_lesson_revisions d
       CROSS JOIN curriculum_publisher_roles p
       WHERE p.user_id = $2 AND (d.lesson_id || ':' || d.revision) = ANY($1::text[])
     )
     INSERT INTO curriculum_lesson_releases (lesson_id, revision, published_by)
     SELECT lesson_id, revision, user_id FROM approved WHERE (SELECT count(*) FROM approved) = cardinality($1::text[])
     ON CONFLICT (lesson_id) DO UPDATE SET revision = EXCLUDED.revision,
       published_by = EXCLUDED.published_by, published_at = now()`,
    [selected, access.teacherId],
  );
  if (result.rowCount !== selected.length) redirect(library + "?result=invalid");
  revalidatePath("/learn/topics");
  revalidatePath("/learn/course/[id]", "page");
  redirect(library + "?result=published");
}
