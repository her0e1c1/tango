import "@/test/mockFirestorePersistence";
vi.mock("@/entities/auth/@x/study-session", () => ({ getAuthUid: () => "user-id" }));
import type { Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import type { Preferences } from "@/entities/preference";

import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { clearStudySessions, useStudySession } from "@/entities/study-session";
import { actAsync } from "@/test/act";
import { createCard, createDeck, createPreferences } from "@/test/factories";
import { restoreStudySession } from "@/test/utils/entityFixtures";

const mocks = vi.hoisted(() => ({
  preferences: null as unknown as Preferences,
  deck: null as Deck | null,
  cards: [] as Card[],
  tags: [] as string[],
  setDarkMode: vi.fn(),
  editDeck: vi.fn(() => Promise.resolve()),
  heldStart: null as Promise<string> | null,
}));

vi.mock("@/entities/card", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/card")>()),
  getCards: () => mocks.cards,
  useCards: () => mocks.cards,
  useCardsByDeckId: () => ({ cards: mocks.cards, tags: mocks.tags }),
}));
vi.mock("@/entities/auth", () => ({
  useAuth: () => ({ uid: "user-id", isAnonymous: false }),
  getAuthUid: () => "user-id",
}));
vi.mock("@/entities/deck", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/deck")>()),
  editDeck: mocks.editDeck,
  isDeckTagSelectionMatching: () => true,
  useDeck: () => mocks.deck ?? undefined,
  getDecks: () => (mocks.deck === null ? [] : [mocks.deck]),
}));
vi.mock("@/entities/preference", async (importOriginal) => ({
  studyPreferencesLimits: (await importOriginal<typeof import("@/entities/preference")>()).studyPreferencesLimits,
  updatePreferences: vi.fn(),
  usePreferences: () => mocks.preferences,
  getPreferences: () => mocks.preferences,
  setDarkMode: mocks.setDarkMode,
}));
vi.mock("@/entities/study-session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/entities/study-session")>();
  return {
    ...actual,
    startStudy: (...args: Parameters<typeof actual.startStudy>) => mocks.heldStart ?? actual.startStudy(...args),
  };
});
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

import { StudySessionStartPage } from "./StudySessionStartPage";

// Read the destination's public Entity state so navigation cannot hide a missing session mutation.
const StudySessionDestination = () => {
  const session = useStudySession("deck-id");
  return (
    <main>
      <h1>Study session</h1>
      <p>{session === undefined ? "No active session" : `Studying ${session.cardOrderIds.join(", ")}`}</p>
    </main>
  );
};

