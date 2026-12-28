import type { CardId, RemoteCard } from "../model/types";
import { z } from "zod";
import { fsrsStateSchema } from "../model/schema";

import { firestoreTimestampSchema, parseFirestoreDocument } from "@/shared/api";

const cardDocumentSchema = z.object({
  // Older documents may duplicate the Firestore document id in their stored fields.
  id: z.string().optional(),
  fsrs: fsrsStateSchema.nullable(),
  frontText: z.string(),
  backText: z.string(),
  tags: z.array(z.string()),
  uniqueKey: z.string(),
  deckId: z.string(),
  uid: z.string(),
  createdAt: z.number(),
  updatedAt: firestoreTimestampSchema,
  deletedAt: z.number().nullable(),
});

/** Validated field shape stored in one physical Card Firestore document. */
export type CardDocument = z.infer<typeof cardDocumentSchema>;

// Parses one Firestore payload and reports Card-specific validation context.
export const parseCardDocument = (id: string, value: unknown): CardDocument =>
  parseFirestoreDocument(cardDocumentSchema, "card", id, value);

/** Maps only Card-owned document fields into the remote Card. */
export const mapCardDocument = (id: CardId, document: CardDocument): RemoteCard => {
  const card: RemoteCard = {
    id,
    fsrs: document.fsrs,
    frontText: document.frontText,
    backText: document.backText,
    tags: document.tags,
    uniqueKey: document.uniqueKey,
    deckId: document.deckId,
    uid: document.uid,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt.toDate().getTime(),
    deletedAt: document.deletedAt,
  };
  return card;
};

const cardScopeSchema = cardDocumentSchema.pick({ deckId: true, uid: true });

export function parseLocalCardDocuments(documents: readonly { id: CardId; value: unknown }[]) {
  const cards: RemoteCard[] = [];
  const invalidCards = new Map<CardId, Pick<RemoteCard, "deckId" | "uid"> | undefined>();
  for (const { id, value } of documents) {
    const parsed = cardDocumentSchema.safeParse(value);
    if (parsed.success) cards.push(mapCardDocument(id, parsed.data));
    else {
      // A damaged Card can still identify its Deck without trusting its unreadable study or content fields.
      const scope = cardScopeSchema.safeParse(value);
      invalidCards.set(id, scope.success && scope.data.deckId && scope.data.uid ? scope.data : undefined);
    }
  }
  return { cards, invalidCards };
}

export const cardReplicaMetadataSchema = z.object({
  uid: z.string().min(1),
  lastUpdatedAt: z.number().nullable(),
  version: z.literal(1),
  count: z.number().int().nonnegative(),
});

export type CardReplicaMetadata = z.infer<typeof cardReplicaMetadataSchema>;

export const cardReplicaSchema = cardDocumentSchema.extend({
  id: z.string().min(1),
  updatedAt: z.number(),
});
