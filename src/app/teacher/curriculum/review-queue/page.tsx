import Link from "next/link";
import { redirect } from "next/navigation";
import { isDraftSequence, pendingDraftReviews } from "@/lib/curriculum/draft-workflow";
import { reviewQueueCopy } from "@/lib/curriculum/review-queue-copy";
import { findCatalogWord } from "@/lib/curriculum/teacher-catalog";
import { getViewer } from "@/lib/preferences";
import { teacherAccess } from "@/lib/teacher";
import { teacherCopy } from "@/lib/teacher-i18n";

const path = "/teacher/curriculum/review-queue";

export default async function ReviewQueuePage({ searchParams }: {
  searchParams: Promise<{ after?: string | string[] }>;
}) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const { preferences: { locale } } = await getViewer();
  const t = reviewQueueCopy[locale];
  const { after } = await searchParams;
  const result = await pendingDraftReviews(access.database, access.teacherId, isDraftSequence(after) ? after : "0");
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

  return <section className="subpage teacher">
    <Link className="back" href="/teacher/curriculum">{teacherCopy[locale].curriculum}</Link>
    <h1>{t.title}</h1>
    <p>{t.intro}</p>
    <div className="panel">
      {result.entries.length ? <ul className="learning-list">{result.entries.map((entry) => {
        const word = findCatalogWord(String(entry.word_serial));
        return <li key={entry.draft_sequence}>
          <Link href={`/teacher/curriculum/${entry.word_serial}/versions/${entry.draft_sequence}`}>
            <span lang="zh-Hans">{word?.word}</span> · HSK {word?.levelLabel} · {t.version} {entry.draft_sequence}
          </Link>
          <p>{t.author} · {entry.author ?? "—"} · {t.submitted} · {date.format(entry.submitted_at)} UTC</p>
        </li>;
      })}</ul> : <p>{t.empty}</p>}
      <div className="lesson-actions">
        {isDraftSequence(after) && <Link className="lesson-secondary" href={path}>{t.first}</Link>}
        {result.next && <Link className="lesson-secondary" href={`${path}?after=${result.next}`}>{t.next}</Link>}
      </div>
    </div>
  </section>;
}
