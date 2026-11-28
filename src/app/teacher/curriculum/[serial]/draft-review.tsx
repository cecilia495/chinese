import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { decideDraftReview, submitDraftForReview, type DraftReviewState } from "@/lib/curriculum/draft-workflow";
import type { Locale } from "@/lib/i18n";
import { teacherAccess } from "@/lib/teacher";

export const draftReviewCopy = {
  zh: {
    status: "版本送审状态", unsubmitted: "未送审", pending: "待同事审核", approved: "审核通过", returned: "已退回",
    submit: "送审此版本", choose: "审核决定", note: "审核意见（退回时必填）", save: "提交审核决定",
    sent: "该版本已送审。", decided: "审核决定已记录。", unavailable: "无法执行操作。请检查权限和版本状态。",
    invalid: "请填写审核决定。退回时必须填写审核意见，最多 600 字。",
  },
  en: {
    status: "Version review status", unsubmitted: "Not submitted", pending: "Awaiting peer review", approved: "Approved", returned: "Returned",
    submit: "Submit this version for review", choose: "Review decision", note: "Review note (required when returning)", save: "Save review decision",
    sent: "Version submitted for review.", decided: "Review decision recorded.", unavailable: "The action could not be completed. Check your access and the version status.",
    invalid: "Choose a decision. Returning a draft requires a review note of no more than 600 characters.",
  },
};

async function submitVersion(serial: number, version: string) {
  "use server";

  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const path = `/teacher/curriculum/${serial}`;
  const saved = await submitDraftForReview(access.database, serial, version, access.teacherId).catch(() => false);
  revalidatePath(path);
  redirect(`${path}?workflow=${saved ? "sent" : "unavailable"}#word-draft`);
}

async function decideVersion(serial: number, version: string, dedicatedVersion: boolean, form: FormData) {
  "use server";

  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const wordPath = `/teacher/curriculum/${serial}`;
  const path = dedicatedVersion ? `${wordPath}/versions/${version}` : wordPath;
  const anchor = dedicatedVersion ? "" : "#word-draft";
  const decision = form.get("decision");
  const rawNote = form.get("note");
  const note = typeof rawNote === "string" ? rawNote.trim() : "";
  if ((decision !== "approved" && decision !== "returned") || note.length > 600 || (decision === "returned" && !note)) {
    redirect(`${path}?workflow=invalid${anchor}`);
  }
  const saved = await decideDraftReview(access.database, {
    serial, sequence: version, teacher: access.teacherId, decision, note,
  }).catch(() => false);
  revalidatePath(wordPath);
  revalidatePath("/teacher/curriculum/review-queue");
  if (dedicatedVersion) revalidatePath(path);
  redirect(`${path}?workflow=${saved ? "decided" : "unavailable"}${anchor}`);
}

export function DraftReview({ serial, sequence, versionOwner, teacherId, latest, locale, review, dedicatedVersion = false }: {
  serial: number; sequence: string; versionOwner: string | null; teacherId: string;
  latest: boolean; locale: Locale; review?: DraftReviewState; dedicatedVersion?: boolean;
}) {
  const t = draftReviewCopy[locale];
  const state = review ? review.decision ?? "pending" : "unsubmitted";
  const mine = versionOwner === teacherId;

  return <div className="teacher-section">
    <p>{t.status} · {t[state]}</p>
    {!review && latest && mine && <form action={submitVersion.bind(null, serial, sequence)}>
      <button className="lesson-secondary" type="submit">{t.submit}</button>
    </form>}
    {review && !review.decision && !mine && <form className="preferences" action={decideVersion.bind(null, serial, sequence, dedicatedVersion)}>
      <label>{t.choose}<select name="decision" required defaultValue="approved">
        <option value="approved">{t.approved}</option>
        <option value="returned">{t.returned}</option>
      </select></label>
      <label>{t.note}<textarea name="note" rows={2} maxLength={600} /></label>
      <button className="lesson-secondary" type="submit">{t.save}</button>
    </form>}
    {review?.reviewed_at && <p>
      {review.reviewer || "—"} · {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(review.reviewed_at)} UTC
    </p>}
    {review && !dedicatedVersion && <Link className="lesson-secondary"
      href={`/teacher/curriculum/${serial}/versions/${sequence}`}>
      {locale === "zh" ? "打开送审版本" : "Open submitted version"}
    </Link>}
    {review?.note && <p className="teacher-cell-text">{review.note}</p>}
  </div>;
}
