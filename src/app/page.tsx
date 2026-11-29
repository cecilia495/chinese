"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Mic } from "lucide-react";
import { useInterface } from "@/app/components/site-frame";
import { courseSnapshot, recentCourse, subscribe, type CourseState } from "@/lib/dining-course-state";
import { isAdvancedExperience } from "@/lib/experience-level";
import { useGuestPreferences } from "@/lib/guest-preferences";
import { speakingActivities } from "@/lib/speaking-activities";

function recentUnfinished() {
  const level = recentCourse();
  if (!["1", "2", "3"].includes(level)) return "";
  try {
    const state: CourseState = JSON.parse(courseSnapshot(`dining:v1:guest:${level}`));
    return state.step < 4 ? level : "";
  } catch {
    return "";
  }
}

export default function Home() {
  const { t } = useInterface();
  const preferences = useGuestPreferences();
  const resume = useSyncExternalStore(subscribe, recentUnfinished, () => "");
  const suggestion = speakingActivities.find(({ level }) => String(level) === preferences.level);
  const target = !preferences.onboardingComplete ? "/start/"
    : resume ? `/learn/${resume}/`
    : isAdvancedExperience(preferences.experience) ? "/topics/"
    : suggestion?.path ?? "/topics/";

  return <section className="home-entry">
    <div className="intro">
      <h1>{t("headline")}</h1>
      <p>{t("intro")}</p>
      <Link className="button" href={target}>
        <Mic size={20} aria-hidden="true" />{preferences.onboardingComplete && resume ? t("resume") : t("speak")}
      </Link>
      <p className="home-availability">{t("guidedStatus")}</p>
      <nav className="lesson-options" aria-label={t("learningNav")}>
        <Link className="lesson-secondary" href="/topics/">{t("topics")}</Link>
        <Link className="lesson-secondary" href="/my-learning/">{t("learning")}</Link>
      </nav>
    </div>
  </section>;
}
