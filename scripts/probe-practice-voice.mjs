import { readFile } from "node:fs/promises";
import { loadOperationsEnv } from "./operations-env.mjs";

loadOperationsEnv();

async function probe() {
  const [recording, expectedPhrase] = process.argv.slice(2);
  if (!recording || !expectedPhrase) {
    throw new Error("Usage: node scripts/probe-practice-voice.mjs <mandarin.mp3> <expected Chinese phrase>");
  }
  const { PRACTICE_API_BASE: base, PRACTICE_API_KEY: key, PRACTICE_ASR_MODEL: asr,
    PRACTICE_CHAT_MODEL: chat, PRACTICE_TTS_MODEL: tts, PRACTICE_TTS_VOICE: voice } = process.env;
  if (!base || !key || !asr || !chat || !tts || !voice) {
    throw new Error("Practice provider configuration is incomplete. Run deploy:check with --require-voice.");
  }
  const url = new URL(base);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error("A clean HTTPS provider URL is required.");
  }

  async function request(path, body) {
    const headers = new Headers({ Authorization: `Bearer ${key}` });
    if (!(body instanceof FormData)) headers.set("Content-Type", "application/json");
    let response;
    try {
      response = await fetch(`${base.replace(/\/+$/, "")}/${path}`, {
        method: "POST", headers, redirect: "error", signal: AbortSignal.timeout(20000),
        body: body instanceof FormData ? body : JSON.stringify(body),
      });
    } catch {
      throw new Error(`${path}: network or timeout error.`);
    }
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}.`);
    return response;
  }

  const input = await readFile(recording);
  if (!input.length || input.length > 4 * 1024 * 1024) throw new Error("Use a nonempty MP3 up to 4 MiB.");
  const form = new FormData();
  form.set("file", new Blob([input], { type: "audio/mpeg" }), "sample.mp3");
  form.set("model", asr);
  form.set("language", "zh");
  const transcript = await (await request("audio/transcriptions", form)).json();
  if (typeof transcript.text !== "string" || !transcript.text.includes(expectedPhrase)) {
    throw new Error("ASR did not return the expected Mandarin phrase.");
  }
  console.log("ASR returned the expected phrase.");

  const messages = [{ role: "system", content: "你是店员，使用适合 HSK 2 的简短中文。每轮问一个问题。只返回含 reply 字段的 JSON。" }];
  const learners = [transcript.text, "我要两份，请问一共多少钱？"];
  let reply;
  for (const learner of learners) {
    messages.push({ role: "user", content: learner });
    const result = await (await request("chat/completions", {
      model: chat, messages, response_format: { type: "json_object" }, max_tokens: 500,
    })).json();
    try {
      reply = JSON.parse(result.choices[0].message.content).reply;
    } catch {
      throw new Error("Chat did not return the expected JSON structure.");
    }
    if (typeof reply !== "string" || !/\p{Script=Han}/u.test(reply)) {
      throw new Error("Chat did not return a Mandarin reply.");
    }
    messages.push({ role: "assistant", content: reply });
  }
  console.log("Two chat turns returned Mandarin JSON replies.");

  const audio = await request("audio/speech", { model: tts, voice, input: reply, response_format: "mp3" });
  const bytes = new Uint8Array(await audio.arrayBuffer());
  const id3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  const frame = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  if (!/^(audio\/|application\/octet-stream)/.test(audio.headers.get("content-type") ?? "")
      || bytes.length < 128 || !(id3 || frame)) {
    throw new Error("TTS did not return an MP3 payload.");
  }
  console.log("TTS returned an MP3 payload. Browser playback and language quality require separate verification.");
}

probe().catch((error) => {
  // Only controlled messages are emitted; provider payloads may include sensitive data.
  console.error(error.constructor === Error ? error.message : "Invalid provider response or unreadable input.");
  process.exitCode = 1;
});
