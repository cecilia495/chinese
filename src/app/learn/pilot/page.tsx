import { notFound } from "next/navigation";
import { PilotLesson } from "./pilot-lesson";

export const dynamic = "force-dynamic";

export default function PilotPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <PilotLesson />;
}
