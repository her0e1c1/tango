import type { Dispatch, SetStateAction } from "react";
import { retryStudySessionSync } from "@/entities/study-session";

export function retryStudyHistory(
  setToday: Dispatch<SetStateAction<Date>>,
  setRetryVersion: Dispatch<SetStateAction<number>>,
  setAnswerRetryVersion: Dispatch<SetStateAction<number>>
) {
  retryStudySessionSync();
  setToday(new Date());
  setAnswerRetryVersion((version) => version + 1);
  setRetryVersion((version) => version + 1);
}
