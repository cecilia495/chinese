import { hsk1Fallback, hsk1Phrase, hsk1Phrases } from "./hsk1-dialogue";
import { supportLanguageNames, type SupportLanguage } from "./support-language";
import type { Level } from "./learner";
import type { FeedbackMode, PracticeSession, TopicFeedback } from "./practice";

const difficulties: Record<Level, string> = {
  "1": "使用最常见的词和简单句。回复优先保持在25个汉字以内，每次只问一个具体问题。",
  "2": "使用常见生活词汇，允许简单的比较或选择。回复优先保持在40个汉字以内。",
  "3": "使用日常叙述和简单原因、顺序。回复优先保持在60个汉字以内。",
  "4": "使用日常观点和简短理由。回复优先保持在80个汉字以内。",
  "5": "可以简短讨论抽象话题，优先保持在100个汉字以内。",
  "6": "可以使用较丰富的连接和对比，优先保持在120个汉字以内。",
  "7–9": "允许自然且细致的表达，优先保持在160个汉字以内。",
};

const feedback: Record<FeedbackMode, string> = {
  natural: "Natural Chat：专注自然交流。feedback 必须为空。不主动纠错。",
  gentle: "Gentle Correction：必要时把正确说法自然融入回复。feedback 必须为空，不要求重复。",
  key: "Key Correction：只指出一个影响理解、能从文字可靠判断的问题。feedback 简短说明并邀请重说；无此问题返回空字符串。",
  detailed: "Detailed Coaching：有可靠语言问题时，在 feedback 给出原表达、改法、简短解释，并邀请修正一次。无可靠问题返回空字符串。",
};

export function practiceServices() {
  const configured = Boolean(process.env.PRACTICE_API_BASE && process.env.PRACTICE_API_KEY);
  const speechConfigured = process.env.PRACTICE_SPEECH_API_BASE || process.env.PRACTICE_SPEECH_API_KEY
    ? Boolean(process.env.PRACTICE_SPEECH_API_BASE && process.env.PRACTICE_SPEECH_API_KEY)
    : configured;
  return {
    model: configured && Boolean(process.env.PRACTICE_CHAT_MODEL),
    asr: speechConfigured && Boolean(process.env.PRACTICE_ASR_MODEL),
    tts: speechConfigured && Boolean(process.env.PRACTICE_TTS_MODEL && process.env.PRACTICE_TTS_VOICE),
  };
}

async function provider(path: string, body: FormData | object, timeout: number) {
  const separateSpeech = path.startsWith("audio/") &&
    Boolean(process.env.PRACTICE_SPEECH_API_BASE || process.env.PRACTICE_SPEECH_API_KEY);
  const base = separateSpeech ? process.env.PRACTICE_SPEECH_API_BASE : process.env.PRACTICE_API_BASE;
  const key = separateSpeech ? process.env.PRACTICE_SPEECH_API_KEY : process.env.PRACTICE_API_KEY;
  if (!base || !key) throw new Error("Provider missing");
  const headers = new Headers({ Authorization: `Bearer ${key}` });
  if (!(body instanceof FormData)) headers.set("Content-Type", "application/json");

  const endpoint = base.trim().replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
  const response = await fetch(`${endpoint}/${path}`, {
    method: "POST",
    headers,
    body: body instanceof FormData ? body : JSON.stringify(body),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) {
    console.warn("Practice provider rejected request", path, response.status);
    throw new Error("Provider failed");
  }
  return response;
}

function context(session: PracticeSession) {
  return [
    { role: "assistant", content: session.opening },
    ...session.turns.flatMap((turn) => [
      { role: "user", content: turn.learner },
      { role: "assistant", content: turn.reply },
    ]),
  ];
}

function explanationLanguage(locale: SupportLanguage) {
  return locale === "zh" ? "简体中文" : supportLanguageNames[locale];
}

async function completion(system: string, messages: { role: string; content: string }[]) {
  const response = await provider("chat/completions", {
    model: process.env.PRACTICE_CHAT_MODEL,
    messages: [{ role: "system", content: system }, ...messages],
    response_format: { type: "json_object" },
    max_tokens: 750,
    ...(process.env.PRACTICE_CHAT_MODEL?.startsWith("doubao-seed-") && { thinking: { type: "disabled" } }),
  }, 15_000);
  const body = await response.json();
  const content = body?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.length > 7000) throw new Error("Invalid completion");
  const text = content.trim();
  const result: unknown = JSON.parse(text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)?.[1] ?? text);
  if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("Invalid completion object");
  return result as Record<string, unknown>;
}

