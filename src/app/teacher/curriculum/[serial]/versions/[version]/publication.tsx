import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Pool } from "pg";
import { activePublishedWord, changeWordPublication, publisherAccess, wordPublicationHistory, type PublicationAction } from "@/lib/curriculum/word-publication";
import type { Locale } from "@/lib/i18n";
import { teacherAccess } from "@/lib/teacher";

const copy = {
  zh: { title: "词条发布", live: "当前公开版本", none: "尚未发布", publish: "公开发布此版本", withdraw: "撤回此版本",
    view: "查看公开词条", history: "发布与撤回记录", done: "公开版本已更新。", unavailable: "未能更新。请检查权限或刷新后重试。" },
  en: { title: "Word publication", live: "Current public version", none: "No active publication", publish: "Publish this version", withdraw: "Withdraw this version",
    view: "Open public word", history: "Publication history", done: "Public version updated.", unavailable: "Update failed. Check your access or refresh and try again." },
};

async function updatePublication(serial: number, version: string, expected: string | null, action: PublicationAction) {
  "use server";

  const access = await teacherAccess();
  if (access.status !== 200) redirect("/teacher/curriculum");
  const path = `/teacher/curriculum/${serial}/versions/${version}`;
  const saved = await changeWordPublication(access.database, {
    serial, version, expected, teacher: access.teacherId, action,
  }).catch(() => false);
  revalidatePath(path);
  revalidatePath(`/curriculum/words/${serial}`);
  redirect(`${path}?publication=${saved ? "done" : "unavailable"}#publication`);
}

export async function PublicationPanel({ database, teacher, serial, version, approved, locale, status }: {
  database: Pool; teacher: string; serial: number; version: string; approved: boolean;
  locale: Locale; status?: string | string[];
}) {
  const t = copy[locale];
  const [active, canPublish, history] = await Promise.all([
    activePublishedWord(database, serial), publisherAccess(database, teacher), wordPublicationHistory(database, serial),
  ]);
  const expected = active?.draft_sequence ?? null;
  const action = expected === version ? "withdraw" : "publish";
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

  return <section className="panel teacher-section" id="publication">
    <h2>{t.title}</h2>
    {expected ? <p>{t.live} · {expected} · <Link href={`/curriculum/words/${serial}`}>{t.view}</Link></p> : <p>{t.none}</p>}
    {canPublish && approved && <form action={updatePublication.bind(null, serial, version, expected, action)}>
      <button className="lesson-secondary" type="submit">{t[action]}</button>
    </form>}
    {status === "done" && <p role="status">{t.done}</p>}
    {status === "unavailable" && <p role="alert">{t.unavailable}</p>}
    {history.length > 0 && <details>
      <summary>{t.history}</summary>
      <ol>{history.map((event) => <li key={event.sequence}>
        {t[event.action]} · {event.draft_sequence} · {event.publisher ?? "—"} · {date.format(event.created_at)} UTC
      </li>)}</ol>
    </details>}
  </section>;
}
