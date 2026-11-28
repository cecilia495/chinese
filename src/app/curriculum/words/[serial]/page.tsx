import Link from "next/link";
import { notFound } from "next/navigation";
import { publicCatalogCopy } from "@/lib/curriculum/public-catalog-copy";
import { findCatalogWord, publicCatalogPath } from "@/lib/curriculum/teacher-catalog";
import { activePublishedWord } from "@/lib/curriculum/word-publication";
import { getDatabase } from "@/lib/db";
import { getViewer } from "@/lib/preferences";

export const dynamic = "force-dynamic";

export default async function PublicWordPage({ params }: { params: Promise<{ serial: string }> }) {
  const { serial } = await params;
  const entry = findCatalogWord(serial);
  const database = getDatabase();
  if (!entry || !database) notFound();
  const word = await activePublishedWord(database, entry.serial);
  if (!word) notFound();

  const { preferences: { locale } } = await getViewer();
  return <section className="subpage lesson">
    <Link className="back" href={publicCatalogPath}>{publicCatalogCopy[locale].back}</Link>
    <p className="status">HSK {entry.levelLabel} · #{entry.serial}</p>
    <h1 lang="zh-Hans">{entry.word}</h1>
    <p lang="zh-Latn">{entry.pinyin}</p>
    <dl className="panel">
      <dt>{locale === "zh" ? "教学释义" : "Definition"}</dt><dd>{word.gloss}</dd>
      <dt>{locale === "zh" ? "例句" : "Example"}</dt><dd lang="zh-Hans">{word.example}</dd>
    </dl>
  </section>;
}
