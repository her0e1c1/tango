/** FSRS-6.0 review state; all instants are Unix milliseconds. */
export type FsrsState = {
  /** Current scheduling phase after a review. */
  state: /** Initial learning steps before entering the regular review schedule. */
    | "learning"
    /** Regular review schedule after completing learning steps. */
    | "review"
    /** Learning steps repeated after a lapse during review. */
    | "relearning";
  /** Next review time in Unix milliseconds. */
  dueAt: number;
  /** Positive memory stability in days. */
  stability: number;
  /** Memory difficulty from 1 through 10. */
  difficulty: number;
  /** Most recent review time in Unix milliseconds. */
  lastReviewedAt: number;
  /** Positive integer count of completed reviews. */
  reps: number;
  /** Non-negative integer lapse count, no greater than reps. */
  lapses: number;
  /** Scheduled interval in days, from 0 through 36,500. */
  scheduledDays: number;
  /** Non-negative integer index of the learning step. */
  learningSteps: number;
};

/** Firestore-backed Card data whose ownership and deletion metadata must remain at the Entity boundary. */
export type RemoteCard = CardCreateCommand & {
  /** Non-empty Firebase UID of the Card owner. */
  uid: string;
  /** Deletion time in Unix milliseconds; null means active. */
  deletedAt: number | null;
  /** Review schedule; null means the Card has not been reviewed. */
  fsrs: FsrsState | null;
  /** Document creation time in Unix milliseconds. */
  createdAt: number;
  /** Last modification time in Unix milliseconds. */
  updatedAt: number;
};
export type Card = RemoteCard;
/** Shared create/edit content without identity or persistence metadata. */
export type CardContentInput = {
  /** Non-blank question content. */
  frontText: string;
  /** Non-blank answer content. */
  backText: string;
  /** Tags attached to the Card; content forms require non-blank, unique entries. */
  tags: string[];
};
/** Owner-free input accepted by createCard. */
export type CardCreateCommand = CardContentInput & {
  /** Non-blank identity used to match imported content. */
  uniqueKey: string;
  /** Non-empty stable identity of the Card document. */
  id: CardId;
  /** Non-empty identity of the containing Deck. */
  deckId: string;
};
/** Validated stable identifier for a Card. */
export type CardId = string;
/** Partial update to an existing Card. */
export type CardEditInput = {
  /** Non-empty stable identity of the Card to update. */
  id: CardId;
  /** Non-blank question content; omitted or undefined preserves the current value. */
  frontText?: string | undefined;
  /** Non-blank answer content; omitted or undefined preserves the current value. */
  backText?: string | undefined;
  /** Replacement tags; omitted or undefined preserves the current collection. */
  tags?: string[] | undefined;
  /** Non-blank import identity; omitted or undefined preserves the current value. */
  uniqueKey?: string | undefined;
  /** Review schedule update; omitted or undefined preserves the schedule and null resets it. */
  fsrs?: FsrsState | null | undefined;
};
/** User-editable Card content independent of identity and persistence metadata. */
export type CardRaw = Pick<Card, "frontText" | "backText" | "uniqueKey" | "tags">;
