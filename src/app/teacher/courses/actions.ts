"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { betaCourse } from "@/lib/curriculum/hsk1-beta";
import { teacherAccess } from "@/lib/teacher";

export async function publishHsk1Course(form: FormData) {
  if (form.get("reviewed") !== "yes" || form.get("revision") !== betaCourse.revision) redirect("/teacher/courses?error=1");
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher");
  const result = await access.database.query(
    `INSERT INTO hsk1_beta_publication (course_id, revision, teacher_id)
     SELECT $1, $2, user_id FROM curriculum_publisher_roles WHERE user_id = $3
     ON CONFLICT (course_id) DO UPDATE
       SET revision = EXCLUDED.revision, teacher_id = EXCLUDED.teacher_id, published_at = now()`,
    [betaCourse.id, betaCourse.revision, access.teacherId],
  );
  if (result.rowCount !== 1) redirect("/teacher/courses?error=1");
  revalidatePath("/learn/topics");
  revalidatePath(betaCourse.href);
  redirect("/teacher/courses");
}

export async function assignHsk1Course(form: FormData) {
  const student = form.get("student");
  if (typeof student !== "string" || !/^[a-f0-9-]{36}$/i.test(student)) redirect("/teacher/courses?error=1");
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher");
  const result = await access.database.query(
    `INSERT INTO hsk1_beta_assignments (teacher_id, learner_id, course_id)
     SELECT g.teacher_id, g.learner_id, p.course_id FROM teacher_students g
     JOIN learner_profiles l ON l.user_id = g.learner_id
     JOIN hsk1_beta_publication p ON p.course_id = $3 AND p.revision = $4
     WHERE g.teacher_id = $1 AND l.student_id::text = $2
     ON CONFLICT (teacher_id, learner_id, course_id) DO UPDATE SET assigned_at = now()`,
    [access.teacherId, student, betaCourse.id, betaCourse.revision],
  );
  redirect(result.rowCount === 1 ? "/teacher/courses" : "/teacher/courses?error=1");
}
