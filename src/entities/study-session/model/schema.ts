import { z } from "zod";
import type { StudySession } from "./types";

export const cardOrderIdsSchema = z
  .array(z.string().min(1))
  .min(1)
  .refine((ids) => new Set(ids).size === ids.length);

export const studySessionSchema: z.ZodType<StudySession> = z
  .object({
    sessionId: z.string().min(1),
    deckId: z.string().min(1),
    cardOrderIds: cardOrderIdsSchema,
    currentIndex: z.number().int().nonnegative(),
    lastStudiedAt: z.number().nonnegative(),
    remote: z.object({
      uid: z.string().min(1),
      startedAt: z.number().nonnegative(),
      createdAt: z.number().nonnegative().optional(),
    }),
  })
  .refine((session) => session.currentIndex < session.cardOrderIds.length, {
    error: "Study session index must point to an active card",
    path: ["currentIndex"],
  });
