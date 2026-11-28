import { randomUUID } from "node:crypto";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { findCatalogWord } from "@/lib/curriculum/teacher-catalog";
import { reviewCopy } from "@/lib/curriculum/review-copy";
import { appendWordReview, isReviewDecision, reviewDecisions, wordReviewHistory } from "@/lib/curriculum/teacher-reviews";
import { getViewer } from "@/lib/preferences";
import { isSessionId } from "@/lib/practice";
import { teacherAccess } from "@/lib/teacher";
import { teacherCopy } from "@/lib/teacher-i18n";
import { WordDraftEditor } from "./draft-editor";

async function saveReview(serial: number, form: FormData) {
  "use server";

  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const path = `/teacher/curriculum/${serial}`;
  const submissionId = form.get("submission");
  const decision = form.get("decision");
  const rawNote = form.get("note");
  const note = typeof rawNote === "string" ? rawNote.trim() : null;
  if (!isSessionId(submissionId) || !isReviewDecision(decision) || note === null
      || note.length > 600 || (decision === "needs_check" && !note)
      || !findCatalogWord(String(serial))) redirect(`${path}?result=invalid`);

  let permitted;
  try {
    permitted = await appendWordReview(access.database, {
      submissionId, serial, reviewer: access.teacherId, decision, note,
    });
  } catch {
    redirect(`${path}?result=unavailable`);
  }
  if (!permitted) redirect("/teacher/curriculum");
  revalidatePath("/teacher/curriculum", "layout");
  redirect(`${path}?result=saved`);
}

export default async function TeacherWordPage({ params, searchParams }: {
  params: Promise<{ serial: string }>;
  searchParams: Promise<{ result?: string | string[]; draft?: string | string[]; workflow?: string | string[] }>;
}) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const { serial } = await params;
  const entry = findCatalogWord(serial);
  if (!entry) notFound();
  const { preferences: { locale } } = await getViewer();
  const t = teacherCopy[locale];
  const copy = reviewCopy[locale];
  const { result, draft, workflow } = await searchParams;
  const history = await wordReviewHistory(access.database, entry.serial);
  const submission = randomUUID();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

  return <section className="subpage teacher">
    <Link className="back" href="/teacher/curriculum">{copy.back}</Link>
    <h1 lang="zh-Hans">{entry.word}</h1>
    <div className="panel">
      <p><span lang="zh-Latn">{entry.pinyin}</span> · HSK {entry.levelLabel} · #{entry.serial}</p>
      <p>{locale === "zh" ? "印刷页／PDF 页" : "Print / PDF page"} · {entry.printedPage} / {entry.pdfPage}</p>
      <p lang="zh-Hans">{entry.partOfSpeech || "—"}{entry.reviewFlags.length ? ` · ${entry.reviewFlags.join("；")}` : ""}</p>
      <p>{copy.state} · {copy[history[0]?.decision ?? "pending"]}</p>
    </div>
    <form className="panel teacher-section preferences" key={submission} action={saveReview.bind(null, entry.serial)}>
      <input type="hidden" name="submission" value={submission} />
      <label>{copy.state}<select name="decision" required defaultValue="">
        <option value="" disabled>{copy.choose}</option>
        {reviewDecisions.map((decision) => <option value={decision} key={decision}>{copy[decision]}</option>)}
      </select></label>
      <label>{copy.note}<textarea name="note" rows={3} maxLength={600} /></label>
      <button className="button" type="submit">{copy.save}</button>
      {result === "saved" && <p role="status">{copy.saved}</p>}
      {(result === "invalid" || result === "unavailable") && <p className="form-error" role="alert">{copy[result]}</p>}
    </form>
    <section className="panel teacher-section">
      <h2>{copy.history}</h2>
      {history.length ? <ol>{history.map((review) => <li key={review.sequence}>
        <strong>{copy[review.decision]}</strong> · {date.format(review.created_at)} UTC
        <p>{copy.reviewer} · {review.reviewer ?? copy.removed}</p>
        {review.note && <p className="teacher-cell-text">{review.note}</p>}
      </li>)}</ol> : <p>{copy.empty}</p>}
    </section>
    <WordDraftEditor database={access.database} serial={entry.serial} locale={locale} status={draft} teacherId={access.teacherId} workflow={workflow} />
    <Link className="lesson-secondary" href="/teacher">{t.back}</Link>
  </section>;
}
