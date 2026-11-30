import Link from "next/link";
import { hsk1Published, betaCourse } from "@/lib/curriculum/hsk1-beta";
import { getViewer } from "@/lib/preferences";
import { hsk1TopicTitle } from "@/lib/curriculum/hsk1-topic-labels";
import config from "../../../../content/hsk3-config/curriculum.json";

export default async function TopicDirectory({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const [viewer, { level }] = await Promise.all([getViewer(), searchParams]);
  const language = viewer.supportLanguage ?? viewer.preferences.locale;
  const [home, title, choose, begin, planned] = {
    zh: ["返回首页", "学习中文", "HSK 等级", "开始学习", "准备中"],
    en: ["Back home", "Learn Chinese", "HSK level", "Start learning", "In preparation"],
    fr: ["Retour à l’accueil", "Apprendre le chinois", "Niveau HSK", "Commencer", "En préparation"],
    ru: ["На главную", "Изучать китайский", "Уровень HSK", "Начать", "Готовится"],
    ar: ["العودة إلى الرئيسية", "تعلّم الصينية", "مستوى HSK", "ابدأ التعلّم", "قيد الإعداد"],
    es: ["Volver al inicio", "Aprender chino", "Nivel HSK", "Empezar", "En preparación"],
  }[language];
  const selected = /^[1-9]$/.test(level ?? "") ? Number(level) : 1;
  const published = selected === 1 && await hsk1Published();
  return (
    <section className="subpage lesson" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
      <Link className="back" href="/">{home}</Link>
      <h1>{title}</h1>
      <nav className="lesson-actions" aria-label={choose}>
        {config.levels.map(({ level }) => (
          <Link className="lesson-secondary" key={level} aria-current={selected === level ? "page" : undefined}
            href={`/learn/topics?level=${level}`}><bdi dir="ltr">HSK {level}</bdi></Link>
        ))}
      </nav>
      <ul className="panel learning-list">
        {config.topics.filter((topic) => topic.level === selected).map((topic) => (
          <li key={topic.id}>
            <strong>{hsk1TopicTitle(topic.id, topic.title_zh, language)}</strong>{" "}
            {published && topic.id === betaCourse.id ? <Link href={betaCourse.href}>{begin}</Link> : <small>{planned}</small>}
          </li>
        ))}
      </ul>
    </section>
  );
}
