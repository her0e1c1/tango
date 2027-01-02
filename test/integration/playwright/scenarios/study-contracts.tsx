import { initializeApp } from "firebase/app";
import { doc, getFirestore, Timestamp } from "firebase/firestore";
import { waitForWrite } from "@/shared/api";
import { auth } from "../firebase";
import { AppErrorBoundary } from "@/app/error-boundary";
import { getI18n } from "react-i18next";
import { replaceAuthSession } from "@/entities/auth";
import { getCards, type FsrsState } from "@/entities/card";
import { getDecks } from "@/entities/deck";
import { getPreferences, updatePreferences } from "@/entities/preference";
import { getStudySession, clearStudySessions } from "@/entities/study-session";
import { studySessionStore } from "@/entities/study-session/model/store";
import { parseLocalCardDocuments } from "@/entities/card/api/document";
import { applyCardChanges } from "@/entities/card/model/store";
import { replaceRemoteCards, replaceRemoteDecks, restoreStudySession } from "@/test/utils/entityFixtures";
import { showToast } from "@/shared/ui/toast";
import { dismissToast } from "@/shared/ui/toast/model";
import { prepareApp, renderRoutes, io, events, deck, cards, now, uid, session, state } from "../support";

const pending: { succeed: () => void; fail: () => void }[] = [];
let retryStart = false;
let oldDiagnostic: ((reason: Error) => void) | undefined;
const day = 86_400_000;
export const schedule: FsrsState = {
  state: "review",
  dueAt: now,
  lastReviewedAt: now - day * 10,
  difficulty: 5,
  stability: 10,
  reps: 3,
  lapses: 1,
  scheduledDays: 10,
  learningSteps: 0,
};
function hold<T>(work: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) =>
    pending.push({
      succeed: () => {
        void work().then(resolve, reject);
      },
      fail: () => reject(new Error("Controlled save failure")),
    })
  );
}
export function resolvePending() {
  pending.shift()?.succeed();
}
export function rejectPending() {
  pending.shift()?.fail();
}
export function snapshot() {
  return {
    cards: getCards(),
    decks: getDecks(),
    session: getStudySession(deck.id),
    preferences: getPreferences(),
    events,
  };
}
export function notify() {
  showToast({ messageKey: "Persistent warning", durationMs: null, dismissible: true });
}
export function dismissNotification() {
  dismissToast();
}
export function replaceNotification() {
  showToast({ messageKey: "Replacement warning", durationMs: null, dismissible: true });
}
export async function language(locale: string) {
  await getI18n().changeLanguage(locale);
}
export function setOptions(value: Parameters<typeof updatePreferences>[0]) {
  updatePreferences(value);
}
export function updateCards(variant: string) {
  if (variant === "new") replaceRemoteCards([{ ...cards[1]!, frontText: "New candidate", tags: ["A"] }]);
  if (variant === "future") replaceRemoteCards([{ ...cards[0]!, fsrs: { ...schedule, dueAt: Date.now() + 60_000 } }]);
  if (variant === "two") replaceRemoteCards(cards.slice(0, 2));
}
export function changeAccount() {
  replaceAuthSession({ status: "authenticated", uid: "new-owner", isAnonymous: false, displayName: "New owner" });
  replaceRemoteDecks([]);
  replaceRemoteCards([]);
  clearStudySessions();
}
export function replaceRun() {
  restoreStudySession({
    sessionId: "replacement-run",
    deckId: deck.id,
    cardOrderIds: cards.map(({ id }) => id),
    currentIndex: 2,
    lastStudiedAt: now + 1000,
    remote: { uid, startedAt: now + 1000 },
  });
}
export function absent() {
  clearStudySessions();
}
export function receiveSession(index = 1) {
  restoreStudySession({
    sessionId: "arrived-run",
    deckId: deck.id,
    cardOrderIds: cards.map(({ id }) => id),
    currentIndex: index,
    lastStudiedAt: now,
    remote: { uid, startedAt: now },
  });
  studySessionStore.setState({ remoteLoading: false });
}
export function restorePosition(index = 0) {
  const current = getStudySession(deck.id);
  if (current) restoreStudySession({ ...current, currentIndex: index });
}
export function notifySyncFailure() {
  showToast({ messageKey: "studySession.syncFailure", tone: "error" });
}
export function emitLateDiagnostic() {
  oldDiagnostic?.(new Error("Delayed anonymous save failure"));
}
export function setSchedule(value: FsrsState | null) {
  replaceRemoteCards(getCards().map((card, index) => (index === 0 ? { ...card, fsrs: value } : card)));
}
export function focusWindow() {
  window.dispatchEvent(new Event("focus"));
}
export function visibleDocument() {
  document.dispatchEvent(new Event("visibilitychange"));
}
export function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
  visibleDocument();
}
export function navigate(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function configureResponses(variant: string) {
  if (variant === "start-restart-retry") {
    const original = io.startStudy;
    io.startStudy = (...args) => {
      if (!retryStart) {
        retryStart = true;
        return Promise.reject(new Error("Start refused"));
      }
      return original(...args);
    };
  }
  if (["start-pending", "start-restart-pending", "start-pending-other-deck"].includes(variant)) {
    const original = io.startStudy;
    io.startStudy = (...args) => hold(() => original(...args));
  }
  if (variant === "partial") {
    let failed = false;
    io.writeStudyAnswer = () => {
      if (!failed) {
        failed = true;
        return Promise.reject(new Error("History unavailable"));
      }
      return Promise.resolve();
    };
  }
  if (variant === "pending-answer" || variant === "stale") io.writeStudyAnswer = () => hold(() => Promise.resolve());
  if (variant === "pending-position") {
    const original = io.setStudySessionIndex;
    io.setStudySessionIndex = (...args) => hold(() => original(...args));
  }
  if (variant === "pending-abandon") {
    const original = io.abandonStudySession;
    io.abandonStudySession = (...args) => hold(() => original(...args));
  }
  if (variant === "position-failure") {
    io.writeStudySessionPosition = () => Promise.reject(new Error("Position rejected"));
  }
  if (variant === "anonymous") {
    Object.assign(auth, { currentUser: { uid, isAnonymous: true } });
    const { promise, reject } = Promise.withResolvers<void>();
    oldDiagnostic = reject;
    // The external save has been accepted locally, while its server diagnostic is still pending.
    const diagnosticDb = getFirestore(initializeApp({ projectId: "local-diagnostic" }, "local-diagnostic"));
    let recorded = false;
    io.writeStudyAnswer = () => {
      if (!recorded) {
        recorded = true;
        return waitForWrite(promise, doc(diagnosticDb, "card", "diagnostic"));
      }
      return hold(() => Promise.resolve());
    };
    io.writeStudySessionPosition = async (value, target) => ({
      session: { ...value, currentIndex: target },
      endReason: null,
    });
  }
}

function sessionCards(variant: string, count: number) {
  return variant === "long"
    ? cards.map((card) => ({
        ...card,
        frontText: `${card.frontText} ${"Long question. ".repeat(600)}`,
        backText: "Long answer paragraph.\n\n".repeat(400),
      }))
    : variant === "start-unrelated-invalid"
      ? [{ ...cards[0]!, fsrs: { ...schedule, dueAt: now + day } }]
      : variant === "start-clock" || variant === "start-expired"
        ? [{ ...cards[0]!, fsrs: { ...schedule, dueAt: now + 60_000 } }, cards[1]!]
        : variant === "intervals"
          ? [{ ...cards[0]!, fsrs: schedule }, ...cards.slice(1)]
          : cards.slice(0, count);
}

function prepareSpecialState(variant: string, params: URLSearchParams) {
  if (variant === "loading") studySessionStore.setState({ remoteLoading: true });
  if (variant === "start-invalid" || variant === "start-unrelated-invalid") {
    const scope = params.get("invalidScope") ?? "current";
    if (scope === "other-deck") replaceRemoteDecks([...getDecks(), { ...deck, id: "other-deck", name: "Other deck" }]);
    const count = Number(params.get("invalidCount") ?? "1");
    const damaged = Array.from({ length: count }, (_, index) => ({
      id: `unreadable-${index}`,
      value: {
        ...cards[0]!,
        deckId: scope === "other-deck" ? "other-deck" : scope === "unknown" ? undefined : deck.id,
        uid: scope === "other-owner" ? "other-owner" : uid,
        fsrs: {},
        updatedAt: Timestamp.fromMillis(now),
      },
    }));
    const parsed = parseLocalCardDocuments(damaged);
    applyCardChanges(parsed.cards, { invalidCards: parsed.invalidCards });
  }
  if (variant === "start-pending-other-deck") {
    replaceRemoteDecks([...getDecks(), { ...deck, id: "other-deck", name: "Other deck" }]);
    replaceRemoteCards([
      ...getCards(),
      { ...cards[0]!, id: "other-card", deckId: "other-deck", frontText: "Other question" },
    ]);
  }
  if (variant === "start-many-tags")
    replaceRemoteCards(
      Array.from({ length: Number(params.get("tagCount") ?? "20") }, (_, position) => ({
        ...cards[0]!,
        id: `tag-card-${String(position).padStart(2, "0")}`,
        frontText: `Question ${position}`,
        tags: [`Tag ${String(position).padStart(2, "0")}`],
      }))
    );
  if (variant === "start-many-cards")
    replaceRemoteCards(
      Array.from({ length: 25_001 }, (_, position) => ({
        ...cards[0]!,
        id: `many-card-${String(position).padStart(5, "0")}`,
        frontText: `Question ${position}`,
        tags: [],
      }))
    );
}

export default function scenario(params: URLSearchParams) {
  const variant = params.get("variant") ?? "session";
  const starting = variant.startsWith("start");
  const count = Number(params.get("count") ?? "5");
  const index = Number(params.get("index") ?? "0");
  const account = params.get("account") ?? "regular";
  const pageCards = sessionCards(variant, count);
  prepareApp({
    decks: [
      {
        ...deck,
        ...(variant === "start-independent"
          ? {
              studyFilter: { selectedTags: ["A"], tagAndFilter: false },
              cardFilter: { selectedTags: ["B"], tagAndFilter: false },
            }
          : {}),
        ...(variant === "start-empty" ? { studyFilter: { selectedTags: ["missing"], tagAndFilter: false } } : {}),
      },
    ],
    cards: variant === "start-invalid" ? [] : pageCards,
    auth: { status: "authenticated", uid, isAnonymous: account === "anonymous", displayName: "Study user" },
    preferences: {
      ...state.preferences,
      language: params.get("locale") === "ja" ? "ja" : "en",
      appearance: { hideBodyWhenCardChanged: true, showSwipeFeedback: true },
      study: {
        shuffled: false,
        maxNumberOfCardsToLearn: 0,
        useCardInterval: [
          "start-clock",
          "start-expired",
          "start-invalid",
          "start-unrelated-invalid",
          "intervals",
        ].includes(variant),
        cardInterval: variant === "zero" ? 0 : 1,
        defaultAutoPlay: variant === "zero",
      },
      controls: {
        ...state.preferences.controls,
        viewMode: false,
        showSkip: true,
        showBackTextSwipeOverlays: true,
        ...(params.get("abandon") === "true" ? { cardSwipeUp: "GoBack" as const } : {}),
      },
    },
    ...(!starting && !["loading", "absent"].includes(variant)
      ? { sessionsByDeckId: session(index, pageCards) }
      : variant.startsWith("start-restart")
        ? { sessionsByDeckId: session(2, pageCards) }
        : {}),
  });
  prepareSpecialState(variant, params);
  configureResponses(variant);
  return <AppErrorBoundary>{renderRoutes(`/deck/${deck.id}/${starting ? "start" : "study"}`)}</AppErrorBoundary>;
}
