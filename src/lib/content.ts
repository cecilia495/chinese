import type { Level } from "./learner";

export const activities = ["learn", "topics", "talk"] as const;
export type Activity = (typeof activities)[number];

export const activityImages: Record<Activity, string> = {
  learn: "/images/learn.webp",
  topics: "/images/topics.webp",
  talk: "/images/talk.webp",
};

interface SampleTopic {
  level: Level;
  title: { en: string; zh: string };
  prompt: string;
}

// Original interface samples. Official lesson metadata and reviewed content can be imported separately.
const samples: SampleTopic[] = [
  { level: "1", title: { en: "Ordering tea", zh: "点茶" }, prompt: "你好！我要一杯茶。" },
  { level: "2", title: { en: "Ordering lunch", zh: "点午饭" }, prompt: "请问，有什么好吃的？我想吃面条。" },
  { level: "3", title: { en: "Asking about a dish", zh: "问一问这道菜" }, prompt: "我第一次来。您能给我推荐一道不太辣的菜吗？" },
];

export function samplesForLevel(level: Level): SampleTopic[] {
  return samples.filter((sample) => sample.level === level);
}
