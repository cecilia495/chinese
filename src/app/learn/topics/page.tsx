import Link from "next/link";
import { getViewer } from "@/lib/preferences";
import config from "../../../../content/hsk3-config/curriculum.json";

const demonstrations: Record<string, string> = { "L1-food": "/learn/hsk1", "L2-food": "/learn/hsk2", "L3-food": "/learn/hsk3" };

export default async function TopicDirectory({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const { level } = await searchParams;
  const viewer = await getViewer();
  const selected = /^[1-9]$/.test(level ?? "") ? Number(level) : Number(viewer.preferences.level[0]);
  return (
    <section className="subpage lesson">
      <Link className="back" href="/">返回首页</Link>
      <h1>学习中文</h1>
      <nav className="lesson-actions" aria-label="HSK 等级">
        {config.levels.map(({ level }) => (
          <Link className="lesson-secondary" key={level} aria-current={selected === level ? "page" : undefined}
            href={`/learn/topics?level=${level}`}>HSK {level}</Link>
        ))}
      </nav>
      <ul className="panel learning-list">
        {config.topics.filter((topic) => topic.level === selected).map((topic) => (
          <li key={topic.id}>
            <strong>{topic.title_zh}</strong>{" "}
            {demonstrations[topic.id] ? <Link href={demonstrations[topic.id]}>打开示范课</Link> : <small>课程待编排或审校</small>}
          </li>
        ))}
      </ul>
      {selected <= 3 && <Link className="lesson-secondary" href="/learn">现有餐厅课程</Link>}
    </section>
  );
}
