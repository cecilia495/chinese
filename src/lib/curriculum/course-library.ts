import { createHash } from "node:crypto";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import type { LessonView } from "@/app/learn/pilot/pilot-lesson";
import type { Localized } from "@/app/learn/pilot/content";
import { getDatabase } from "@/lib/db";
import config from "../../../content/hsk3-config/curriculum.json";
import vocabulary from "../../../content/hsk3-config/official_vocab.json";

export type Course = { id: string; topic: string; level: number; lesson: LessonView };

const topics = new Map(config.topics.map((topic) => [topic.id, topic.level]));
const words = new Map(vocabulary.map((word) => [word.id, word]));
const slug = /^[a-zA-Z0-9-]{1,64}$/;
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= 1600;
const localized = (value: unknown): value is Localized =>
  Array.isArray(value) && value.length === 6 && value.every(text);
const list = (value: unknown): value is unknown[] => Array.isArray(value) && value.length > 0 && value.length <= 160;
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const audio = (value: unknown): value is string =>
  typeof value === "string" && /^\/audio\/(?:[\w-]+\/)*[\w-]+\.mp3$/.test(value);

export async function checkCourse(value: unknown) {
  if (!object(value) || typeof value.id !== "string" || !slug.test(value.id) || typeof value.topic !== "string"
    || !topics.has(value.topic) || topics.get(value.topic) !== value.level || !object(value.lesson)) throw new Error("course");
  const lesson = value.lesson;
  if (!localized(lesson.title) || !localized(lesson.grammar) || !list(lesson.words)
    || !list(lesson.phrases) || !list(lesson.lines) || !Number.isInteger(lesson.passageLength)
    || Number(lesson.passageLength) < 1 || Number(lesson.passageLength) > lesson.lines.length) throw new Error("lesson");
  const lineCount = lesson.lines.length;
  const example = (index: unknown) => Number.isInteger(index) && Number(index) >= 0 && Number(index) < lineCount;
  const serials = new Set<number>();
  const clips = new Map<string, string>();
  function clip(path: unknown, spoken: string) {
    if (!audio(path) || (clips.has(path) && clips.get(path) !== spoken)) throw new Error("audio");
    clips.set(path, spoken);
  }
  for (const line of lesson.lines) {
    if (!object(line) || !text(line.text) || !text(line.pinyin) || !localized(line.translation)) throw new Error("line");
    clip(line.audio, line.text);
  }
  for (const phrase of lesson.phrases) {
    if (!object(phrase) || !text(phrase.text) || !text(phrase.pinyin) || !localized(phrase.translation)
      || !example(phrase.example)) throw new Error("phrase");
    clip(phrase.audio, phrase.text);
  }
  for (const word of lesson.words) {
    if (!object(word) || typeof word.serial !== "number" || !text(word.text) || !localized(word.meaning)
      || !example(word.example) || typeof word.review !== "boolean") throw new Error("word");
    const entry = words.get(word.serial);
    const initialLevel = entry && parseInt(entry.official_level, 10);
    if (!entry || !initialLevel || initialLevel > Number(value.level) || (!word.review && initialLevel !== Number(value.level)
      && entry.official_level !== "7-9") || entry.word.replace(/\d+$/, "") !== word.text || entry.pinyin !== word.pinyin
      || serials.has(word.serial)) throw new Error("word-level");
    serials.add(word.serial);
    clip(word.audio, word.text);
  }
  if (lesson.dialogue !== undefined) clip(lesson.dialogue, lesson.lines.slice(0, Number(lesson.passageLength))
    .map((line) => (line as { text: string }).text).join(""));
  for (const path of clips.keys()) {
    const file = await stat(join(process.cwd(), "public", path.slice(1)));
    if (!file.isFile() || file.size === 0) throw new Error("audio-file");
  }
  const revision = createHash("sha256").update(JSON.stringify(value)).digest("hex");
  return { course: value as Course, revision };
}

export async function publicCourses(level?: number) {
  const db = getDatabase();
  if (!db) return [];
  const { rows } = await db.query<{ id: string; topic: string; title: Localized }>(
    `SELECT d.lesson_id AS id, d.topic_id AS topic, d.content->'lesson'->'title' AS title
     FROM curriculum_lesson_releases p JOIN curriculum_lesson_revisions d USING (lesson_id, revision)
     WHERE ($1::smallint IS NULL OR d.level = $1) ORDER BY d.lesson_id`, [level ?? null],
  );
  return rows;
}
