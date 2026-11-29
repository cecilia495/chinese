import { authorizePractice, boundedPracticeBody, practiceFailure as fail, readPracticeJson } from "@/lib/practice-request";
import { maxAudioBytes } from "@/lib/practice";
import { hsk2Replies, practiceServices, recognizeMandarin, selectHsk2Reply, synthesizeMandarin } from "@/lib/practice-provider";
import { consumeQuota } from "@/lib/practice-store";

export const runtime = "nodejs";
export const maxDuration = 30;

const audioTypes = new Map([["audio/webm", "webm"], ["audio/ogg", "ogg"], ["audio/mp4", "m4a"], ["audio/wav", "wav"]]);

export async function POST(request: Request) {
  try {
    const access = await authorizePractice(request);
    if (access.error) return access.error;
    const { database, user } = access;
    const services = practiceServices();

    if (request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
      if (!services.asr) return fail(503);
      const body = boundedPracticeBody(request, maxAudioBytes + 2048);
      if (!body) return fail(413);
      const audio = (await body.formData().catch(() => null))?.get("audio");
      if (!(audio instanceof File) || !audio.size || audio.size > maxAudioBytes) return fail(400);
      const extension = audioTypes.get(audio.type.split(";")[0].toLowerCase());
      if (!extension) return fail(415);
      if (!await consumeQuota(database, user.id, "asr")) return fail(429);
      return Response.json({ text: await recognizeMandarin(audio, extension) }, { headers: { "Cache-Control": "no-store" } });
    }

    const input = await readPracticeJson(request);
    if (input?.action === "speak") {
      const id = input.choice;
      if (typeof id !== "number" || !Number.isInteger(id) || !hsk2Replies[id]) return fail(400);
      if (!services.tts) return fail(503);
      if (!await consumeQuota(database, user.id, "tts")) return fail(429);
      return new Response(await synthesizeMandarin(hsk2Replies[id], "male"), {
        headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
      });
    }

    const text = typeof input?.text === "string" ? input.text.trim() : "";
    if (!text || text.length > 150 || !Array.isArray(input?.history) || input.history.length > 4
      || !input.history.every((item) => typeof item === "string" && item.length <= 150)) return fail(400);
    if (!services.model) return fail(503);
    if (!await consumeQuota(database, user.id, "model")) return fail(429);
    return Response.json(await selectHsk2Reply(text, input.history), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail(502);
  }
}
