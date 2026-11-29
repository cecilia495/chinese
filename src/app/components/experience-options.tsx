import { useInterface } from "@/app/components/site-frame";
import { experienceLevels } from "@/lib/experience-level";

const levels = { "hsk1-3": "HSK 1–3", "hsk4-6": "HSK 4–6", "hsk7-9": "HSK 7–9" } as const;

export function ExperienceOptions() {
  const { t } = useInterface();
  return <>{experienceLevels.map((level) => <option key={level} value={level}>
    {level === "beginner" || level === "unsure" ? t(level) : levels[level]}
  </option>)}</>;
}
