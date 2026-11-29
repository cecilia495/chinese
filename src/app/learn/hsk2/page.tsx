import { getViewer } from "@/lib/preferences";
import { PilotLesson } from "../pilot/pilot-lesson";

export default async function Hsk2Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const [viewer, params] = await Promise.all([getViewer(), searchParams]);
  return <PilotLesson level={2} supportLanguage={viewer.supportLanguage ?? viewer.preferences.locale} saveToAccount={Boolean(viewer.user && !viewer.needsSetup)}
    startConversation={params.mode === "conversation"} />;
}
