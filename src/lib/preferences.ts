import { cookies } from "next/headers";
import { isLevel, isLocale, type LearnerPreferences } from "./learner";

export async function getPreferences(): Promise<LearnerPreferences> {
  const jar = await cookies();
  const locale = jar.get("zhb_locale")?.value;
  const level = jar.get("zhb_hsk")?.value;

  return {
    locale: isLocale(locale) ? locale : "en",
    level: isLevel(level) ? level : "2",
  };
}
