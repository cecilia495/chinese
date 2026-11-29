import { getViewer } from "@/lib/preferences";
import { notFound } from "next/navigation";
import { PilotLesson } from "./pilot-lesson";

export const dynamic = "force-dynamic";

export default async function PilotPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  const viewer = await getViewer();
  return <PilotLesson supportLanguage={viewer.supportLanguage ?? viewer.preferences.locale} saveToAccount={Boolean(viewer.user && !viewer.needsSetup)} />;
}