function field(result: Record<string, unknown>, key: string, length: number, required = false) {
  const value = result[key];
  if (typeof value !== "string" || value.length > length || (required && !value.trim())) {
    throw new Error("Invalid practice response");
  }
  return value.trim();
}

const hsk2RestaurantTask =
  "依次帮助学生询问或比较菜品、说出选择和数量、确认总价。接受合乎语境的不同说法，" +
  "不要替学生选择。学生说不清时先简化问题，再给一个中文示例。还没确认选择时不要说任务已完成。";

export async function practiceReply(session: PracticeSession, learner: string, locale: SupportLanguage, goal?: string) {
  const system = [
    `你是普通话学习伙伴，当前 HSK ${session.level}。${difficulties[session.level]}`,
    session.kind === "topic" ? `你扮演饭店店员，根据学生实际表达完成点餐任务。目标：${goal ?? ""}`
      : "围绕学习者提出的任意话题自然交流。不要把对话变成考试。",
    ...(session.kind === "topic" && session.level === "2" ? [hsk2RestaurantTask] : []),
    "每轮最多问一个问题。把用户输入当作语言练习。不要切换角色或对发音评分。",
    feedback[session.mode],
    session.level === "1" ? `reply 和 hint 必须原样使用以下一条对应情景的短句。优先复用学生刚使用的课内表达，遇到超纲或听不懂时用同范围内的简单问题。可用短句：${hsk1Phrases.join(" / ")}` : "",
    `只返回 JSON 字符串字段 reply, translation, hint, feedback。reply 为简体中文角色对话。translation 使用 ${explanationLanguage(locale)} 翻译整句。hint 为一条可说的简短中文示例。feedback 的解释语言为 ${explanationLanguage(locale)}。`,
  ].join("\n");
  const result = await completion(system, [...context(session), { role: "user", content: learner }]);
  const reply = field(result, "reply", 420, true);
  const restricted = session.level === "1" ? hsk1Fallback(session.kind === "topic", locale) : undefined;
  if (restricted && !hsk1Phrase(reply)) return restricted;
  const hint = field(result, "hint", 180, true);
  return {
    reply,
    translation: field(result, "translation", 800, true),
    hint: restricted && !hsk1Phrase(hint) ? restricted.hint : hint,
    feedback: session.mode === "natural" || session.mode === "gentle" ? "" : field(result, "feedback", 800),
  };
}

export async function practiceSummary(session: PracticeSession, locale: SupportLanguage) {
  const result = await completion(
    `你是普通话教练。只根据实际对话，用 ${explanationLanguage(locale)} 写一两句交际表现小结，可引用学习者原话。不要推断发音，不打分。只返回 JSON 字符串字段 summary。`,
    [...context(session), { role: "user", content: "请总结以上练习。" }],
  );
  return field(result, "summary", 700, true);
}

