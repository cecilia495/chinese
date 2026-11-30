import type { SupportLanguage } from "./support-language";

// Published HSK 1 models can choose a phrase, but must not extend this set.
export const hsk1Phrases = [
  "你好！", "你好！你今天好吗？", "你好吗？", "我很好。你呢？", "你叫什么名字？",
  "你喜欢什么？", "你喜欢喝茶吗？", "你喜欢吃米饭吗？", "你想吃什么？",
  "你想喝什么？", "你想吃米饭吗？", "你想吃面条儿吗？", "你想喝茶吗？",
  "好，你想喝什么？", "好。", "好的，谢谢！", "谢谢！", "再见！",
  "我想吃米饭。", "我想吃面条儿。", "我想喝茶。", "我很好。", "我喜欢喝茶。",
] as const;

const fallback = {
  zh: ["你想吃什么？", "你喜欢什么？"], en: ["What would you like to eat?", "What do you like?"],
  fr: ["Qu’aimeriez-vous manger ?", "Qu’est-ce que vous aimez ?"],
  ru: ["Что вы хотите съесть?", "Что вам нравится?"],
  ar: ["ماذا تود أن تأكل؟", "ما الذي تحبه؟"],
  es: ["¿Qué te gustaría comer?", "¿Qué te gusta?"],
} satisfies Record<SupportLanguage, readonly [string, string]>;

export function hsk1Phrase(value: string) {
  return hsk1Phrases.some((phrase) => phrase === value.trim());
}

export function hsk1Fallback(topic: boolean, language: SupportLanguage) {
  return {
    reply: topic ? "你想吃什么？" : "你喜欢什么？",
    translation: fallback[language][topic ? 0 : 1],
    hint: topic ? "我想吃米饭。" : "我喜欢喝茶。",
    feedback: "",
  };
}
