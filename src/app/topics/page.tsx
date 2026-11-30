import { redirect } from "next/navigation";

export default function TopicPage() {
  redirect("/learn/hsk1?mode=conversation");
}
