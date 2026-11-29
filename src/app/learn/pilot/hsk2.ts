import type { Localized } from "./content";

export const hsk2 = {
  level: 2,
  topic: "L2-food",
  title: ["餐厅点餐", "Ordering at a restaurant", "Commander au restaurant", "Заказываем в ресторане", "الطلب في المطعم", "Pedir en un restaurante"] as Localized,
  dialogue: "2/dialogue",
  words: [
    { serial: 125, text: "米饭", pinyin: "mǐfàn", audio: "pilot/word-rice", example: 2, meaning: ["煮熟的米", "cooked rice", "riz cuit", "варёный рис", "أرز مطبوخ", "arroz cocido"], review: true },
    { serial: 127, text: "面条儿", pinyin: "miàntiáor", audio: "pilot/word-noodles", example: 1, meaning: ["面条", "noodles", "nouilles", "лапша", "معكرونة", "fideos"], review: true },
    { serial: 483, text: "鱼", pinyin: "yú", example: 0, meaning: ["鱼", "fish", "poisson", "рыба", "سمك", "pescado"] },
    { serial: 352, text: "还是", pinyin: "háishi", audio: "pilot-hsk2/choice", example: 1, meaning: ["表示选择", "or (in a question)", "ou (dans une question)", "или (в вопросе)", "أم (في السؤال)", "o (en una pregunta)"] },
  ],
  phrases: [
    { text: "吃鱼", pinyin: "chī yú", audio: "pilot-hsk2/eat-fish", example: 2, translation: ["吃鱼", "eat fish", "manger du poisson", "есть рыбу", "يأكل السمك", "comer pescado"] },
    { text: "想吃米饭", pinyin: "xiǎng chī mǐfàn", audio: "pilot-hsk2/want-rice", example: 2, translation: ["想吃米饭", "want to eat rice", "vouloir manger du riz", "хотеть риса", "يريد أن يأكل الأرز", "querer comer arroz"] },
  ],
  lines: [
    { text: "你好，今天的鱼好吃吗？", pinyin: "Nǐ hǎo, jīntiān de yú hǎochī ma?", audio: "pilot-hsk2/line-1", translation: ["你好，今天的鱼好吃吗？", "Hello! Is today’s fish good?", "Bonjour ! Le poisson du jour est-il bon ?", "Здравствуйте! Сегодня рыба вкусная?", "مرحبًا! هل سمك اليوم لذيذ؟", "¡Hola! ¿Está rico el pescado de hoy?"] },
    { text: "很好吃。你想吃鱼还是面条儿？", pinyin: "Hěn hǎochī. Nǐ xiǎng chī yú háishi miàntiáor?", audio: "pilot-hsk2/line-2", translation: ["很好吃。你想吃鱼还是面条儿？", "It’s very good. Would you like fish or noodles?", "Il est délicieux. Vous voulez du poisson ou des nouilles ?", "Очень вкусная. Хотите рыбу или лапшу?", "إنه لذيذ جدًا. أتحب أن تأكل السمك أم المعكرونة؟", "Está muy rico. ¿Quiere pescado o fideos?"] },
    { text: "我想吃鱼，还想吃米饭。", pinyin: "Wǒ xiǎng chī yú, hái xiǎng chī mǐfàn.", audio: "pilot-hsk2/line-3", translation: ["我想吃鱼，还想吃米饭。", "I’d like fish and some rice too.", "Je voudrais du poisson et aussi du riz.", "Я хочу рыбу и ещё рис.", "أريد السمك وأريد أيضًا بعض الأرز.", "Quiero pescado y también arroz."] },
    { text: "好的，鱼和米饭。", pinyin: "Hǎo de, yú hé mǐfàn.", audio: "pilot-hsk2/line-4", translation: ["好的，鱼和米饭。", "Okay, fish and rice.", "D’accord, du poisson et du riz.", "Хорошо, рыба и рис.", "حسنًا، سمك وأرز.", "De acuerdo, pescado y arroz."] },
  ],
  grammar: ["「A 还是 B？」用来问对方选哪一个。", "Use A 还是 B? to ask someone to choose.", "A 还是 B ? sert à demander de choisir.", "A 还是 B? — вопрос с выбором.", "يُستخدم A 还是 B؟ للسؤال عن الاختيار.", "Usa A 还是 B? para pedir que elijan."],
} satisfies {
  level: number; topic: string; title: Localized; dialogue: string; grammar: Localized;
  words: { serial: number; text: string; pinyin: string; audio?: string; example: number; meaning: Localized; review?: boolean }[];
  phrases: { text: string; pinyin: string; audio: string; example: number; translation: Localized }[];
  lines: { text: string; pinyin: string; audio: string; translation: Localized }[];
};
