"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isLevel, isLocale } from "@/lib/learner";

export async function savePreferences(form: FormData) {
  const locale = form.get("locale");
  const level = form.get("level");
  const jar = await cookies();
  const options = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };

  if (isLocale(locale)) jar.set("zhb_locale", locale, options);
  if (isLevel(level)) jar.set("zhb_hsk", level, options);
  redirect("/");
}
