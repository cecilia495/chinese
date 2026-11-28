import Link from "next/link";
import { publicCatalogCopy } from "@/lib/curriculum/public-catalog-copy";
import { filterPublishedCatalog, publicCatalogPath } from "@/lib/curriculum/teacher-catalog";
import { publishedWordSerials } from "@/lib/curriculum/word-publication";
import { getDatabase } from "@/lib/db";
import { dictionaries } from "@/lib/i18n";
import { getViewer } from "@/lib/preferences";

export const dynamic = "force-dynamic";

export default async function PublishedCatalog({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { preferences: { locale } } = await getViewer();
  const t = publicCatalogCopy[locale];
  const database = getDatabase();
  const published = database ? await publishedWordSerials(database).catch(() => null) : null;
  const result = published ? filterPublishedCatalog(await searchParams, published) : null;

  return <section className="subpage lesson">
    <Link className="back" href="/">{dictionaries[locale].back}</Link>
    <h1>{t.title}</h1>
    <p>{t.intro}</p>
    <section className="panel">
      {result && published?.size ? <>
        <form action={publicCatalogPath} method="get" className="teacher-filters">
          <label>{t.query}<input type="search" name="q" defaultValue={result.query} maxLength={60} /></label>
          <label>{t.level}<select name="level" defaultValue={result.level}>
            <option value="">{t.all}</option>
            {[1, 2, 3].map((level) => <option value={level} key={level}>HSK {level}</option>)}
          </select></label>
          <div className="lesson-actions">
            <button className="button" type="submit">{t.search}</button>
            <Link className="lesson-secondary" href={publicCatalogPath}>{t.reset}</Link>
          </div>
        </form>
        <p className="status">{t.count} · {result.total}</p>
        {result.rows.length > 0 ? <ul className="learning-list">{result.rows.map((word) => <li key={word.serial}>
          <Link href={`${publicCatalogPath}/${word.serial}`}><strong lang="zh-Hans">{word.word}</strong>
            {" · "}<span lang="zh-Latn">{word.pinyin}</span></Link>
          <p>HSK {word.levelLabel} · #{word.serial}</p>
        </li>)}</ul> : <p>{t.noResults}</p>}
        {result.lastPage > 1 && <div className="lesson-actions">
          {result.page > 1 && <Link className="lesson-secondary" href={result.pageLink(result.page - 1)}>{t.previous}</Link>}
          <span>{result.page} / {result.lastPage}</span>
          {result.page < result.lastPage && <Link className="lesson-secondary" href={result.pageLink(result.page + 1)}>{t.next}</Link>}
        </div>}
      </> : <p>{published ? t.empty : t.unavailable}</p>}
    </section>
  </section>;
}
