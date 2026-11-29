import { getViewer } from "@/lib/preferences";
import { PilotLesson } from "../pilot/pilot-lesson";

export default async function Hsk3Page() {
  const viewer = await getViewer();
  return <PilotLesson level={3} supportLanguage={viewer.supportLanguage ?? viewer.preferences.locale}
    saveToAccount={Boolean(viewer.user && !viewer.needsSetup)} />;
}
