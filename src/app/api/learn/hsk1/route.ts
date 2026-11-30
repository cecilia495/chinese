import { hsk1Published } from "@/lib/curriculum/hsk1-beta";
import { authorizePractice, boundedPracticeBody, practiceFailure as fail } from "@/lib/practice-request";
import { maxAudioBytes } from "@/lib/practice";
import { practiceServices, recognizeMandarin } from "@/lib/practice-provider";
import { consumeQuota } from "@/lib/practice-store";

export const runtime = "nodejs";
export const maxDuration = 30;

const audioTypes = new Map([["audio/webm", "webm"], ["audio/ogg", "ogg"], ["audio/mp4", "m4a"], ["audio/wav", "wav"]]);

export async function POST(request: Request) {
  try {
    const access = await authorizePractice(request);
    if (access.error) return access.error;
    if (!await hsk1Published()) return fail(404);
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

    return fail(400);
  } catch {
    return fail(502);
  }
}
