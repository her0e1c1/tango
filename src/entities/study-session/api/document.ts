import { Timestamp } from "firebase/firestore";
import { z } from "zod";
import { firestoreMetadataSchema, firestoreTimestampSchema, timestampToMillis } from "@/shared/api";
import { cardOrderIdsSchema } from "../model/schema";
import type { StudySession, StudySessionSnapshot } from "../model/types";

const studySessionDocumentSchema = firestoreMetadataSchema
  .extend({
    uid: z.string().min(1),
    deckId: z.string().min(1),
    cardOrderIds: cardOrderIdsSchema,
    currentIndex: z.number().int().nonnegative(),
    startedAt: firestoreTimestampSchema,
    lastStudiedAt: z.number(),
    endedAt: firestoreTimestampSchema.nullable(),
    endReason: z.enum(["completed", "abandoned"]).nullable(),
  })
  .strict()
  .refine(
    (value) => value.currentIndex < value.cardOrderIds.length && (value.endedAt === null) === (value.endReason === null)
  );

type StudySessionDocument = z.infer<typeof studySessionDocumentSchema>;

export function parseStudySessionDocument(value: unknown): StudySessionDocument | undefined {
  const parsed = studySessionDocumentSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function toStudySessionWrite(sessionId: string, document: StudySessionDocument): StudySessionSnapshot {
  return {
    session: {
      sessionId,
      deckId: document.deckId,
      cardOrderIds: document.cardOrderIds,
      currentIndex: document.currentIndex,
      lastStudiedAt: document.lastStudiedAt,
      remote: {
        uid: document.uid,
        startedAt: timestampToMillis(document.startedAt),
        // Keep sub-millisecond precision when ordering runs by their authoritative creation time.
        createdAt: timestampToMillis(document.createdAt),
      },
    },
    endReason: document.endReason,
    endedAt: document.endedAt === null ? null : timestampToMillis(document.endedAt),
  };
}

export function toStudySessionDocument(session: StudySession) {
  return {
    uid: session.remote.uid,
    deckId: session.deckId,
    cardOrderIds: session.cardOrderIds,
    currentIndex: session.currentIndex,
    startedAt: Timestamp.fromMillis(session.remote.startedAt),
    lastStudiedAt: session.lastStudiedAt,
  };
}
