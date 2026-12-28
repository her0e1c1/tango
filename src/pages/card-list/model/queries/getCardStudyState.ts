import { type FsrsState, getStudyRetrievability } from "@/entities/card";

export function getCardStudyState(schedule: FsrsState | null | undefined, at: number) {
  if (schedule == null) return;
  return {
    retrievability: getStudyRetrievability(schedule, at),
    dueAt: schedule.dueAt,
    isDue: schedule.dueAt <= at,
  };
}
