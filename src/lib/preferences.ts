import { isSupportLanguage, type SupportLanguage } from "./support-language";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { getAuth } from "./auth";
import { getDatabase } from "./db";
import type { FeedbackMode, SpeechRate, VoiceChoice } from "./practice";
import { isLevel, isLocale, type LearnerPreferences } from "./learner";

type PracticePreferences = { defaultMode: FeedbackMode; rate: SpeechRate | null; voice: VoiceChoice | null; supportLanguage: SupportLanguage | null };

export const getViewer = cache(async () => {
  const jar = await cookies();
  const locale = jar.get("zhb_locale")?.value;
  const level = jar.get("zhb_hsk")?.value;
  const support = jar.get("zhb_support_locale")?.value;
  const guestSupportLanguage = isSupportLanguage(support) ? support : null;
  const guest: LearnerPreferences = {
    locale: isLocale(locale) ? locale : "zh",
    level: isLevel(level) ? level : "2",
  };

  const auth = getAuth();
  const database = getDatabase();
  const session = auth && database ? await auth.api.getSession({ headers: await headers() }) : null;
  if (!session || !database) {
    return { preferences: guest, user: null, needsSetup: false, accountsEnabled: Boolean(auth), practice: null, supportLanguage: guestSupportLanguage, guestSetupComplete: isLocale(locale) && isLevel(level) };
  }

  const { rows } = await database.query<LearnerPreferences & PracticePreferences>(
    `SELECT interface_language AS locale, hsk_level AS level, default_feedback_mode AS "defaultMode",
            speech_rate::text AS rate, voice_id AS voice, support_language AS "supportLanguage" FROM learner_profiles WHERE user_id = $1`,
    [session.user.id],
  );
  return {
    preferences: rows[0] ?? guest,
    practice: rows[0] ?? null,
    supportLanguage: rows[0]?.supportLanguage ?? guestSupportLanguage,
    user: session.user,
    needsSetup: rows.length === 0,
    accountsEnabled: true,
    guestSetupComplete: true,
  };
});
