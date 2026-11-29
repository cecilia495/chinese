"use client";

import Link from "next/link";
import { useInterface } from "@/app/components/site-frame";
import { isAdvancedExperience } from "@/lib/experience-level";
import { useGuestPreferences } from "@/lib/guest-preferences";
import { speakingActivities } from "@/lib/speaking-activities";

const pilotOrigin = process.env.NEXT_PUBLIC_PILOT_ORIGIN;

const categories = ["socialScenes", "restaurantScenes", "travelScenes", "campusScenes",
  "dailyScenes", "helpScenes", "businessScenes", "free"] as const;

export default function TopicsPage() {
  const { t } = useInterface();
  const { experience } = useGuestPreferences();

  return <section className="subpage lesson practice">
    <Link className="back" href="/">{t("back")}</Link>
    <h1>{t("topics")}</h1>
    {isAdvancedExperience(experience) && <p role="status">{t("advancedNote")}</p>}
    {pilotOrigin && /^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?:\.ngrok-free\.app|\.ngrok-free\.dev|\.ngrok\.app|\.ngrok\.dev)\/?$/i.test(pilotOrigin) &&
      <p><a className="lesson-secondary" href={new URL("/topics", pilotOrigin).href}>{t("restaurantPilot")}</a></p>}
    <div className="topic-results">
      {categories.map((category) => category === "restaurantScenes" ? <details key={category} className="panel">
        <summary>{t(category)}</summary>
        <ul className="learning-list">
          {speakingActivities.map((activity) => <li key={activity.id}>
            <h2>{t(activity.title)}</h2>
            <p><bdi dir="ltr">HSK {activity.level}</bdi> · {t(activity.summary)}</p>
            <Link className="lesson-secondary" href={activity.path}>{t("activityStart")}</Link>
          </li>)}
        </ul>
      </details> : <article key={category} className="panel">
        <h2>{t(category)}</h2>
        <p>{t("developing")}</p>
      </article>)}
    </div>
  </section>;
}
