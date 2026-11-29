import Link from "next/link";
import { BookOpen, ChartNoAxesColumnIncreasing, ChevronRight, MessageCircle } from "lucide-react";
import { getViewer } from "@/lib/preferences";

const copy = {
  zh: {
    headline: "今天，来练练中文吧！",
    intro: "每天5分钟，让中文说得更自然。",
    speak: "学习中文",
    topics: "AI 对话",
    progress: "我的学习",
    nav: "学习导航",
  },
  en: {
    headline: "Let’s practise Chinese today.",
    intro: "Five minutes a day to speak more naturally.",
    speak: "Learn Chinese",
    topics: "AI conversation",
    progress: "My learning",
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
        <nav className="student-home-links" aria-label={t.nav}>
          <Link href={needsSetup || !guestSetupComplete ? "/settings?entry=learning" : "/learn/topics"}>
            <BookOpen size={23} aria-hidden="true" /><strong>{t.speak}</strong><ChevronRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/talk"><MessageCircle size={23} aria-hidden="true" /><strong>{t.topics}</strong><ChevronRight size={17} aria-hidden="true" /></Link>
          <Link href="/progress"><ChartNoAxesColumnIncreasing size={23} aria-hidden="true" /><strong>{t.progress}</strong><ChevronRight size={17} aria-hidden="true" /></Link>
        </nav>
      </div>
    </section>
  );
}
