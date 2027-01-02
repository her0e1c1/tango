import "@/test/mockFirestorePersistence";
vi.mock("@/entities/auth/@x/study-session", () => ({ getAuthUid: () => mocks.uid }));
import * as studySessionApi from "@/entities/study-session";
import { getI18n } from "react-i18next";
import { setStudySessionIndex } from "@/entities/study-session";
import type { Preferences } from "@/entities/preference";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Link, MemoryRouter, Route, RouterProvider, Routes, useLoaderData } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { createCard, deleteCard } from "@/entities/card";
import { createDeck, deleteDeck } from "@/entities/deck";
import { clearStudySessions, getStudySession } from "@/entities/study-session";
import { startStudy } from "@/test/utils/entityFixtures";
import { actAsync } from "@/test/act";
import { ToastViewport } from "@/shared/ui/toast";
import { dismissToast } from "@/test/utils/toast";
import { createLocalCard, createLocalDeck, createPreferences } from "@/test/factories";

const mocks = vi.hoisted(() => ({
  deleteDeck: vi.fn(),
  downloadTextFile: vi.fn(),
  preferences: null as unknown as Preferences,
  setDarkMode: vi.fn(),
  uid: "user-id",
}));

vi.mock("@/entities/auth", () => ({ getAuthUid: () => mocks.uid, useAuth: () => ({ uid: mocks.uid }) }));
vi.mock("@/entities/deck", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/entities/deck")>();
  mocks.deleteDeck.mockImplementation(original.deleteDeck);

  return { ...original, deleteDeck: mocks.deleteDeck };
});
vi.mock("@/entities/preference", () => ({
  usePreferences: () => mocks.preferences,
  setDarkMode: mocks.setDarkMode,
}));
vi.mock("../model/actions/bootstrapSampleDeck", () => ({ bootstrapSampleDeck: () => undefined }));
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/shared/files", () => ({ downloadTextFile: mocks.downloadTextFile }));

import { DeckListPage } from "./DeckListPage";

const StudyDestination = () => {
  const session = useLoaderData<ReturnType<typeof getStudySession>>();
  return (
    <main>
      <h1>Study destination</h1>
      <p>Current card: {session?.cardOrderIds[session.currentIndex]}</p>
      <p>Last studied: {session?.lastStudiedAt}</p>
      <Link to="/">Back to decks</Link>
    </main>
  );
};

