import Link from "next/link";
import { redirect } from "next/navigation";
import originals from "../../../../../content/hsk3-config/beginner_source.json";
import first from "../../../../../content/hsk3-config/hsk1-materials.json";
import second from "../../../../../content/hsk3-config/hsk2-materials.json";
import third from "../../../../../content/hsk3-config/hsk3-materials.json";

import { teacherAccess } from "@/lib/teacher";

const materialsByLevel = [first, second, third];

export default async function Hsk1Materials({ searchParams }: {
  searchParams: Promise<{ unit?: string; level?: string }>;
}) {
  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher");
  const { unit, level: requested } = await searchParams;
  const level = /^[1-3]$/.test(requested ?? "") ? Number(requested) : 1;
  const materials = materialsByLevel[level - 1];
  const selected = materials.units.find((source) => String(source.unit) === unit);
  const original = originals.find((source) => source.unit === selected?.unit);
  const { summary } = materials;
  const unresolvedWords: { id: number; word: string; pinyin: string }[] = materials.unresolvedWords;
  return (
    <section className="subpage teacher">
      <Link className="back" href="/teacher/courses">返回课程审核</Link>
      <h1>HSK {level} 教材审校素材</h1>
      <nav className="lesson-actions" aria-label="教材审校等级">
        {materialsByLevel.map((_, index) => <Link key={index} aria-current={level === index + 1 ? "page" : undefined}
          href={`?level=${index + 1}`}>HSK {index + 1}</Link>)}
      </nav>
      <p>HSK 4–9 尚无可对齐的教材单元素材。</p>
      <p>教材原稿可能包含更高等级内容。搭配和例句保留原表分组，需逐条确认与词条的对应关系、分级和录音。</p>
      {!selected ? <>
        <p>{summary.topics} 个话题 · {summary.sourceUnits} 个教材单元 · {summary.matchedOfficialWords}/{summary.officialWords} 个已对齐词条</p>
        {materials.topics.filter((topic) => topic.units.length).map((topic) => <section className="panel" key={topic.id}>
          <h2>{topic.title}</h2>
          <ul>{materials.units.filter((source) => topic.units.includes(source.unit)).map((source) => (
            <li key={source.unit}><Link href={`?level=${level}&unit=${source.unit}`}>第 {source.unit} 单元 · {source.title}</Link></li>
          ))}</ul>
        </section>)}
        {!!unresolvedWords.length && <details className="panel">
          <summary>待校对的官方词条（{unresolvedWords.length}）</summary>
          <ul>{unresolvedWords.map((word) => <li key={word.id}>{word.id} · {word.word} · {word.pinyin}</li>)}</ul>
        </details>}
      </> : <>
        <Link href={`?level=${level}`}>查看全部教材单元</Link>
        <h2>第 {selected.unit} 单元 · {selected.title}</h2>
        <section className="panel">
          <h3>词库、搭配与例句</h3>
          {selected.groups.length === 0 && <p>本单元暂无可精确对齐的本级词条。</p>}
          {selected.groups.map((group) => <details key={`${group.block}-${group.row}`}>
            <summary>{group.words.map((word) => word.word).join("、")} · 原文第 {group.block} 块第 {group.row} 行</summary>
            {group.words.map((word) => <div key={word.id}>
              <p>{word.id} · {word.word} · {word.pinyin} · {word.firstCandidate ? "候选首学" : "候选复现"}</p>
              {word.sharedGloss && <p>原稿合并释义 · 待逐词拆分或确认。</p>}
              {word.translations ? <ul>{Object.entries(word.translations).map(([locale, value]) => (
                <li key={locale} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>{value}</li>
              ))}</ul> : <p>待核对五语词义</p>}
            </div>)}
            {!!group.collocations.length && <p>{group.collocations.join("、")}</p>}
            {!!group.examples.length && <ul>{group.examples.map((example, i) => <li key={i}>{example}</li>)}</ul>}
            <p style={{ whiteSpace: "pre-wrap" }}>{group.original.join("\n")}</p>
          </details>)}
        </section>
        {selected.texts.map((passage) => <section className="panel" key={passage.block}>
          <h3>{passage.title || "课文原稿"} · 原文第 {passage.block} 块</h3>
          {passage.lines.map((line, i) => <p style={{ whiteSpace: "pre-wrap" }} key={i}>{line}</p>)}
        </section>)}
        {original && <details className="panel">
          <summary>查看完整教材原稿</summary>
          {original.blocks.map((block, index) => block.type === "table"
            ? <div key={index}>{block.rows?.map((cells, row) => (
              <div key={row}>{cells.map((cell, column) => (
                <p key={column} style={{ whiteSpace: "pre-wrap" }}>{cell}</p>
              ))}</div>
            ))}</div>
            : <p key={index} style={{ whiteSpace: "pre-wrap" }}>{block.text}</p>)}
        </details>}
      </>}
    </section>
  );
}
