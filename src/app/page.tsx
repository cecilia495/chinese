import Link from "next/link";
import { Mic } from "lucide-react";
import { getViewer } from "@/lib/preferences";

const copy = {
  zh: {
    headline: "今天，来练练中文吧！",
    intro: "每天5分钟，让中文说得更自然。",
    speak: "开始说中文",
    topics: "选择话题",
    progress: "我的进步",
    nav: "学习导航",
  },
  en: {
    headline: "Let’s practise Chinese today.",
    intro: "Five minutes a day to speak more naturally.",
    speak: "Start speaking Chinese",
    topics: "Choose a topic",
    progress: "My progress",
    nav: "Learning navigation",
  },
};

export default async function Home() {
  const { preferences: { locale }, needsSetup, guestSetupComplete } = await getViewer();
  const t = copy[locale];

  return (
    <section className="home-entry">
      <div className="intro">
        <h1>{t.headline}</h1>
        <p>{t.intro}</p>
        <Link className="button" href={needsSetup || !guestSetupComplete ? "/settings?entry=speaking" : "/topics#restaurant-practice"}>
          <Mic size={20} aria-hidden="true" />{t.speak}
        </Link>
        <nav className="lesson-actions" aria-label={t.nav}>
          <Link className="lesson-secondary" href="/topics?choose=1">{t.topics}</Link>
          <Link className="lesson-secondary" href="/progress">{t.progress}</Link>
        </nav>
      </div>
    </section>
  );
}
