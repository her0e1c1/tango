import { replaceAuthSession } from "@/entities/auth";
import type { StudyHistoryRecord } from "@/entities/study-session";
import { applyStudySessionSnapshot } from "@/entities/study-session/model/store";
import type { StudySessionSnapshot } from "@/entities/study-session/model/types";
import { replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { createDeck } from "@/test/factories";
import { historyIO } from "../study-session";
import { deck, now, prepareApp, renderRoutes, uid } from "../support";

const other = createDeck({ ...deck, id: "second-history-deck", name: "Second history deck" });
const deleted = createDeck({ ...deck, id: "deleted-history-deck", name: "Deleted history deck" });

function snapshot(
  id: string,
  startedAt: number,
  endedAt: number | null = startedAt + 1000,
  deckId = deck.id,
  endReason: StudySessionSnapshot["endReason"] = "completed"
): StudySessionSnapshot {
  return {
    session: {
      sessionId: id,
      deckId,
      cardOrderIds: [`${id}-card`],
      currentIndex: 0,
      lastStudiedAt: endedAt ?? startedAt,
      remote: { uid, startedAt, createdAt: startedAt },
    },
    endedAt,
    endReason,
  };
}

function receive(values: StudySessionSnapshot[], fromCache = false) {
  applyStudySessionSnapshot(uid, { values, fromCache });
}

function row(id: string, metric: "started" | "completed", deckId = deck.id): StudyHistoryRecord {
  return {
    sessionId: id,
    deckId,
    startedAt: now,
    endedAt: now + 1000,
    endReason: "completed",
    cardCount: 1,
    occurredAt: metric === "started" ? now : now + 1000,
  };
}

type Read = {
  request: Parameters<typeof historyIO.subscribe>[0];
  next: Parameters<typeof historyIO.subscribe>[1];
  error: Parameters<typeof historyIO.subscribe>[2];
};
const reads: Read[] = [];
let retrySucceeds = false;

export function allowRetry() {
  retrySucceeds = true;
}

export function latestResults() {
  for (const read of reads.slice(-2)) {
    const deckId = read.request.deckId ?? deck.id;
    read.next([row("latest-one", read.request.metric, deckId), row("latest-two", read.request.metric, deckId)], false);
  }
}

export function staleResults() {
  for (const read of reads.slice(0, -2))
    read.next([row("stale", read.request.metric, read.request.deckId ?? deck.id)], false);
}

export function changeOwner() {
  replaceAuthSession({
    status: "authenticated",
    uid: "new-history-owner",
    isAnonymous: false,
    displayName: "New owner",
  });
  replaceRemoteDecks([
    { ...deck, uid: "new-history-owner" },
    { ...other, uid: "new-history-owner" },
  ]);
}

export function seedBoundary(range: { start: string; end: string }) {
  const start = new Date(`${range.start}T00:00:00`).getTime();
  const end = new Date(`${range.end}T23:59:59.999`).getTime();
  receive([
    snapshot("first-day", start, start + 1000),
    snapshot("last-day", end - 1000, end),
    snapshot("started-before", start - 1000, start + 2000),
    snapshot("before-period", start - 2000, start - 1000),
    snapshot("after-period", end + 1, end + 1001),
    snapshot("other-deck", start + 3000, start + 4000, other.id),
  ]);
}

export default function scenario(params: URLSearchParams) {
  const variant = params.get("variant") ?? "completed";
  prepareApp({
    decks:
      variant === "deck-order"
        ? [
            { ...deck, id: "order-a", name: "Verbs" },
            { ...deck, id: "order-b", name: "Adjectives" },
            { ...deck, id: "order-c", name: "Nouns" },
          ]
        : [deck, other],
    preferences: { language: params.get("locale") === "ja" ? "ja" : "en", loadSample: false },
    auth: { status: "authenticated", uid, isAnonymous: params.get("anonymous") === "true", displayName: null },
  });
  retrySucceeds = false;
  reads.length = 0;
  if (variant === "delayed" || variant === "partial-failure") {
    historyIO.subscribe = (request, next, error) => {
      reads.push({ request, next, error });
      if (variant === "partial-failure") {
        if (retrySucceeds) next([row("retried-one", request.metric), row("retried-two", request.metric)], false);
        else if (request.metric === "started") next([row("partial", request.metric)], false);
        else error(new Error("History read unavailable"));
      }
      return () => undefined;
    };
  } else if (variant === "abandoned") {
    receive([
      snapshot("abandoned", now, now + 1000, deck.id, "abandoned"),
      snapshot("deleted", now, now + 1000, deleted.id),
    ]);
  } else if (variant === "rollover") {
    receive([snapshot("oldest", Date.UTC(2026, 5, 25, 12)), snapshot("today", now)]);
  } else if (variant === "santiago") {
    const noon = new Date("2026-09-07T12:00:00").getTime();
    receive([snapshot("santiago-seventh", noon, noon + 1000)]);
  } else if (variant === "boundary") {
    receive([]);
  } else {
    receive([snapshot("completed-today", now)], variant === "cache");
  }
  return renderRoutes(`/study-history${params.get("query") ? `?${params.get("query")}` : ""}`);
}
