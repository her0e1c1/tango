import { appI18n } from "@/app/i18n/instance";
import { calculateFsrsState } from "@/entities/card";
import { getAuthSession, replaceAuthSession } from "@/entities/auth";
import { updatePreferences } from "@/entities/preference";
import { replaceRemoteCards, replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { showToast } from "@/shared/ui/toast";
import { dismissToast } from "@/shared/ui/toast/model";
import { getCards } from "@/entities/card";
import { getDecks } from "@/entities/deck";
import { getStudySession } from "@/entities/study-session";
import { applyStudySessionSnapshot } from "@/entities/study-session/model/store";
import { ImportFailure } from "@/pages/deck-import/lib/importFailure";
import { deckImportStore } from "@/pages/deck-import/model/store";
import { createCard, createDeck } from "@/test/factories";
import {
  cards,
  deck,
  state,
  now,
  uid,
  session,
  prepareApp,
  renderRoutes,
  io,
  events,
  type AppParameters,
} from "../support";

let pending: ReturnType<typeof Promise.withResolvers<void>> | undefined;
let signOutCheck: ReturnType<typeof Promise.withResolvers<void>> | undefined;
export function finish() {
  pending?.resolve();
}
export function setLanguage(language: string) {
  return appI18n.changeLanguage(language);
}
export function setBrowserLanguage(language: string) {
  Object.defineProperty(navigator, "language", { configurable: true, value: language });
  window.dispatchEvent(new Event("languagechange"));
}
export function inspect() {
  return {
    requests: events,
    deckWrites: events.filter((event) => event.name === "createDeck" || event.name === "editDeck"),
    cardWrites: events.filter((event) => ["createCard", "editCard", "deleteCard"].includes(event.name)),
    deletedDecks: events.filter((event) => event.name === "deleteDeck").map((event) => event.args[1]),
    studyRequests: events.filter((event) => event.name === "startStudy"),
    touchedDecks: events.filter((event) => event.name === "touchStudySession").map((event) => event.args[0]),
    downloads: events
      .filter((event) => event.name === "downloadTextFile")
      .map((event) => ({ content: event.args[0], fileName: event.args[1], mimeType: event.args[2] })),
    decks: getDecks(),
    cards: getCards(),
    sessions: getDecks().map(({ id }) => getStudySession(id)),
  };
}

export function removeOpenedDeck() {
  replaceRemoteDecks(getDecks().filter((item) => item.id !== deck.id));
}
export function accountChanged() {
  replaceAuthSession({ status: "authenticated", uid: "another-user", isAnonymous: false, displayName: "Another user" });
  replaceRemoteDecks([]);
  replaceRemoteCards([]);
}
export function switchAccountsBack() {
  accountChanged();
  replaceAuthSession({ status: "authenticated", uid, isAnonymous: false, displayName: "Playwright user" });
}
export function notification(change: string) {
  if (change === "dismiss") dismissToast();
  else showToast({ messageKey: "toast.saveFailure", tone: "warning", durationMs: null });
}
export function receivePreviousSession(unreadable: boolean) {
  const current = getStudySession(deck.id);
  if (!current) throw new Error("Current session missing");
  applyStudySessionSnapshot(uid, {
    fromCache: true,
    values: [
      unreadable
        ? null
        : {
            session: {
              ...current,
              sessionId: "ended-future-clock",
              lastStudiedAt: now + 86400000,
              remote: { ...current.remote, startedAt: now + 86400000, createdAt: now - 1000 },
            },
            endedAt: now + 86400000,
            endReason: "completed",
          },
      { session: { ...current, remote: { ...current.remote, createdAt: now } }, endedAt: null, endReason: null },
    ],
  });
}
/** Ends the Deck's session as another device does, so that Continue has nothing to open. */
export function endSessionElsewhere() {
  const session = getStudySession(deck.id);
  if (!session) throw new Error("Current session missing");
  applyStudySessionSnapshot(uid, {
    fromCache: true,
    values: [{ session, endedAt: now, endReason: "completed" }],
  });
}
export function prepareDelayedCreate() {
  pending = Promise.withResolvers<void>();
  const wait = pending.promise;
  io.createDeck = async (owner, input) => {
    replaceRemoteDecks([
      ...getDecks(),
      createDeck({
        id: input.id,
        name: input.name,
        category: input.category ?? "",
        uid: owner,
        createdAt: now,
        updatedAt: now,
      }),
    ]);
    try {
      await wait;
    } catch (error) {
      replaceRemoteDecks(getDecks().filter((item) => item.id !== input.id));
      throw error;
    }
  };
}
export function prepareDelayedEdit() {
  pending = Promise.withResolvers<void>();
  const wait = pending.promise;
  const save = io.editDeck;
  io.editDeck = async (...args) => {
    await wait;
    await save(...args);
  };
}
// As in the auth lifecycle, sign-out hides the account during its check and shows it again when the check fails.
export function prepareSignOutCheck() {
  signOutCheck = Promise.withResolvers<void>();
  const wait = signOutCheck.promise;
  const owner = getAuthSession();
  io.signOutCurrentUser = async () => {
    replaceAuthSession({ status: "initializing" });
    try {
      await wait;
    } finally {
      replaceAuthSession(owner);
    }
  };
}
export function refuseSignOut() {
  signOutCheck?.reject(new Error("Changes are pending"));
}
export function prepareDeleteRetry() {
  const save = io.deleteDeck;
  let first = true;
  io.deleteDeck = async (...args) => {
    if (first) {
      first = false;
      throw new Error("Unavailable");
    }
    await save(...args);
  };
}
export function prepareImportFailure(kind: string) {
  const save = io.createDeck;
  let first = true;
  io.createDeck = async (...args) => {
    if (first) {
      first = false;
      throw failure(kind);
    }
    await save(...args);
  };
}
export function prepareDelayedRead() {
  pending = Promise.withResolvers<void>();
  const wait = pending.promise;
  const read = File.prototype.arrayBuffer;
  File.prototype.arrayBuffer = async function () {
    File.prototype.arrayBuffer = read;
    await wait;
    return read.call(this);
  };
}
export function prepareDelayedImportFailure(operation: string) {
  pending = Promise.withResolvers<void>();
  const wait = pending.promise;
  if (operation === "Deck") {
    const save = io.createDeck;
    io.createDeck = async (...args) => {
      io.createDeck = save;
      await wait;
      await save(...args);
    };
  } else {
    const save = io.createCard;
    io.createCard = async (...args) => {
      io.createCard = save;
      await wait;
      await save(...args);
    };
  }
}
export function preparePartialImportFailure() {
  const saveDeck = io.createDeck;
  io.createDeck = async (owner, input) => {
    if (getDecks().some((item) => item.id === input.id)) return;
    await saveDeck(owner, input);
  };
  const save = io.createCard;
  let fail = true;
  io.createCard = async (...args) => {
    await save(...args);
    if (fail) {
      fail = false;
      throw new Error("Storage unavailable");
    }
  };
}
export function reject() {
  pending?.reject(new Error("Storage unavailable"));
}
export function changeReviewState(kind: string) {
  if (kind === "disabled") updatePreferences({ study: { useCardInterval: false } });
  if (kind === "cards") replaceRemoteCards(getCards().map((card) => ({ ...card, fsrs: null })));
  if (kind === "filter")
    replaceRemoteDecks(
      getDecks().map((item) => ({ ...item, studyFilter: { selectedTags: ["missing"], tagAndFilter: true } }))
    );
  if (kind === "deck") replaceRemoteDecks(getDecks().map((item) => ({ ...item, name: `Renamed ${item.name}` })));
}

function failure(kind: string) {
  if (kind === "authentication" || kind === "account-changed") return new ImportFailure(kind);
  if (kind === "permission") return { code: "permission-denied", message: "private diagnostic" };
  if (kind === "network") return { code: "unavailable", message: "private diagnostic" };
  // The error Firestore gives the caller when IndexedDB has no room for a write.
  if (kind === "storage-write")
    return Object.assign(
      new Error("private diagnostic: IndexedDB transaction 'Locally write mutations' failed: QuotaExceededError"),
      { code: "unavailable" }
    );
  if (kind === "storage") return new DOMException("private diagnostic", "QuotaExceededError");
  return new Error("private diagnostic");
}

function preparePrimaryReview(configuration: AppParameters, variant: string): AppParameters {
  if (variant === "one-review")
    configuration = {
      ...configuration,
      decks: [deck],
      cards: [
        { ...cards[0]!, fsrs: { ...calculateFsrsState(null, "good", now - 86_400_000), dueAt: now - 1 } },
        cards[1]!,
      ],
      preferences: { ...configuration.preferences, study: { ...state.preferences.study, useCardInterval: true } },
    };
  if (variant === "primary-review" || variant === "primary-new") {
    configuration = {
      ...configuration,
      decks: [deck],
      cards: cards.slice(0, variant === "primary-review" ? 3 : 2).map((card, index) => ({
        ...card,
        fsrs:
          variant === "primary-review" && index === 0
            ? { ...calculateFsrsState(null, "good", now - 86_400_000), dueAt: now - 1 }
            : null,
      })),
      preferences: { ...configuration.preferences, study: { ...state.preferences.study, useCardInterval: true } },
    };
  }
  return configuration;
}

function prepareReviewState(configuration: AppParameters, variant: string): AppParameters {
  configuration = preparePrimaryReview(configuration, variant);
  if (variant === "aggregate-review") {
    const extra = { ...deck, id: "extra-deck", name: "Extra deck" };
    const make = (deckId: string, due: number, fresh: number) =>
      Array.from({ length: due + fresh }, (_, index) =>
        createCard({
          ...cards[0]!,
          id: `${deckId}-card-${index}`,
          uniqueKey: `${deckId}-key-${index}`,
          deckId,
          fsrs: index < due ? { ...calculateFsrsState(null, "good", now - 86_400_000), dueAt: now - 1 } : null,
        })
      );
    configuration = {
      ...configuration,
      decks: [deck, state.decks[1]!, extra],
      cards: [...make(deck.id, 2, 1), ...make("other-deck", 3, 2), ...make(extra.id, 0, 2)],
      preferences: { ...configuration.preferences, study: { ...state.preferences.study, useCardInterval: true } },
    };
  }
  if (["review", "zero-review"].includes(variant)) {
    const reviewCards = cards.map((card, index) =>
      index < 2 ? { ...card, fsrs: { ...calculateFsrsState(null, "good", now - 86_400_000), dueAt: now - 1 } } : card
    );
    configuration = {
      ...configuration,
      cards:
        variant === "review"
          ? [...reviewCards, state.cards[5]!]
          : [
              ...cards,
              { ...state.cards[5]!, fsrs: { ...calculateFsrsState(null, "good", now), dueAt: now + 86_400_000 } },
            ],
      preferences: { ...configuration.preferences, study: { ...state.preferences.study, useCardInterval: true } },
    };
  }
  if (["no-held", "no-matches", "future"].includes(variant)) {
    configuration = {
      ...configuration,
      decks: [
        {
          ...deck,
          ...(variant === "no-matches" ? { studyFilter: { selectedTags: ["missing"], tagAndFilter: false } } : {}),
        },
      ],
      cards:
        variant === "no-held"
          ? []
          : cards
              .slice(0, 3)
              .map((card) =>
                variant === "future"
                  ? { ...card, fsrs: { ...calculateFsrsState(null, "good", now), dueAt: now + 86_400_000 } }
                  : card
              ),
      preferences: { ...configuration.preferences, study: { ...state.preferences.study, useCardInterval: true } },
    };
  }
  return prepareStudyPosition(configuration, variant);
}

function prepareStudyPosition(configuration: AppParameters, variant: string): AppParameters {
  const counts = { active: [5, 5], position: [8, 3], "unknown-time": [2, 2], "large-deck": [1500, 1500] }[variant];
  if (counts !== undefined) {
    const [count = 0, total = 0] = counts;
    const deckCards = Array.from({ length: count }, (_, index) =>
      index < cards.length ? cards[index]! : { ...cards[0]!, id: `position-${index}`, uniqueKey: `position-${index}` }
    );
    configuration = {
      ...configuration,
      cards: [...deckCards, state.cards[5]!],
      sessionsByDeckId: {
        [deck.id]: {
          ...session(variant === "active" ? 2 : 1, deckCards.slice(0, total))[deck.id]!,
          lastStudiedAt: variant === "unknown-time" ? 0 : now,
        },
      },
    };
  }
  return configuration;
}

function prepareListState(configuration: AppParameters, variant: string): AppParameters {
  if (variant === "matrix") {
    const names = [
      "Active recent",
      "Active older",
      "Active unknown",
      "Review first",
      "Review later",
      "New only",
      "Empty",
      "Filtered",
      "Future",
    ];
    const decks = names.map((name, index) => ({
      ...deck,
      id: `matrix-${index}`,
      name,
      ...(index === 7 ? { studyFilter: { selectedTags: ["missing"], tagAndFilter: true } } : {}),
    }));
    const reviewOffsets = new Map([
      ["Review first", -2000],
      ["Review later", -1000],
      ["Future", 1000],
    ]);
    const values = decks
      .filter((item) => item.name !== "Empty")
      .map((item) => {
        const offset = reviewOffsets.get(item.name);
        return createCard({
          ...cards[0]!,
          id: `${item.id}-card`,
          uniqueKey: item.id,
          deckId: item.id,
          fsrs:
            offset === undefined
              ? null
              : { ...calculateFsrsState(null, "good", now - 86_400_000), dueAt: now + offset },
        });
      });
    configuration = {
      ...configuration,
      decks,
      cards: values,
      sessionsByDeckId: Object.fromEntries(
        decks.slice(0, 3).map((item, index) => [
          item.id,
          {
            sessionId: `${item.id}-session`,
            cardOrderIds: [`${item.id}-card`],
            currentIndex: 0,
            startedAt: now - 10000,
            lastStudiedAt: index === 2 ? 0 : now - index * 1000,
          },
        ])
      ),
      preferences: {
        ...configuration.preferences,
        study: { useCardInterval: true, maxNumberOfCardsToLearn: 1, shuffled: true },
      },
    };
  }
  if (variant === "sample-success")
    configuration = {
      ...configuration,
      decks: [],
      cards: [],
      preferences: { ...configuration.preferences, loadSample: true },
    };

  if (["empty", "checking", "bootstrap-failure"].includes(variant)) {
    configuration = {
      ...configuration,
      decks: [],
      cards: [],
      preferences: { ...configuration.preferences, loadSample: variant !== "empty" },
    };
  }
  if (variant.startsWith("continue-"))
    configuration = {
      ...configuration,
      cards: [
        ...state.cards,
        { ...state.cards[5]!, id: "other-card-second", uniqueKey: "other-second", frontText: "Other second prompt" },
      ],
      sessionsByDeckId: {
        ...session(0),
        "other-deck": {
          sessionId: "other-session",
          cardOrderIds: [state.cards[5]!.id, "other-card-second"],
          currentIndex: 1,
          lastStudiedAt: now,
          startedAt: now,
        },
      },
    };
  if (variant === "reserved-identifiers")
    configuration = {
      ...configuration,
      decks: [
        deck,
        { ...deck, id: "deck-special", name: "Plain identifier" },
        { ...deck, id: "deck-special?#suffix", name: "Reserved identifier" },
      ],
      cards: [
        cards[0]!,
        createCard({ id: "plain-card", deckId: "deck-special", uid, frontText: "Plain prompt", uniqueKey: "plain" }),
        createCard({
          id: "reserved-card",
          deckId: "deck-special?#suffix",
          uid,
          frontText: "Reserved prompt",
          uniqueKey: "reserved",
        }),
      ],
    };
  if (variant === "deadline")
    configuration = {
      ...configuration,
      decks: [deck],
      cards: [
        { ...cards[0]!, fsrs: { ...calculateFsrsState(null, "good", now - 86_400_000), dueAt: now - 1 } },
        cards[1]!,
        { ...cards[2]!, fsrs: { ...calculateFsrsState(null, "good", now - 86_400_000), dueAt: now + 1000 } },
      ],
      preferences: { ...configuration.preferences, study: { ...state.preferences.study, useCardInterval: true } },
    };
  if (variant === "numbered-names")
    configuration = {
      ...configuration,
      decks: ["第10課", "Lesson 10", "一般", "第2課", "Lesson 2", "亜熱帯", "第1課", "Lesson 1"].map((name, index) => ({
        ...deck,
        id: `numbered-${index}`,
        name,
      })),
      cards: [],
    };
  if (variant === "long-delete")
    configuration = {
      ...configuration,
      decks: [{ ...deck, name: `START ${"Long deletion target name ".repeat(12)}END` }, state.decks[1]!],
      sessionsByDeckId: session(2),
    };
  if (variant === "export-fields")
    configuration = {
      ...configuration,
      decks: [deck],
      cards: [
        createCard({
          ...cards[0]!,
          frontText: "Question, with comma",
          backText: 'Answer "with quotes"\nand newline',
          tags: ["first", "second"],
          uniqueKey: "export-one",
        }),
        createCard({ ...cards[1]!, frontText: "日本語", backText: "回答", tags: [], uniqueKey: "export-two" }),
      ],
    };
  if (variant === "edit-alias")
    configuration = { ...configuration, decks: [{ ...deck, category: "golang" }, state.decks[1]!] };
  if (variant === "study-without-opening" || variant === "edit-delete") {
    configuration = {
      ...configuration,
      cards: [
        ...Array.from({ length: 24 }, (_, index) =>
          createCard({ ...cards[0]!, id: `delete-card-${index}`, uniqueKey: `delete-key-${index}` })
        ),
        state.cards[5]!,
      ],
    };
  }
  if (variant === "empty-deck") configuration = { ...configuration, cards };
  if (variant === "local") configuration = { ...configuration, decks: [{ ...deck, uid: "" }], cards: [] };
  if (variant === "layout")
    configuration = {
      ...configuration,
      cards: [],
      decks: Array.from({ length: 40 }, (_, index) => ({
        ...deck,
        id: `layout-${index}`,
        name: `Deck ${String(index + 1).padStart(2, "0")}`,
      })),
    };
  return configuration;
}

function prepareExternalIO(variant: string, params: URLSearchParams) {
  if (variant === "import-all-diagnostics")
    deckImportStore.setState({
      status: "idle",
      source: {
        kind: "selected",
        preparedImport: undefined,
        preview: {
          fileName: "ユーザー入力.csv",
          analysis: {
            rows: [],
            skippedRows: [],
            invalidCount: 5,
            issues: [
              { diagnostic: { kind: "duplicate", uniqueKey: "自作キー" }, context: "ユーザー入力" },
              { diagnostic: { kind: "columns", count: 2 } },
              { diagnostic: { kind: "empty" } },
              { diagnostic: { kind: "parser", type: "Quotes", code: "InvalidQuotes" } },
              { diagnostic: { kind: "parser", type: "private diagnostic", code: "private diagnostic" } },
            ],
          },
        },
      },
    });
  pending = undefined;
  if (variant === "checking") io.createDeck = () => new Promise(() => undefined);
  if (variant === "bootstrap-failure" || variant === "import-save-failure-once") {
    const save = io.createDeck;
    let first = true;
    io.createDeck = (...args) => {
      if (first) {
        first = false;
        return Promise.reject(new Error("Network unavailable"));
      }
      return save(...args);
    };
  }
  if (variant === "create-failure") io.createDeck = () => Promise.reject(new Error("Storage unavailable"));
  if (variant === "edit-failure") io.editDeck = () => Promise.reject(new Error("Storage unavailable"));
  if (variant === "pending-edit-delete" || variant === "pending-list-delete") {
    pending = Promise.withResolvers<void>();
    const wait = pending.promise;
    const save = io.deleteDeck;
    io.deleteDeck = async (...args) => {
      await wait;
      if (variant === "pending-list-delete") throw new Error("Unavailable");
      await save(...args);
    };
  }
  if (variant.startsWith("continue-")) {
    pending = Promise.withResolvers<void>();
    const wait = pending.promise;
    const save = io.touchStudySession;
    let first = true;
    io.touchStudySession = async (...args) => {
      if (first) {
        first = false;
        await wait;
        if (variant === "continue-failure") throw new Error("Unavailable");
      }
      await save(...args);
    };
  }
  if (variant === "cleanup-failure") io.abandonStudySession = () => Promise.reject(new Error("Unavailable"));
  if (variant === "import-pending-confirmation") {
    pending = Promise.withResolvers<void>();
    const wait = pending.promise;
    const save = io.createDeck;
    io.createDeck = async (...args) => {
      await wait;
      await save(...args);
    };
  }
  if (variant === "import-pending-selection")
    deckImportStore.setState({ status: "importing", source: { kind: "empty" } });
  if (variant === "import-read-failure" || variant === "import-read-once") {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = () => {
      if (variant === "import-read-once") File.prototype.arrayBuffer = read;
      return Promise.reject(
        variant === "import-read-once" ? new Error("file read failed") : failure(params.get("failure") ?? "unknown")
      );
    };
  }
  if (variant === "import-unknown-diagnostic")
    deckImportStore.setState({
      status: "idle",
      source: {
        kind: "selected",
        preview: {
          fileName: "ユーザー入力.csv",
          analysis: {
            rows: [],
            skippedRows: [],
            invalidCount: 1,
            issues: [
              {
                diagnostic: { kind: "parser", type: "private diagnostic", code: "private diagnostic" },
                context: "ユーザー入力",
              },
            ],
          },
        },
        preparedImport: undefined,
      },
    });
}

export default function decks(params: URLSearchParams) {
  const variant = params.get("variant") ?? "list";
  const language = params.get("language") ?? "en";
  const configuration: AppParameters = {
    ...state,
    preferences: {
      ...state.preferences,
      appearance: { darkMode: params.get("dark") === "true" },
      language: language === "ja" ? "ja" : language === "system" ? "system" : "en",
    },
  };
  if (params.get("account") === "linked")
    configuration.auth = { status: "authenticated", uid, isAnonymous: false, displayName: "Playwright user" };
  let path = "/";
  if (variant.startsWith("create")) path = "/deck/new";
  if (variant.startsWith("edit") || variant === "pending-edit-delete") path = `/deck/${deck.id}/edit`;
  if (variant.startsWith("import")) path = "/import";
  prepareApp(prepareListState(prepareReviewState(configuration, variant), variant));
  prepareExternalIO(variant, params);
  return renderRoutes(path);
}
