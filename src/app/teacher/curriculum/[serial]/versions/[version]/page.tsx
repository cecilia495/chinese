import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isDraftSequence, submittedDraftVersion } from "@/lib/curriculum/draft-workflow";
import { reviewQueueCopy } from "@/lib/curriculum/review-queue-copy";
import { findCatalogWord } from "@/lib/curriculum/teacher-catalog";
import { getViewer } from "@/lib/preferences";
import { teacherAccess } from "@/lib/teacher";
import { PublicationPanel } from "./publication";
import { DraftReview, draftReviewCopy } from "../../draft-review";

export default async function ReviewVersionPage({ params, searchParams }: {
  params: Promise<{ serial: string; version: string }>;
  searchParams: Promise<{ workflow?: string | string[]; publication?: string | string[] }>;
}) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const { serial, version } = await params;
  const word = findCatalogWord(serial);
  if (!word || !isDraftSequence(version)) notFound();
  const draft = await submittedDraftVersion(access.database, word.serial, version);
  if (!draft) notFound();

  const { preferences: { locale } } = await getViewer();
  const t = reviewQueueCopy[locale];
  const status = draftReviewCopy[locale];
  const { workflow, publication } = await searchParams;

  return <section className="subpage teacher">
    <Link className="back" href="/teacher/curriculum/review-queue">{t.title}</Link>
    <h1><span lang="zh-Hans">{word.word}</span> · {t.version} {version}</h1>
    <div className="panel">
      <p>HSK {word.levelLabel} · #{word.serial} · <span lang="zh-Latn">{word.pinyin}</span></p>
      <p>{t.author} · {draft.author ?? "—"}</p>
      <dl>
        <dt>{t.definition}</dt><dd className="teacher-cell-text">{draft.gloss}</dd>
        <dt>{t.example}</dt><dd className="teacher-cell-text" lang="zh-Hans">{draft.example}</dd>
      </dl>
      <DraftReview serial={word.serial} sequence={version} versionOwner={draft.teacher_id}
        teacherId={access.teacherId} latest={false} locale={locale} review={draft} dedicatedVersion />
      {workflow === "decided" && <p role="status">{status.decided}</p>}
      {(workflow === "invalid" || workflow === "unavailable") && <p role="alert">{status[workflow]}</p>}
    </div>
    <PublicationPanel database={access.database} teacher={access.teacherId} serial={word.serial}
      version={version} approved={draft.decision === "approved"} locale={locale} status={publication} />
    <Link className="lesson-secondary" href={`/teacher/curriculum/${serial}`}>{t.current}</Link>
  </section>;
}
