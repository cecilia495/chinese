export const experienceLevels = ["beginner", "hsk1-3", "hsk4-6", "hsk7-9", "unsure"] as const;
export type ExperienceLevel = (typeof experienceLevels)[number];

export function isExperienceLevel(value: unknown): value is ExperienceLevel {
  return experienceLevels.some((level) => level === value);
}

export function isAdvancedExperience(level: ExperienceLevel) {
  return level === "hsk4-6" || level === "hsk7-9";
}
