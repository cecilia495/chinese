"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { isLevel, isLocale } from "@/lib/learner";
import { getViewer } from "@/lib/preferences";

export async function savePreferences(form: FormData) {
  const locale = form.get("locale");
  const level = form.get("level");
  if (!isLocale(locale) || !isLevel(level)) redirect("/settings?error=invalid");

  try {
    const { user } = await getViewer();
    if (user) {
      const database = getDatabase();
      if (!database) throw new Error("PostgreSQL is unavailable");
      await database.query(
        `INSERT INTO learner_profiles (user_id, interface_language, hsk_level)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE
         SET interface_language = EXCLUDED.interface_language, hsk_level = EXCLUDED.hsk_level, updated_at = now()`,
        [user.id, locale, level],
      );
    } else {
      const jar = await cookies();
      const options = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };
      jar.set("zhb_locale", locale, options);
      jar.set("zhb_hsk", level, options);
    }
  } catch {
    redirect("/settings?error=save");
  }

  redirect("/");
}
