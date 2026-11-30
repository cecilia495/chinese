import { readFileSync, writeFileSync } from "node:fs";

const directory = new URL("../content/hsk3-config/", import.meta.url);
const load = (name) => JSON.parse(readFileSync(new URL(name, directory), "utf8"));
const curriculum = load("curriculum.json");
const level = Number(process.argv.find((arg) => /^--level=[1-3]$/.test(arg))?.slice(8) ?? 1);
const syllabus = load("official_vocab.json").filter((word) => parseInt(word.official_level, 10) === level);
const sources = load("beginner_source.json");

// Candidate associations for editorial review. Source-unit order is retained.
const unitTopics = [
  "relations", "relations", "shopping", "identity", "family", "routine", "education", "leisure",
  "education", "education", "housing", "housing", "health", "nature", "routine", "food",
  "shopping", "food", "education", "education", "culture", "identity", "housing", "shopping",
  "health", "leisure", "leisure", "nature", "travel", "travel", "travel", "travel",
  "relations", "education", "education", "career", "routine", "routine", "relations", "education",
];
const languages = ["en", "fr", "ru", "ar", "es"];
const normalize = (pinyin) => pinyin.normalize("NFC").replace(/\s+/gu, "").toLowerCase();
const ids = new Set();
const pattern = /^\d+\s{2,}(.+?)\s{2,}(.+?)\s+\[([^\]]+)\]\s*$/gmu;
const homographs = new Map([
  ["本|mw.", "本1"], ["点|mw.", "点1"], ["和|prep./conj.", "和1"],
  ["会|modal v.", "会1"], ["两|num.", "两1"], ["喂|int.", "喂1"],
]);
const spellingVariants = new Map([["小朋友|xiǎopéngyou", "xiǎopéngyǒu"]]);
const textsPerUnit = [];
const units = sources.map((source) => {
  const groups = [];
  const texts = [];
  source.blocks.forEach((block, blockIndex) => {
    if (block.type === "paragraph" && block.text.startsWith("【课文 Text】")) {
      const lines = [];
      for (const following of source.blocks.slice(blockIndex + 1)) {
        if (following.type !== "paragraph" || /^(?:【|\d+\s+.*·|附录)/u.test(following.text)) break;
        if (following.text.trim()) lines.push(following.text.trim());
      }
      if (lines.length) texts.push({ block: blockIndex + 1, title: block.text.replace("【课文 Text】", ""), lines });
    }
    if (block.type !== "table") return;
    block.rows.forEach(([entries, annotations], rowIndex) => {
      const matches = [...entries.matchAll(pattern)];
      const words = matches.flatMap((match, i) => {
        const written = homographs.get(`${match[1]}|${match[3]}`) ?? match[1];
        const spellings = written.match(/[^（）／]+/gu);
        const readings = match[2].split(/\s+\/\s+/u).map((part) => normalize(part.replace(/\[[^\]]+\]/gu, "")));
        if (spellings.length !== readings.length) return [];
        const candidates = syllabus.filter((entry) =>
          spellings.some((spelling, index) => entry.word === spelling && normalize(entry.pinyin) === (spellingVariants.get(`${spelling}|${readings[index]}`) ?? readings[index])),
        );
        if (!candidates.length) return [];
        const translationLine = entries.slice(match.index + match[0].length, matches[i + 1]?.index).trim().split("\n")[0];
        const parts = translationLine.split("｜").map((part) => part.trim());
        const translations = parts.length === languages.length && parts.every(Boolean)
          ? Object.fromEntries(languages.map((lang, index) => [lang, parts[index]])) : null;
        return candidates.map((official) => {
          const firstCandidate = !ids.has(official.id);
          ids.add(official.id);
          return { ...official, firstCandidate, translations, sharedGloss: spellings.length > 1 };
        });
      });
      if (!words.length) return;
      const collocations = annotations.match(/【搭配 Collocations】\s*([^\n【]+)/u)?.[1].trim().split("、") ?? [];
      const examples = annotations.match(/【例句 Examples】\s*([^【]+)/u)?.[1].trim().match(/[^。！？\n]+[。！？]?/gu)?.map((line) => line.trim()).filter(Boolean) ?? [];
      groups.push({ block: blockIndex + 1, row: rowIndex + 1, words, collocations, examples, original: [entries, annotations] });
    });
  });
  if (level !== 1 && !groups.length) texts.length = 0;
  if (texts.length) textsPerUnit.push(source.unit);
  const family = unitTopics[source.unit - 1];
  const topicId = `L${level}-${level === 2 && family === "culture" ? "family" : family}`;
  return { unit: source.unit, title: source.title, topicId, groups, texts };
});
const topics = curriculum.topics.filter((topic) => topic.level === level).map(({ id, title_zh }) => ({
  id, title: title_zh, units: units.filter((unit) => unit.topicId === id).filter((unit) => level === 1 || unit.groups.length).map((unit) => unit.unit),
}));
if (units.some((unit) => !topics.some((topic) => topic.id === unit.topicId))) {
  throw new Error("Source units and HSK1 topics do not match");
}

const groups = units.flatMap((unit) => unit.groups);
const words = groups.flatMap((group) => group.words);
const result = {
  summary: {
    topics: topics.length,
    sourceUnits: units.length,
    officialWords: syllabus.length,
    matchedOfficialWords: ids.size,
    wordsWithFiveSourceGlosses: new Set(words.filter((word) => word.translations).map((word) => word.id)).size,
    collocationOccurrences: groups.reduce((total, group) => total + group.collocations.length, 0),
    exampleOccurrences: groups.reduce((total, group) => total + group.examples.length, 0),
    sourceTexts: units.flatMap((unit) => unit.texts).length,
    unitsWithSourceTexts: textsPerUnit.length,
  },
  unresolvedWords: syllabus.filter((word) => !ids.has(word.id)),
  topics,
  units,
};
const output = new URL(`hsk${level}-materials.json`, directory);
const json = JSON.stringify(result) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf8") !== json) throw new Error("Review materials are stale");
} else {
  writeFileSync(output, json);
}
console.log(result.summary);
