import type { Localized } from "./content";

export const hsk3 = {
  title: ["看菜单、确认总价", "Reading the menu and checking the total", "Consulter le menu et vérifier le total", "Читаем меню и уточняем сумму", "قراءة القائمة والتأكد من المجموع", "Leer el menú y confirmar el total"] as Localized,
  dialogue: "3/dialogue",
  grammar: ["「一＋量词＋名词」，例如一碗面条儿、一杯茶。", "Use one + measure word + noun, as in 一碗面条儿 and 一杯茶.", "Utilisez 一 + classificateur + nom, comme 一碗面条儿 ou 一杯茶.", "Порядок: 一 + счётное слово + существительное, например 一碗面条儿.", "تأتي 一 ثم كلمة القياس ثم الاسم، مثل 一碗面条儿 و一杯茶.", "Usa 一 + clasificador + sustantivo, como 一碗面条儿 o 一杯茶."] as Localized,
  words: [
    { serial: 545, text: "菜单", pinyin: "càidān", example: 0, meaning: ["菜单", "menu", "menu", "меню", "قائمة الطعام", "menú"] as Localized },
    { serial: 869, text: "碗", pinyin: "wǎn", example: 2, meaning: ["碗；一碗", "bowl; a bowl of", "bol ; un bol de", "миска; миска чего-либо", "وعاء؛ وعاء من", "cuenco; un cuenco de"] as Localized },
    { serial: 923, text: "一共", pinyin: "yígòng", example: 4, meaning: ["总共", "in total", "au total", "всего", "في المجموع", "en total"] as Localized },
  ],
  phrases: [
    { text: "一碗面条儿", pinyin: "yì wǎn miàntiáor", audio: undefined, example: 2, translation: ["一碗面条", "a bowl of noodles", "un bol de nouilles", "миска лапши", "وعاء من المعكرونة", "un cuenco de fideos"] as Localized },
    { text: "一共多少钱？", pinyin: "Yígòng duōshao qián?", audio: "3/price", example: 3, translation: ["总共多少钱？", "How much is it in total?", "Combien ça fait au total ?", "Сколько всего?", "كم المجموع؟", "¿Cuánto cuesta en total?"] as Localized },
  ],
  lines: [
    { text: "你好，请给我看一下菜单。", pinyin: "Nǐ hǎo, qǐng gěi wǒ kàn yíxià càidān.", audio: "pilot-hsk3/line-1", translation: ["你好，请给我看一下菜单。", "Hello, could I see the menu?", "Bonjour, puis-je voir le menu ?", "Здравствуйте, можно посмотреть меню?", "مرحبًا، هل يمكنني رؤية القائمة؟", "Hola, ¿puedo ver el menú?"] },
    { text: "好的。你想吃什么？", pinyin: "Hǎo de. Nǐ xiǎng chī shénme?", audio: "pilot-hsk3/line-2", translation: ["好的。你想吃什么？", "Sure. What would you like to eat?", "Bien sûr. Que voulez-vous manger ?", "Конечно. Что хотите съесть?", "بالتأكيد. ماذا تريد أن تأكل؟", "Claro. ¿Qué quieres comer?"] },
    { text: "我要一碗面条儿，还要一杯茶。一共多少钱？", pinyin: "Wǒ yào yì wǎn miàntiáor, hái yào yì bēi chá. Yígòng duōshao qián?", audio: "pilot-hsk3/line-3", translation: ["我要一碗面条儿，还要一杯茶。一共多少钱？", "I’d like a bowl of noodles and a cup of tea. How much is it in total?", "Je voudrais un bol de nouilles et une tasse de thé. Combien ça fait ?", "Мне миску лапши и чашку чая. Сколько всего?", "أريد وعاءً من المعكرونة وكوبًا من الشاي. كم المجموع؟", "Quiero un cuenco de fideos y una taza de té. ¿Cuánto cuesta en total?"] },
    { text: "面条儿是十八元，茶是七元，一共二十五元。", pinyin: "Miàntiáor shì shíbā yuán, chá shì qī yuán, yígòng èrshíwǔ yuán.", audio: "pilot-hsk3/line-4", translation: ["面条儿是十八元，茶是七元，一共二十五元。", "The noodles are 18 yuan and the tea is 7 yuan. It’s 25 yuan in total.", "Les nouilles coûtent 18 yuans et le thé 7, soit 25 yuans.", "Лапша стоит 18 юаней, чай — 7. Всего 25 юаней.", "المعكرونة بـ18 يوانًا والشاي بـ7. المجموع 25 يوانًا.", "Los fideos cuestan 18 yuanes y el té 7. En total son 25 yuanes."] },
    { text: "一共多少钱？", pinyin: "Yígòng duōshao qián?", audio: "3/price", translation: ["一共多少钱？", "How much is it in total?", "Combien ça fait au total ?", "Сколько всего?", "كم المجموع؟", "¿Cuánto cuesta en total?"] },
  ] satisfies { text: string; pinyin: string; audio: string; translation: Localized }[],
};
