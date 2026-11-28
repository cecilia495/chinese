import Link from "next/link";
import { reviewQueueCopy } from "@/lib/curriculum/review-queue-copy";
import { filterTeacherCatalog } from "@/lib/curriculum/teacher-catalog";
import { reviewCopy } from "@/lib/curriculum/review-copy";
import { latestWordReviews } from "@/lib/curriculum/teacher-reviews";
import { getViewer } from "@/lib/preferences";
import { teacherAccess } from "@/lib/teacher";
import { teacherCopy } from "@/lib/teacher-i18n";

const labels = {
  zh: { search: "词形、拼音或官方编号", review: "审查标记", flagged: "仅看有标记词条", note: "来源为新版 HSK 考试大纲提取稿。审查标记用于定位待核对内容。",
    serial: "官方编号", word: "词形", pinyin: "拼音", pos: "词性", source: "印刷页／PDF 页", previous: "上一页", next: "下一页", result: "匹配结果" },
  en: { search: "Word, pinyin or official number", review: "Review flags", flagged: "Flagged entries only", note: "Extracted from the new HSK outline. Flags identify entries for further review.",
    serial: "Official number", word: "Word", pinyin: "Pinyin", pos: "Part of speech", source: "Print / PDF page", previous: "Previous page", next: "Next page", result: "Matches" },
};

export default async function TeacherCurriculumPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { preferences: { locale } } = await getViewer();
  const t = teacherCopy[locale];
  const copy = labels[locale];
  const review = reviewCopy[locale];
  const access = await teacherAccess();
  if (access.status !== 200) return <section className="subpage">
    <h1>{t.curriculum}</h1>
    <div className="panel">{access.status === 401 ? <Link className="button" href="/account?next=teacher">{t.login}</Link>
      : <p>{access.status === 403 ? t.denied : t.unavailable}</p>}</div>
  </section>;

  const result = filterTeacherCatalog(await searchParams);
  const latest = await latestWordReviews(access.database, result.rows.map(({ serial }) => serial));

  return <section className="subpage teacher">
    <Link className="back" href="/teacher">{t.back}</Link>
    <h1>{t.curriculum}</h1>
    <Link className="lesson-secondary" href="/teacher/curriculum/review-queue">{reviewQueueCopy[locale].title}</Link>
    <p>{copy.note}</p>
    <section className="panel">
      <form action="/teacher/curriculum" method="get" className="teacher-filters">
        <label>{copy.search}<input name="q" defaultValue={result.query} maxLength={60} /></label>
        <label>{t.level}<select name="level" defaultValue={result.level}>
          <option value="">{t.all}</option>
          {[1, 2, 3].map((level) => <option key={level} value={level}>HSK {level}</option>)}
        </select></label>
        <label>{copy.review}<select name="review" defaultValue={result.review}>
          <option value="">{t.all}</option><option value="flagged">{copy.flagged}</option>
        </select></label>
        <div className="lesson-actions">
          <button className="button" type="submit">{t.filter}</button>
          <Link className="lesson-secondary" href="/teacher/curriculum">{t.reset}</Link>
        </div>
      </form>
      <p className="status">{copy.result} · {result.total}</p>
      {result.rows.length ? <div className="teacher-table"><table>
        <thead><tr>{[copy.serial, copy.word, copy.pinyin, t.level, copy.pos, copy.source, copy.review, review.state]
          .map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{result.rows.map((entry) => <tr key={entry.serial}>
          <td>{entry.serial}</td><td lang="zh-Hans"><Link href={`/teacher/curriculum/${entry.serial}`}>{entry.word}</Link></td><td lang="zh-Latn">{entry.pinyin}</td>
          <td>{entry.levelLabel}</td><td lang="zh-Hans">{entry.partOfSpeech || "—"}</td>
          <td>{entry.printedPage} / {entry.pdfPage}</td>
          <td lang="zh-Hans">{entry.reviewFlags.join("；") || "—"}</td>
          <td>{review[latest.get(entry.serial) ?? "pending"]}</td>
        </tr>)}</tbody>
      </table></div> : <p>{t.none}</p>}
      {result.lastPage > 1 && <div className="lesson-actions">
        {result.page > 1 && <Link className="lesson-secondary" href={result.pageLink(result.page - 1)}>{copy.previous}</Link>}
        <span>{result.page} / {result.lastPage}</span>
        {result.page < result.lastPage && <Link className="lesson-secondary" href={result.pageLink(result.page + 1)}>{copy.next}</Link>}
      </div>}
    </section>
  </section>;
}
