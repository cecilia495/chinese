export const supportLanguages = ["zh", "en", "fr", "ru", "ar", "es"] as const;
export type SupportLanguage = (typeof supportLanguages)[number];
export const supportLanguageNames: Record<SupportLanguage, string> = {
  zh: "中文", en: "English", fr: "Français", ru: "Русский", ar: "العربية", es: "Español",
};

export function isSupportLanguage(value: unknown): value is SupportLanguage {
  return supportLanguages.some((language) => language === value);
}
