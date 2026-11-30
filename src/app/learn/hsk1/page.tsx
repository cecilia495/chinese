import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/preferences";
import { getDatabase } from "@/lib/db";
import { betaCourse, hsk1Published } from "@/lib/curriculum/hsk1-beta";
import { teacherAccess } from "@/lib/teacher";
import { practiceServices } from "@/lib/practice-provider";
import { Conversation } from "../../practice/conversation";
import { PilotLesson } from "../pilot/pilot-lesson";

export default async function Hsk1Page({ searchParams }: { searchParams: Promise<{ mode?: string; review?: string }> }) {
  const [viewer, params, published] = await Promise.all([getViewer(), searchParams, hsk1Published()]);
  const teacherPreview = !published && params.review === "1" && (await teacherAccess()).status === 200;
  if (!published && !teacherPreview) redirect("/learn/topics?level=1");

  const database = getDatabase();
  if (published && viewer.user && database) {
    await database.query(
      "INSERT INTO hsk1_beta_course_views (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [viewer.user.id, betaCourse.id],
    );
  }
  const { preferences: { locale } } = viewer;
  const language = viewer.supportLanguage ?? locale;
  const conversation = published && (viewer.user && !viewer.needsSetup && practiceServices().model
    ? <Conversation key="hsk1-restaurant" level="1" kind="topic" viewerKey={viewer.user.id} locale={locale} voice={practiceServices()} />
    : <Link className="lesson-secondary" href={viewer.needsSetup ? "/settings?entry=speaking" : "/account"}>
        {locale === "zh" ? "登录或完成学习设置" : "Sign in or finish setting up your account"}
      </Link>);
  return <PilotLesson supportLanguage={language} saveToAccount={Boolean(viewer.user && !viewer.needsSetup)}
    startConversation={params.mode === "conversation"} published={published} conversation={conversation} />;
}
