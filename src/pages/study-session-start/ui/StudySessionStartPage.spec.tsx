import "@/test/mockFirestorePersistence";
vi.mock("@/entities/auth/@x/study-session", () => ({ getAuthUid: () => "user-id" }));
import type { Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import type { Preferences } from "@/entities/preference";

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { clearStudySessions, getStudySession, useStudySession } from "@/entities/study-session";
import { actAsync } from "@/test/act";
import { createCard, createDeck, createPreferences } from "@/test/factories";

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
  getCardsByDeckId: () => mocks.cards,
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

  const openTags = () => userEvent.click(screen.getByText("Tags", { selector: "summary *" }));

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

    // When: Press Enter on the control that opens the tags.
    fireEvent.keyDown(screen.getByText("Tags", { selector: "summary *" }), { key: "Enter" });
    // Then: The session does not start.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();

    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    await openTags();
    fireEvent.keyDown(screen.getByRole("checkbox", { name: "tag" }), { key: "Enter" });
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();

    // When: Press Enter on the slider that limits the session size.
    fireEvent.keyDown(screen.getByRole("slider", { name: "Maximum cards" }), { key: "Enter" });
    // Then: The session does not start while the limit is being set.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();
    expect(getStudySession(deckId)).toBeUndefined();

    // When: Repeat Enter from a held key, then press Enter with Control, Alt and Meta outside the controls.
    fireEvent.keyDown(document.body, { key: "Enter", repeat: true });
    fireEvent.keyDown(document.body, { key: "Enter", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "Enter", altKey: true });
    fireEvent.keyDown(document.body, { key: "Enter", metaKey: true });
    // Then: The page stays open so the target count and options can be checked first.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();
    expect(getStudySession(deckId)).toBeUndefined();

    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(document.body, { key: "Enter" });
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Study session" })).toBeVisible();
    expect(screen.getByText(`Studying ${cardId}`)).toBeVisible();
  });

  it("returns to the deck list from Enter on the logo without starting a session", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderPage();

    // When: Press Enter on the logo, a role="button" element rather than a native button.
    fireEvent.keyDown(screen.getByRole("button", { name: "tango" }), { key: "Enter" });

    // Then: Only the logo's navigation runs, and no session is created.
    expect(await screen.findByRole("heading", { level: 1, name: "Deck list" })).toBeVisible();
    expect(getStudySession(deckId)).toBeUndefined();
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
    await openTags();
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
    await openTags();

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

  it("keeps the study tags, options and Start unchangeable while a start is pending", async () => {
    // Given: The start write stays pending until the test ends.
    let finishStart: (sessionId: string) => void = () => undefined;
    mocks.heldStart = new Promise((resolve) => {
      finishStart = resolve;
    });
    onTestFinished(() => finishStart("pending-session"));
    renderPage();
    await openTags();

    // When: Start the session.
    await userEvent.click(screen.getByRole("button", { name: "Start 1 card" }));

    // Then: The tags, the three study options and Start are disabled while waiting.
    expect(screen.getByRole("checkbox", { name: "tag" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Shuffle cards" })).toBeDisabled();
    expect(screen.getByRole("slider", { name: "Maximum cards" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Respect review schedule" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeDisabled();
  });

  it("[PLAYWRIGHT-STUDY-SESSION-START-49] keeps Start disabled with the reason while a start of an earlier visit is saved", async () => {
    // Given: A start is still being saved after its page was left.
    const write = Promise.withResolvers<string>();
    mocks.heldStart = write.promise;
    const view = renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Start 1 card" }));
    view.unmount();

    // When: The start page opens again and Enter is pressed.
    renderPage();
    fireEvent.keyDown(document.body, { key: "Enter" });

    // Then: The page explains the wait and starts nothing.
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeDisabled();
    expect(screen.getByText("Saving the study session you started…")).toBeVisible();

    // When: The save completes.
    await actAsync(async () => write.resolve("earlier-session"));

    // Then: Start is available again on the same page.
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeEnabled();
    expect(screen.queryByText("Saving the study session you started…")).not.toBeInTheDocument();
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
