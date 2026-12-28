import type { StudyAnswerRecord, StudyRating } from "@/entities/study-answer";

/** Skipped Cards have no answer, so the counts can add up to less than the session's Cards. */
export function countSessionRatings(records: StudyAnswerRecord[], sessionId: string): Record<StudyRating, number> {
  const counts = { again: 0, hard: 0, good: 0, easy: 0 };
  for (const record of records) if (record.sessionId === sessionId) counts[record.rating] += 1;
  return counts;
}
