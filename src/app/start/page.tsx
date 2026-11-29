"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterface } from "@/app/components/site-frame";
import { ExperienceOptions } from "@/app/components/experience-options";
import { isAdvancedExperience, isExperienceLevel } from "@/lib/experience-level";
import { saveGuestPreferences, useGuestPreferences } from "@/lib/guest-preferences";
import { speakingActivities } from "@/lib/speaking-activities";
import { isSupportLanguage, supportLanguages } from "@/lib/support-languages";

export default function StartPage() {
  const router = useRouter();
  const { t } = useInterface();
  const preferences = useGuestPreferences();

  return <section className="subpage lesson practice start-page">
    <Link className="back" href="/">{t("back")}</Link>
    <h1>{t("speak")}</h1>
    <form className="panel preferences" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const language = data.get("language");
      const experience = data.get("experience");
      if (!isSupportLanguage(language) || !isExperienceLevel(experience)) return;
      const level = experience === "hsk1-3" ? preferences.level : "1";
      saveGuestPreferences({ ...preferences, interfaceLanguage: language, support: language,
        translation: false, onboardingComplete: true, experience, level });
      const activity = speakingActivities.find((item) => String(item.level) === level);
      router.push(isAdvancedExperience(experience) ? "/topics/" : activity?.path ?? "/topics/");
    }}>
      <label>{t("onboardingLanguage")}
        <select name="language" value={preferences.interfaceLanguage} onChange={(event) => {
          const chosen = event.target.value;
          if (isSupportLanguage(chosen)) saveGuestPreferences({ ...preferences, interfaceLanguage: chosen });
        }}>
          {Object.entries(supportLanguages).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
        </select>
      </label>
      <label>{t("onboardingLevel")}
        <select name="experience" defaultValue={preferences.experience}><ExperienceOptions /></select>
      </label>
      <button className="button" type="submit">{t("speak")}</button>
    </form>
  </section>;
}