describe("PLAYWRIGHT-STUDY-SESSION-START-04 PLAYWRIGHT-STUDY-SESSION-START-02 PLAYWRIGHT-STUDY-SESSION-START-15 STUDY-SESSION-08 PLAYWRIGHT-STUDY-SESSION-START-05 PLAYWRIGHT-STUDY-SESSION-START-07 PLAYWRIGHT-STUDY-SESSION-START-10 PLAYWRIGHT-DECK-LIST-38 StudySessionStartPage", () => {
  const deckId = "deck-id";
  const cardId = "card-id";
  const renderPage = (path = `/deck/${deckId}/start`) =>
    render(
      <MemoryRouter initialEntries={["/previous", path]} initialIndex={1}>
        <Routes>
          <Route path="/previous" element={<h1>Previous page</h1>} />
          <Route path="/" element={<h1>Deck list</h1>} />
          <Route path="/deck/:id/start" element={<StudySessionStartPage />} />
          <Route path="/deck/:id/study" element={<StudySessionDestination />} />
        </Routes>
      </MemoryRouter>
    );

  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    clearStudySessions();
    mocks.preferences = createPreferences({ appearance: { darkMode: false }, study: { maxNumberOfCardsToLearn: 1 } });
    mocks.deck = createDeck({ id: deckId, name: "Japanese vocabulary" });
    mocks.cards = [createCard({ id: cardId, deckId })];
    mocks.tags = ["tag"];
    mocks.heldStart = null;
    vi.clearAllMocks();
  });

  it("composes route data, the application shell, and the study view", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `renderPage` with the prepared inputs.
    renderPage();

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeVisible();
    expect(screen.getByRole("button", { name: "tango" })).toBeVisible();
  });

  it("starts from Enter only outside interactive controls", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderPage();

    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(screen.getByRole("checkbox", { name: "tag" }), { key: "Enter" });
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();

    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(document.body, { key: "Enter" });
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Study session" })).toBeVisible();
    expect(screen.getByText(`Studying ${cardId}`)).toBeVisible();
  });

  it("updates the session size immediately when a tag filter changes", async () => {
    // Given: Prepare `tag` and any shared test state below.
    mocks.preferences = createPreferences({ appearance: { darkMode: false }, study: { maxNumberOfCardsToLearn: 0 } });
    mocks.cards = [
      createCard({ id: "easy-card", deckId, tags: ["other"] }),
      createCard({ id: "hard-card", deckId, tags: ["tag"] }),
    ];
    renderPage();

    expect(screen.getByRole("button", { name: "Start 2 cards" })).toBeVisible();
    const tag = screen.getByRole("checkbox", { name: "tag" });

    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(tag, { key: "Enter" });
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(tag);

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeVisible();
    expect(screen.getByText("1 card matches your filters.")).toBeVisible();
    expect(mocks.editDeck).toHaveBeenCalledWith("user-id", {
      id: deckId,
      studyFilter: { selectedTags: ["tag"], tagAndFilter: false },
    });
  });

  it("reveals additional tags and persists a newly selected tag", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.tags = Array.from({ length: 12 }, (_, index) => `tag-${index + 1}`);
    renderPage();

    expect(screen.queryByRole("checkbox", { name: "tag-12" })).not.toBeInTheDocument();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Show 4 more tags" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "tag-12" }));

    // Then: Verify the expected result in the assertions below.
    expect(mocks.editDeck).toHaveBeenCalledWith("user-id", {
      id: deckId,
      studyFilter: { selectedTags: ["tag-12"], tagAndFilter: false },
    });
  });

  it("creates a study session before navigating to it", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderPage();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Start 1 card" }));

    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Study session" })).toBeVisible();
    expect(screen.getByText(`Studying ${cardId}`)).toBeVisible();
  });

  it("PLAYWRIGHT-STUDY-SESSION-START-10 locks the controls until the new session is available", async () => {
    // Given: A previous session is still visible while the new start is saved.
    const session = {
      deckId,
      sessionId: "new-session",
      cardOrderIds: [cardId],
      currentIndex: 0,
      lastStudiedAt: 100,
      remote: { uid: "user-id", startedAt: 100 },
    };
    restoreStudySession({ ...session, sessionId: "previous-session", cardOrderIds: ["previous-card"] });
    const write = Promise.withResolvers<string>();
    mocks.heldStart = write.promise;
    onTestFinished(() => write.resolve(session.sessionId));
    renderPage();

    // When: Start the session and try to start again using the shortcut.
    await userEvent.click(screen.getByRole("button", { name: "Start 1 card" }));
    fireEvent.keyDown(document.body, { key: "Enter" });

    // Then: The tags, the three study options and Start are disabled while waiting.
    expect(screen.getByRole("checkbox", { name: "tag" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Shuffle cards" })).toBeDisabled();
    expect(screen.getByRole("slider", { name: "Maximum cards" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Respect review schedule" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeDisabled();

    // When: The write succeeds before the new session reaches the store.
    await actAsync(async () => {
      write.resolve(session.sessionId);
      await write.promise;
    });

    // Then: The page stays locked and does not open the previous session.
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "tag" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Shuffle cards" })).toBeDisabled();

    // When: The store receives the matching session.
    act(() => restoreStudySession(session));

    // Then: The destination displays the new session.
    expect(await screen.findByText(`Studying ${cardId}`)).toBeVisible();
  });

  it("uses current Cards and preferences when starting from the displayed filter draft", async () => {
    // Given: Prepare `start` and any shared test state below.
    renderPage();
    const start = screen.getByRole("button", { name: "Start 1 card" });
    mocks.cards = [createCard({ id: "latest-first", deckId }), createCard({ id: "latest-second", deckId })];
    mocks.preferences = createPreferences({ study: { shuffled: false, maxNumberOfCardsToLearn: 0 } });

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(start);

    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { name: "Study session" })).toBeVisible();
    expect(screen.getByText("Studying latest-first, latest-second")).toBeVisible();
  });

  it("stays on the start page when no cards match", () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.cards = [];
    renderPage();

    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(document.body, { key: "Enter" });

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Start 0 cards" })).toBeDisabled();
    expect(screen.queryByRole("heading", { level: 1, name: "Study session" })).not.toBeInTheDocument();
  });

  it("navigates with both recovery actions when the deck is unavailable", async () => {
    // Given: Prepare `view` and any shared test state below.
    mocks.deck = null;
    const view = renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Deck not found" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "tango" })).not.toBeInTheDocument();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Go home" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Deck list" })).toBeVisible();

    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Go back" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Previous page" })).toBeVisible();
  });

  it("rejects a route without a deck id", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `render` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() =>
      render(
        <MemoryRouter>
          <StudySessionStartPage />
        </MemoryRouter>
      )
    ).toThrowError("invalid deck id");
  });
});
