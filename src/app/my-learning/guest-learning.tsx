"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useInterface } from "@/app/components/site-frame";
import { useActivitySummary } from "@/lib/activity-progress";
import { courseSnapshot, recentCourse, subscribe, type CourseState } from "@/lib/dining-course-state";
import { getDiningLesson } from "@/lib/dining";
import { diningTranslation } from "@/lib/dining-translations";
import { useGuestPreferences } from "@/lib/guest-preferences";
import { speakingActivities } from "@/lib/speaking-activities";

const levels = ["1", "2", "3"] as const;
function snapshot() {
  return JSON.stringify({ recent: recentCourse(), records: levels.map((level) => courseSnapshot(`dining:v1:guest:${level}`)) });
}

export function GuestLearning() {
  const { language, t } = useInterface();
  const { level } = useGuestPreferences();
  const { recent, checked } = useActivitySummary();
  const value = useSyncExternalStore(subscribe, snapshot, () => '{"recent":"","records":[]}');
  const session = JSON.parse(value) as { recent: string; records: string[] };
  const latestCourse = levels.find((candidate) => candidate === session.recent);
  const recentActivity = speakingActivities.find((activity) => activity.id === recent);
  const preferred = speakingActivities.find((activity) => String(activity.level) === level);
  const suggestion = preferred && !checked.includes(preferred.id) ? preferred
    : speakingActivities.find((activity) => !checked.includes(activity.id)) ?? preferred;
  const recentLesson = latestCourse ? getDiningLesson(latestCourse) : undefined;
  const attempts = session.records.reduce((total, raw) => {
    try {
      const state: CourseState = JSON.parse(raw);
      return total + (state.finishedAttempts ?? (state.completed.includes(3) ? 1 : 0));
    } catch {
      return total;
    }
  }, 0);

  return <article className="panel">
    <h2>{t("progressRecent")}</h2>
    {recentActivity ? <p><Link href={recentActivity.path}>{t(recentActivity.title)}</Link></p>
      : recentLesson ? <p><Link href={`/learn/${recentLesson.level}/`}>
        {language === "zh" ? recentLesson.title.zh : diningTranslation(recentLesson.title.en, language)}
      </Link></p> : <p>{t("progressEmpty")}</p>}
    <p>{t("progressCourseAttempts")} · {attempts}</p>
    <p>{t("progressChecked")} · {checked.length} / {speakingActivities.length}</p>
    <p className="status">{t("sessionNote")}</p>
    <h2>{t("progressPractice")}</h2>
    {suggestion && <Link className="button" href={suggestion.path}>{t(suggestion.title)}</Link>}
    <p className="status">{t("progressFeedback")}</p>
  </article>;
}