describe("PLAYWRIGHT-DECK-LIST-06 PLAYWRIGHT-DECK-LIST-28 PLAYWRIGHT-DECK-LIST-49 PLAYWRIGHT-CARD-LIST-48 PLAYWRIGHT-DECK-LIST-27 DECK-MANAGEMENT-02 PLAYWRIGHT-DECK-LIST-40 DECK-MANAGEMENT-04 PLAYWRIGHT-DECK-LIST-44 PLAYWRIGHT-DECK-VIEW-09 STUDY-SESSION-03 DeckListPage PLAYWRIGHT-DECK-LIST-01 PLAYWRIGHT-DECK-LIST-02 PLAYWRIGHT-DECK-LIST-12 PLAYWRIGHT-DECK-LIST-16 PLAYWRIGHT-DECK-LIST-18 PLAYWRIGHT-DECK-LIST-50 DECK-LIST-13", () => {
  const activeDeck = createLocalDeck({ id: "active-deck", name: "Active deck" });
  const freshDeck = createLocalDeck({ id: "fresh-deck", name: "Fresh deck" });
  const activeCard = createLocalCard({
    id: "active-card",
    deckId: activeDeck.id,
    frontText: "Active front",
    uniqueKey: "active-card",
  });
  const freshCard = createLocalCard({
    id: "fresh-card",
    deckId: freshDeck.id,
    frontText: "Fresh front",
    uniqueKey: "fresh-card",
  });
  const renderPage = () =>
    render(
      <>
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route path="/" element={<DeckListPage />} />
            <Route path="/deck/new" element={<h1>Deck creator destination</h1>} />
            <Route path="/settings" element={<h1>Settings destination</h1>} />
            <Route path="/import" element={<h1>Import destination</h1>} />
            <Route path="/deck/:id" element={<h1>Card list destination</h1>} />
            <Route path="/deck/:id/study" element={<h1>Study destination</h1>} />
            <Route path="/deck/:id/start" element={<h1>Study start destination</h1>} />
            <Route path="/deck/:id/view" element={<h1>Deck view destination</h1>} />
            <Route path="/deck/:id/edit" element={<h1>Deck editor destination</h1>} />
          </Routes>
        </MemoryRouter>
        <ToastViewport />
      </>
    );

  beforeEach(async () => {
    // Given: Establish the shared setup used by the following cases.
    dismissToast();
    clearStudySessions();
    mocks.deleteDeck.mockClear();
    mocks.downloadTextFile.mockReset();
    mocks.preferences = createPreferences({ appearance: { darkMode: false } });
    mocks.setDarkMode.mockReset();
    mocks.uid = "user-id";
    await createDeck("user-id", activeDeck);
    await createDeck("user-id", freshDeck);
    await createCard("user-id", activeCard);
    await createCard("user-id", freshCard);
    startStudy(activeDeck.id, [activeCard], mocks.preferences.study, mocks.uid);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows held-data counts and opens Study new without replacing an active session", async () => {
    // Given: The deck list shows two new cards and a separate active session.
    mocks.preferences = createPreferences({ useCardInterval: true });
    const session = getStudySession(activeDeck.id);
    renderPage();
    expect(screen.getByText("0 due · 2 new")).toBeVisible();
    // When: Open the explanation of the deck counts.
    await userEvent.click(screen.getByText("About counts"));
    // Then: It explains both the source of the counts and which study settings leave them unchanged.
    expect(
      screen.getByText(
        "Counts use data currently held on this device and saved filters. Maximum cards and shuffle do not change these counts."
      )
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue Active deck" })).toBeVisible();
    expect(screen.getByText("Studying · Card 1 of 1")).toBeVisible();
    // When: Choose to study new cards in the other deck.
    await userEvent.click(screen.getByRole("button", { name: "Study new cards in Fresh deck" }));
    // Then: Study setup opens without creating or replacing either session.
    expect(screen.getByRole("heading", { name: "Study start destination" })).toBeVisible();
    expect(getStudySession(freshDeck.id)).toBeUndefined();
    expect(getStudySession(activeDeck.id)).toEqual(session);
  });

  it("navigates from each visible Deck action", async () => {
    // Given: Prepare `view` and any shared test state below.
    let view = renderPage();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open cards in Active deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Card list destination" })).toBeVisible();

    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();
    view = renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Study destination" })).toBeVisible();

    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();
    view = renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Study Fresh deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Study start destination" })).toBeVisible();

    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Fresh deck" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Deck editor destination" })).toBeVisible();
  });

  it.each([
    ["View cards in Active deck", "Deck view destination"],
    ["View cards in Fresh deck", "Deck view destination"],
    ["Create deck", "Deck creator destination"],
    ["Import decks", "Import destination"],
  ])("navigates from the %s list action", async (label, destination) => {
    // Given: Use this case's inputs and any shared test setup.
    renderPage();

    // When: Exercise `userEvent.click` with the prepared inputs.
    if (label.startsWith("View cards")) {
      await userEvent.click(
        screen.getByRole("button", { name: `Open actions for ${label.replace("View cards in ", "")}` })
      );
      await userEvent.click(screen.getByRole("menuitem", { name: "View" }));
    } else {
      await userEvent.click(screen.getByRole("button", { name: "Add" }));
      await userEvent.click(screen.getByRole("menuitem", { name: label }));
    }

    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: destination })).toBeVisible();
  });

  it.each(["latest-user", ""])("rejects deleting a Deck after identity changes at confirmation (%s)", async (uid) => {
    // Given: Prepare `trigger` and any shared test state below.
    renderPage();

    const trigger = screen.getByRole("button", { name: "Open actions for Fresh deck" });
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Open cards in Fresh deck" })).toBeVisible();
    expect(trigger).toHaveFocus();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    mocks.uid = uid;
    await userEvent.click(screen.getByRole("button", { name: "Delete deck" }));

    // Then: Verify the expected result in the assertions below.
    expect(mocks.deleteDeck).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.getByRole("button", { name: "Open cards in Fresh deck" })).toBeVisible();
  });

  it("refreshes recency before Continue navigates while preserving the current card", async () => {
    // Given: Prepare `nextCard`, `now`, `router` and any shared test state below.
    const nextCard = createLocalCard({ id: "next-card", deckId: activeDeck.id, uniqueKey: "next-card" });
    await createCard("user-id", nextCard);
    const now = vi.spyOn(Date, "now").mockReturnValue(1000);
    startStudy(activeDeck.id, [activeCard, nextCard], { ...mocks.preferences.study, shuffled: false }, mocks.uid);
    void setStudySessionIndex(activeDeck.id, 1);
    now.mockReturnValue(2000);
    startStudy(freshDeck.id, [freshCard], mocks.preferences.study, mocks.uid);
    const router = createMemoryRouter([
      { path: "/", element: <DeckListPage /> },
      {
        path: "/deck/:id/study",
        loader: () => getStudySession(activeDeck.id),
        element: <StudyDestination />,
      },
    ]);
    render(<RouterProvider router={router} />);
    expect(
      screen.getAllByRole("button", { name: /^Continue / }).map((button) => button.getAttribute("aria-label"))
    ).toEqual(["Continue Fresh deck", "Continue Active deck"]);

    now.mockReturnValue(3000);
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));

    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { name: "Study destination" })).toBeVisible();
    expect(screen.getByText("Current card: next-card")).toBeVisible();
    expect(screen.getByText("Last studied: 3000")).toBeVisible();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("link", { name: "Back to decks" }));

    // Then: Verify the expected result in the assertions below.
    expect(
      screen.getAllByRole("button", { name: /^Continue / }).map((button) => button.getAttribute("aria-label"))
    ).toEqual(["Continue Active deck", "Continue Fresh deck"]);
  });

  it.each(["identity change", "unmount"])(
    "[PLAYWRIGHT-DECK-LIST-46] cancels Continue navigation after a queued %s",
    async (change) => {
      // Given: Prepare `router`, `view` and any shared test state below.
      const router = createMemoryRouter([
        { path: "/", element: <DeckListPage /> },
        { path: "/deck/:id/study", element: <h1>Study destination</h1> },
      ]);
      const view = render(<RouterProvider router={router} />);
      queueMicrotask(() => {
        if (change === "identity change") mocks.uid = "other-user";
        else view.unmount();
      });
      // When: Exercise `fireEvent.click` with the prepared inputs.
      fireEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));
      await actAsync(async () => {
        await Promise.resolve();
      });
      // Then: Verify the expected result in the assertions below.
      expect(router.state.location.pathname).toBe("/");
    }
  );

  it.each([
    ["en", "Continue Active deck", "Continue Fresh deck", "Resuming study…"],
    ["ja", "Active deckの学習を続ける", "Fresh deckの学習を続ける", "学習を再開しています…"],
  ])(
    "PLAYWRIGHT-DECK-LIST-38 accepts only the first Continue while saving (%s)",
    async (language, firstName, otherName, message) => {
      // Given: Two resumable Decks and a delayed first save through the Page's Entity boundary.
      await getI18n().changeLanguage(language);
      startStudy(freshDeck.id, [freshCard], mocks.preferences.study, mocks.uid);
      const otherSession = getStudySession(freshDeck.id);
      const write = Promise.withResolvers<void>();
      const originalTouch = studySessionApi.touchStudySession;
      vi.spyOn(studySessionApi, "touchStudySession")
        .mockImplementationOnce(async (id) => {
          await write.promise;
          await originalTouch(id);
        })
        .mockRejectedValue(new Error("An additional Continue was accepted"));
      renderPage();
      const first = screen.getByRole("button", { name: firstName });
      const other = screen.getByRole("button", { name: otherName });

      // When: Repeat the same and another Deck's activation before React can paint the pending state.
      await actAsync(async () => {
        fireEvent.click(first);
        fireEvent.click(first);
        fireEvent.click(other);
      });

      // Then: Only the original operation is pending, with accessible feedback and no rejected-repeat toast.
      expect(first).toBeDisabled();
      expect(other).toBeDisabled();
      expect(first).toHaveAttribute("aria-busy", "true");
      expect(first).toHaveAccessibleDescription(message);
      expect(screen.getByText(message)).toHaveAttribute("role", "status");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Study destination" })).not.toBeInTheDocument();

      // When: The accepted save succeeds.
      await actAsync(async () => write.resolve());

      // Then: Only the first Deck is resumed, and the other session is untouched.
      expect(await screen.findByRole("heading", { name: "Study destination" })).toBeVisible();
      expect(getStudySession(freshDeck.id)).toEqual(otherSession);
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    }
  );

  it("PLAYWRIGHT-DECK-LIST-39 opens the accepted session with a warning when its time cannot be saved", async () => {
    // Given: Two resumable Decks and a delayed failing Continue.
    startStudy(freshDeck.id, [freshCard], mocks.preferences.study, mocks.uid);
    const firstSession = getStudySession(activeDeck.id);
    const write = Promise.withResolvers<void>();
    const originalTouch = studySessionApi.touchStudySession;
    const touch = vi.spyOn(studySessionApi, "touchStudySession").mockReturnValueOnce(write.promise);
    const router = createMemoryRouter([
      { path: "/", element: <DeckListPage /> },
      { path: "/deck/:id/study", element: <h1>Study destination</h1> },
    ]);
    render(
      <>
        <RouterProvider router={router} />
        <ToastViewport />
      </>
    );

    // When: Continue is activated repeatedly while its first save waits.
    await actAsync(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));
      fireEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));
      fireEvent.click(screen.getByRole("button", { name: "Continue Fresh deck" }));
    });
    await actAsync(async () => write.reject(new Error("Save rejected")));

    // Then: The rejection is announced, and only the accepted Deck opens with its session unchanged.
    expect(router.state.location.pathname).toBe(`/deck/${activeDeck.id}/study`);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(touch).toHaveBeenCalledOnce();
    expect(getStudySession(activeDeck.id)).toEqual(firstSession);

    // When: The user returns to the list.
    await actAsync(() => router.navigate("/"));

    // Then: Both sessions can be continued.
    expect(screen.getByRole("button", { name: "Continue Active deck" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Continue Fresh deck" })).toBeEnabled();
    expect(screen.queryByText("Resuming study…")).not.toBeInTheDocument();

    // When: The user continues the other Deck after recovery.
    touch.mockImplementation(originalTouch);
    await userEvent.click(screen.getByRole("button", { name: "Continue Fresh deck" }));

    // Then: The newly selected Deck opens without changing the original session.
    await waitFor(() => expect(router.state.location.pathname).toBe(`/deck/${freshDeck.id}/study`));
    expect(getStudySession(activeDeck.id)).toEqual(firstSession);
  });

  it("PLAYWRIGHT-DECK-LIST-38 keeps pending acceptance across a list revisit without stale navigation", async () => {
    // Given: A delayed Continue and a separate Deck that remains available for browsing.
    startStudy(freshDeck.id, [freshCard], mocks.preferences.study, mocks.uid);
    const write = Promise.withResolvers<void>();
    vi.spyOn(studySessionApi, "touchStudySession").mockReturnValueOnce(write.promise);
    const router = createMemoryRouter([
      { path: "/", element: <DeckListPage /> },
      { path: "/deck/:id", element: <Link to="/">Back to decks</Link> },
      { path: "/deck/:id/study", element: <h1>Study destination</h1> },
    ]);
    render(<RouterProvider router={router} />);

    // When: Leave through another Deck and return before the accepted Continue settles.
    await userEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));
    expect(screen.getByRole("button", { name: "Open cards in Active deck" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Open cards in Fresh deck" }));
    await userEvent.click(screen.getByRole("link", { name: "Back to decks" }));

    // Then: Reentry does not accept another Continue or hide the pending feedback.
    expect(screen.getByRole("button", { name: "Continue Active deck" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Continue Fresh deck" })).toBeDisabled();
    expect(screen.getByText("Resuming study…")).toHaveAttribute("role", "status");

    // When: The original Page's operation finishes after reentry.
    await actAsync(async () => write.resolve());

    // Then: The new visit remains on the list and allows an explicit Continue.
    expect(router.state.location.pathname).toBe("/");
    expect(screen.getByRole("button", { name: "Continue Active deck" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Continue Fresh deck" })).toBeEnabled();
  });

  it.each(["fails", "succeeds"])(
    "[PLAYWRIGHT-DECK-LIST-46] stays on the list when the session ends before its save %s",
    async (result) => {
      // Given: Continue waits for its save.
      const write = Promise.withResolvers<void>();
      vi.spyOn(studySessionApi, "touchStudySession").mockReturnValueOnce(write.promise);
      const router = createMemoryRouter([
        { path: "/", element: <DeckListPage /> },
        { path: "/deck/:id/study", element: <h1>Study destination</h1> },
      ]);
      render(<RouterProvider router={router} />);
      await userEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));

      // When: The session ends, as on another device, before the save settles.
      act(() => clearStudySessions());
      await actAsync(async () => {
        if (result === "fails") write.reject(new Error("Save rejected"));
        else write.resolve();
      });

      // Then: No study screen without a session opens.
      expect(router.state.location.pathname).toBe("/");
      expect(screen.getByRole("button", { name: "Study Active deck" })).toBeVisible();
    }
  );

  it("PLAYWRIGHT-DECK-LIST-38 PLAYWRIGHT-DECK-LIST-46 isolates a new account's pending Continue from an old result", async () => {
    // Given: The original account has a pending Continue and the next account will also wait.
    const oldWrite = Promise.withResolvers<void>();
    const newWrite = Promise.withResolvers<void>();
    vi.spyOn(studySessionApi, "touchStudySession")
      .mockReturnValueOnce(oldWrite.promise)
      .mockReturnValueOnce(newWrite.promise);
    const view = renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Continue Active deck" }));

    // When: Switch accounts and start a new Continue before the old result arrives.
    view.unmount();
    mocks.uid = "other-user";
    clearStudySessions();
    await createDeck(mocks.uid, freshDeck);
    await createCard(mocks.uid, freshCard);
    startStudy(freshDeck.id, [freshCard], mocks.preferences.study, mocks.uid);
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Continue Fresh deck" }));
    await actAsync(async () => oldWrite.reject(new Error("Old account save rejected")));

    // Then: The old account's failure neither notifies nor unlocks the current pending operation.
    expect(screen.getByRole("button", { name: "Continue Fresh deck" })).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Study destination" })).not.toBeInTheDocument();

    // When: The current account's accepted Continue completes.
    await actAsync(async () => newWrite.resolve());

    // Then: Its own result can navigate normally.
    expect(await screen.findByRole("heading", { name: "Study destination" })).toBeVisible();
  });

  it("downloads a visible Deck", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderPage();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Fresh deck" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Download" }));

    // Then: Verify the expected result in the assertions below.
    expect(mocks.downloadTextFile).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      "Fresh deck.csv",
      "text/plain;charset=utf-8"
    );
  });

  it("explains why a Deck without Cards is not downloaded", async () => {
    // Given: The only Card of one Deck has been deleted.
    await deleteCard("user-id", freshCard.id);
    renderPage();

    // When: Choose Download for that Deck.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Fresh deck" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Download" }));

    // Then: The reason appears and no file is saved.
    expect(screen.getByRole("alert")).toHaveTextContent("This deck has no cards to download.");
    expect(mocks.downloadTextFile).not.toHaveBeenCalled();
  });

  it("moves focus to the heading after a deletion", async () => {
    // Given: Two Decks are listed.
    renderPage();
    // When: One of them is deleted.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Fresh deck" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete deck" }));
    // Then: The heading of the list has focus.
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Decks" })).toHaveFocus());
  });

  it("closes a failed deletion and retries after reopening the same Deck", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.deleteDeck.mockRejectedValueOnce(new Error("delete failed"));
    renderPage();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Fresh deck" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete deck" }));

    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByText("Unable to delete this deck. Check your connection and try again.")).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to delete this deck. Check your connection and try again."
    );
    expect(screen.queryByRole("alertdialog", { name: "Delete deck?" })).not.toBeInTheDocument();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Fresh deck" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete deck" }));

    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(screen.queryByRole("alertdialog", { name: "Delete deck?" })).not.toBeInTheDocument());
    expect(mocks.deleteDeck).toHaveBeenCalledTimes(2);
  });

  it("navigates from both route shortcuts", async () => {
    // Given: Prepare `view` and any shared test state below.
    const view = renderPage();
    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(window, { key: "s" });
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Settings destination" })).toBeVisible();

    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();
    renderPage();
    fireEvent.keyDown(window, { key: "i" });
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Import destination" })).toBeVisible();
  });

  it("PLAYWRIGHT-DECK-LIST-53 ignores route shortcuts while the deletion dialog is open", async () => {
    // Given: The deletion of one deck waits for confirmation.
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Fresh deck" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    // When: Press both route shortcuts.
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.keyDown(window, { key: "i" });
    // Then: The dialog stays open on the deck list.
    expect(screen.getByRole("alertdialog", { name: "Delete deck?" })).toBeVisible();
    // When: Cancel the deletion and press the Settings shortcut again.
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(window, { key: "s" });
    // Then: Settings opens.
    expect(await screen.findByRole("heading", { level: 1, name: "Settings destination" })).toBeVisible();
  });

  it("renders an empty list after all Decks are removed", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.preferences.loadSample = false;
    await deleteDeck("user-id", activeDeck.id);
    await deleteDeck("user-id", freshDeck.id);
    // When: Exercise `renderPage` with the prepared inputs.
    renderPage();

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Decks" })).toBeVisible();
    expect(screen.getByText("0 decks")).toBeVisible();
    expect(screen.getByRole("button", { name: "tango" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "No decks yet" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Create deck" })).toBeVisible();
  });
});
