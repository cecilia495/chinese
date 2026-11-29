import { getViewer } from "@/lib/preferences";
import { PilotLesson } from "../pilot/pilot-lesson";

export default async function Hsk1Page() {
  const viewer = await getViewer();
  return <PilotLesson supportLanguage={viewer.supportLanguage ?? viewer.preferences.locale}
    saveToAccount={Boolean(viewer.user && !viewer.needsSetup)} />;
}