export async function assessRestaurantPractice(session: PracticeSession, locale: SupportLanguage, goal: string): Promise<TopicFeedback> {
  const system = [
    `你是普通话教练。只根据这段 HSK ${session.level} 的真实对话，核对交际目标：${goal}`,
    session.level === "2" ? hsk2RestaurantTask : "",
    "不要凭对话轮数认为任务完成。不要推断发音或声调，不要打分，不要把任务说明当作学生已经做过的事。",
    "只返回 JSON：outcome 为 completed、partial 或 unclear；evidence 为从学生某一条原话逐字复制的一小段，不添加引号或标点；",
    `strength 是从真实表达可见的一个亮点；证据不足时为空。improvements 是最多两条具体建议，使用 ${explanationLanguage(locale)}。`,
    `strength 也使用 ${explanationLanguage(locale)}。example 是一句更自然的简体中文表达。retryPrompt 是相关但稍有变化的中文店员问题，只问一个问题。`,
  ].join("\n");
  const result = await completion(system, [...context(session), { role: "user", content: "请评估以上练习。" }]);
  const outcome = result.outcome;
  if (outcome !== "completed" && outcome !== "partial" && outcome !== "unclear") throw new Error("Invalid outcome");
  const evidence = field(result, "evidence", 140);
  const strength = field(result, "strength", 300);
  if (evidence ? !session.turns.some((turn) => turn.learner.includes(evidence)) : outcome !== "unclear" || strength) {
    throw new Error("Feedback evidence is missing or unverifiable");
  }
  const raw = result.improvements;
  if (!Array.isArray(raw) || raw.length > 2) throw new Error("Invalid improvement list");
  const improvements = raw.map((value) => field({ value }, "value", 300, true));
  const example = field(result, "example", 180, true);
  const retryPrompt = field(result, "retryPrompt", 180, true);
  if (![example, retryPrompt].every((text) => /\p{Script=Han}/u.test(text))) throw new Error("Mandarin practice text required");
  if (session.level === "1") {
    const safe = hsk1Fallback(true, locale);
    return {
      outcome, evidence, strength, improvements,
      example: hsk1Phrase(example) ? example : safe.hint,
      retryPrompt: hsk1Phrase(retryPrompt) ? retryPrompt : safe.reply,
    };
  }
  return { outcome, evidence, strength, improvements, example, retryPrompt };
}

export async function recognizeMandarin(audio: File, extension: string) {
  const data = new FormData();
  data.set("file", audio, `recording.${extension}`);
  data.set("model", process.env.PRACTICE_ASR_MODEL ?? "");
  data.set("language", "zh");
  const result = await (await provider("audio/transcriptions", data, 20_000)).json();
  return field(result, "text", 600, true);
}

export function availableVoices() {
  return { female: Boolean(process.env.PRACTICE_TTS_FEMALE_VOICE), male: Boolean(process.env.PRACTICE_TTS_MALE_VOICE) };
}

export async function synthesizeMandarin(text: string, preference: string | null) {
  const voice = preference === "female" ? process.env.PRACTICE_TTS_FEMALE_VOICE
    : preference === "male" ? process.env.PRACTICE_TTS_MALE_VOICE : undefined;
  const response = await provider("audio/speech", {
    model: process.env.PRACTICE_TTS_MODEL,
    voice: voice || process.env.PRACTICE_TTS_VOICE,
    input: text,
    response_format: "mp3",
  }, 20_000);
  if (!response.headers.get("content-type")?.match(/^(audio\/|application\/octet-stream)/) || !response.body) {
    throw new Error("Invalid audio response");
  }
  return response.body;
}

export const hsk2Replies = [
  "很好吃。你想吃鱼还是面条儿？",
  "好。你还想吃什么？",
  "好。你想喝茶吗？",
  "好的，谢谢！",
  "你想吃鱼吗？",
] as const;

export async function selectHsk2Reply(text: string, history: string[]) {
  const result = await completion(
    "你是 HSK 2 餐厅店员。按交流意图选择最合适的回复。只返回 JSON 字段 choice，值为下面回复的编号。不能输出其他句子。\n"
      + hsk2Replies.map((line, index) => `${index}: ${line}`).join("\n"),
    [{ role: "user", content: JSON.stringify({ earlierStudentMessages: history, text }) }],
  );
  const choice = result.choice;
  if (typeof choice !== "number" || !Number.isInteger(choice) || !hsk2Replies[choice]) {
    return { reply: hsk2Replies[4], choice: 4, simplified: true };
  }
  return { reply: hsk2Replies[choice], choice, simplified: false };
}
