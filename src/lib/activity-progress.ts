"use client";

import { useSyncExternalStore } from "react";
import { speakingActivities, type SpeakingActivity } from "./speaking-activities";

const prefix = "zhongwenban:activity:";
const changed = "speaking-activity-progress";
const completed = new Set<SpeakingActivity>();
let latest: SpeakingActivity | undefined;

function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}

function hasCompleted(id: SpeakingActivity) {
  if (completed.has(id)) return true;
  try {
    return sessionStorage.getItem(prefix + id) === "1";
  } catch {
    return false;
  }
}

export function useActivityCompletion(id: SpeakingActivity) {
  return useSyncExternalStore(subscribe, () => hasCompleted(id), () => false);
}

export function useActivitySummary() {
  const value = useSyncExternalStore(subscribe, () => {
    let recent: string | null | undefined = latest;
    try {
      recent = sessionStorage.getItem(prefix + "latest") ?? latest;
    } catch {
      // The record is still available in memory.
    }
    const checked = speakingActivities.filter(({ id }) => hasCompleted(id)).map(({ id }) => id);
    return JSON.stringify({ recent, checked });
  }, () => '{"checked":[]}');
  return JSON.parse(value) as { recent?: SpeakingActivity; checked: SpeakingActivity[] };
}

export function recordActivityCompletion(id: SpeakingActivity) {
  completed.add(id);
  latest = id;
  try {
    sessionStorage.setItem(prefix + id, "1");
    sessionStorage.setItem(prefix + "latest", id);
  } catch {
    // Progress remains available in memory when storage is blocked.
  }
  window.dispatchEvent(new Event(changed));
}
