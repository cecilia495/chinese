import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Pool } from "pg";
import { draftReviewStates } from "@/lib/curriculum/draft-workflow";
import { DraftReview, draftReviewCopy } from "./draft-review";
import { findCatalogWord } from "@/lib/curriculum/teacher-catalog";
import { appendWordDraft, wordDraftHistory } from "@/lib/curriculum/teacher-drafts";
import type { Locale } from "@/lib/i18n";
import { isSessionId } from "@/lib/practice";
import { teacherAccess } from "@/lib/teacher";

const copy = {
  zh: {
    title: "教学内容草稿", note: "教学释义和例句保存在教师端。正式词表以原始大纲为准。",
    gloss: "教学释义", example: "中文例句", save: "保存草稿", saved: "草稿已保存。",
    invalid: "请填写教学释义和例句，并检查字数。", conflict: "草稿已有更新。请核对最新版本后再编辑。",
    unavailable: "草稿未能保存，请重试。", history: "最近 30 个草稿版本", empty: "暂无草稿版本。", removed: "原账号已删除",
  },
  en: {
    title: "Teaching draft", note: "Definitions and examples stay in the teacher workspace. The official catalog remains the source of record.",
    gloss: "Teaching definition", example: "Chinese example sentence", save: "Save draft", saved: "Draft saved.",
    invalid: "Enter a definition and example within the length limits.", conflict: "The draft has changed. Review the latest version before editing again.",
    unavailable: "The draft could not be saved. Try again.", history: "Latest 30 draft versions", empty: "There are no drafts yet.", removed: "Account removed",
  },
};

async function saveDraft(serial: number, previous: string, submission: string, form: FormData) {
  "use server";

  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const path = `/teacher/curriculum/${serial}`;
  const rawGloss = form.get("gloss");
  const rawExample = form.get("example");
  const gloss = typeof rawGloss === "string" ? rawGloss.trim() : "";
  const example = typeof rawExample === "string" ? rawExample.trim() : "";
  if (!gloss || gloss.length > 400 || !example || example.length > 300 || !isSessionId(submission)
      || !findCatalogWord(String(serial))) redirect(`${path}?draft=invalid#word-draft`);

  let result;
  try {
    result = await appendWordDraft(access.database, {
      submission, serial, previous, teacher: access.teacherId, gloss, example,
    });
  } catch {
    redirect(`${path}?draft=unavailable#word-draft`);
  }
  if (result === "denied") redirect("/teacher/curriculum");
  revalidatePath(path);
  redirect(`${path}?draft=${result}#word-draft`);
}

export async function WordDraftEditor({ database, serial, locale, status, teacherId, workflow }: {
  database: Pool; serial: number; locale: Locale; teacherId: string; status?: string | string[]; workflow?: string | string[];
}) {
  const t = copy[locale];
  const history = await wordDraftHistory(database, serial);
  const latest = history[0];
  const reviews = await draftReviewStates(database, history.map(({ sequence }) => sequence));
  const reviewLabels = draftReviewCopy[locale];
  const submission = randomUUID();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

  return <section className="panel teacher-section" id="word-draft">
    <h2>{t.title}</h2>
    <p>{t.note}</p>
    <form className="preferences" key={submission} action={saveDraft.bind(null, serial, latest?.sequence ?? "0", submission)}>
      <label>{t.gloss}<textarea name="gloss" rows={3} required maxLength={400} defaultValue={latest?.gloss} /></label>
      <label>{t.example}<textarea lang="zh-Hans" name="example" rows={2} required maxLength={300} defaultValue={latest?.example} /></label>
      <button className="button" type="submit">{t.save}</button>
    </form>
    {status === "saved" && <p role="status">{t.saved}</p>}
    {(status === "invalid" || status === "unavailable" || status === "conflict") &&
      <p className="form-error" role="alert">{t[status]}</p>}
    {(workflow === "sent" || workflow === "decided") && <p role="status">{reviewLabels[workflow]}</p>}
    {(workflow === "invalid" || workflow === "unavailable") && <p role="alert">{reviewLabels[workflow]}</p>}
    {latest && <DraftReview serial={serial} sequence={latest.sequence} versionOwner={latest.teacher_id}
      teacherId={teacherId} latest locale={locale} review={reviews.get(latest.sequence)} />}
    <details className="teacher-section">
      <summary>{t.history}</summary>
      {history.length ? <ol>{history.map((version) => <li key={version.sequence}>
        <p>{version.editor ?? t.removed} · {date.format(version.created_at)} UTC</p>
        <p className="teacher-cell-text">{version.gloss}</p>
        <p className="teacher-cell-text" lang="zh-Hans">{version.example}</p>
        {version.sequence !== latest?.sequence && reviews.has(version.sequence) &&
          <DraftReview serial={serial} sequence={version.sequence} versionOwner={version.teacher_id}
            teacherId={teacherId} latest={false} locale={locale} review={reviews.get(version.sequence)} />}
      </li>)}</ol> : <p>{t.empty}</p>}
    </details>
  </section>;
}
