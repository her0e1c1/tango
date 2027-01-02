import type { Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import type { Preferences } from "@/entities/preference";

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ToastViewport } from "@/shared/ui/toast";
import { dismissToast } from "@/test/utils/toast";
import { actAsync } from "@/test/act";
import { createCard, createDeck, createPreferences } from "@/test/factories";

const mocks = vi.hoisted(() => ({
  deleteCard: vi.fn(),
  editDeck: vi.fn(),
  getAuthUid: vi.fn<() => string>(),
  deck: undefined as Deck | undefined,
  cards: [] as Card[],
  preferences: undefined as Preferences | undefined,
}));

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/entities/auth", () => ({
  useAuth: () => ({ uid: "user-id" }),
  getAuthUid: mocks.getAuthUid,
}));
vi.mock("@/entities/card", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/card")>()),
  deleteCard: mocks.deleteCard,
  findCardById: (id: string) => mocks.cards.find((candidate) => candidate.id === id),
  useCards: () => mocks.cards,
  useCardsByDeckId: () => ({
    cards: mocks.cards,
    tags: [...new Set(mocks.cards.flatMap((candidate) => candidate.tags))],
  }),
}));
vi.mock("@/entities/deck", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/deck")>()),
  editDeck: mocks.editDeck,
  useDeck: () => mocks.deck,
  getDecks: () => (mocks.deck ? [mocks.deck] : []),
}));
vi.mock("@/entities/preference", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/preference")>()),
  usePreferences: () => mocks.preferences,
}));
import { CardListPage } from "./CardListPage";

const deck = createDeck({
  id: "deck-id",
  category: "raw",
  cardFilter: { selectedTags: ["typescript", "react"], tagAndFilter: false },
});
const card = createCard({
  id: "card-id",
  deckId: deck.id,
  frontText: "Front",
  backText: "Back",
  tags: ["typescript", "react"],
});

interface RenderCardListOptions {
  deck: Deck;
  cards: Card[];
  preferences: Preferences;
}

const defaultOptions: RenderCardListOptions = {
  deck,
  cards: [card],
  preferences: createPreferences({ appearance: { darkMode: false } }),
};

const createCardListPage = (deckId: string) => (
  <>
    <MemoryRouter initialEntries={[`/deck/${deckId}`]}>
      <Routes>
        <Route path="/" element={<h1>Deck list destination</h1>} />
        <Route path="/settings" element={<h1>Settings destination</h1>} />
        <Route path="/deck/:id" element={<CardListPage />} />
        <Route path="/card/:id/edit" element={<h1>Card editor destination</h1>} />
      </Routes>
    </MemoryRouter>
    <ToastViewport />
  </>
);

const renderCardList = (overrides: Partial<RenderCardListOptions> = {}) => {
  const options = { ...defaultOptions, ...overrides };
  mocks.deck = options.deck;
  mocks.cards = options.cards;
  mocks.preferences = options.preferences;

  return render(createCardListPage(options.deck.id));
};

const startListMutation = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Open actions for Front" }));
  await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete card" }));
};

const staleMutationCases = [
  { mutation: "deletion", outcome: "success" },
  { mutation: "deletion", outcome: "failure" },
] as const;

describe("PLAYWRIGHT-CARD-LIST-35 CARD-MANAGEMENT-02 CARD-MANAGEMENT-08 PLAYWRIGHT-CARD-LIST-44 CARD-LIST-ACTIONS-01 PLAYWRIGHT-CARD-LIST-26 PLAYWRIGHT-CARD-LIST-27 PLAYWRIGHT-CARD-LIST-12 PLAYWRIGHT-CARD-LIST-13 PLAYWRIGHT-CARD-LIST-28 PLAYWRIGHT-CARD-LIST-33 PLAYWRIGHT-CARD-LIST-30 PLAYWRIGHT-CARD-LIST-68 PLAYWRIGHT-CARD-LIST-69 CardListPage interactions", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    dismissToast();
    vi.clearAllMocks();
    mocks.getAuthUid.mockReturnValue("user-id");
    mocks.deleteCard.mockResolvedValue(undefined);
    mocks.editDeck.mockImplementation((_uid, patch) => {
      if (mocks.deck) mocks.deck = { ...mocks.deck, ...patch };
      return Promise.resolve();
    });
  });

  it("sorts by creation time with stable ties and restores the live standard order without writes", async () => {
    // Given: Prepare `oldest`, `newest`, `tied` and any shared test state below.
    const oldest = createCard({ ...card, createdAt: 1000, updatedAt: 9000 });
    const newest = createCard({ ...card, id: "new", frontText: "New", createdAt: 3000 });
    const tied = createCard({ ...card, id: "tie", frontText: "Tie", createdAt: 3000 });
    const source = [oldest, newest, tied];
    const view = renderCardList({ cards: source });
    const names = () =>
      screen
        .getAllByRole("button", { name: /^View / })
        .map((button) => button.getAttribute("aria-label")?.replace(/^View /, ""));
    expect(names()).toEqual(["Front", "New", "Tie"]);
    // When: Exercise `userEvent.selectOptions` with the prepared inputs.
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Sort order" }), "newest");
    // Then: Verify the expected result in the assertions below.
    expect(names()).toEqual(["New", "Tie", "Front"]);
    expect(source.map(({ id }) => id)).toEqual([oldest.id, newest.id, tied.id]);
    expect(screen.getByText("3 cards")).toBeVisible();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "View Front" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("dialog", { name: oldest.frontText })).toHaveTextContent(oldest.backText);
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Close card" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("combobox", { name: "Sort order" })).toHaveValue("newest");

    mocks.cards = [
      oldest,
      { ...tied, frontText: "Updated tie" },
      createCard({ ...card, id: "added", frontText: "Added", createdAt: 4000 }),
    ];
    // When: Exercise `view.rerender` with the prepared inputs.
    view.rerender(createCardListPage(deck.id));
    // Then: Verify the expected result in the assertions below.
    expect(names()).toEqual(["Added", "Updated tie", "Front"]);
    // When: Exercise `userEvent.selectOptions` with the prepared inputs.
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Sort order" }), "standard");
    // Then: Verify the expected result in the assertions below.
    expect(names()).toEqual(["Front", "Updated tie", "Added"]);
    expect(mocks.editDeck).not.toHaveBeenCalled();
    expect(mocks.deleteCard).not.toHaveBeenCalled();
  });

  it("retains sorting for empty filtered results and permits sorting during filter autosave", async () => {
    // Given: Prepare `saving` and any shared test state below.
    const saving = Promise.withResolvers<void>();
    mocks.editDeck.mockReturnValue(saving.promise);
    renderCardList({ cards: [{ ...card, tags: ["typescript"] }] });
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByText("Filters"));
    await userEvent.click(screen.getByRole("checkbox", { name: "typescript" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("0 cards")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add card" })).toBeEnabled();
    const sort = screen.getByRole("combobox", { name: "Sort order" });
    expect(sort).toBeEnabled();
    // When: Exercise `userEvent.selectOptions` with the prepared inputs.
    await userEvent.selectOptions(sort, "newest");
    await actAsync(async () => {
      saving.resolve();
      await saving.promise;
    });
    await userEvent.click(screen.getByRole("checkbox", { name: "typescript" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("button", { name: "View Front" })).toBeVisible();
    expect(sort).toHaveValue("newest");
    expect(screen.getByRole("checkbox", { name: "typescript" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "react" })).toBeVisible();
  });

  it("searches while a filter is being saved and follows Card updates without other writes", async () => {
    // Given: A tag change is still being saved.
    const saving = Promise.withResolvers<void>();
    mocks.editDeck.mockReturnValue(saving.promise);
    const other = createCard({ ...card, id: "other", frontText: "Other", backText: "Second answer" });
    const view = renderCardList({ cards: [card, other] });
    await userEvent.click(screen.getByRole("button", { name: "Remove react filter" }));
    const search = screen.getByRole("searchbox", { name: "Search front or back" });
    // When: Text with both route shortcut letters is typed.
    await userEvent.type(search, "Second ans");
    await userEvent.type(search, "t");
    // Then: The Page stays open and explains that nothing matches.
    expect(search).toHaveValue("Second anst");
    expect(screen.getByRole("heading", { name: "No cards match your search" })).toBeVisible();
    // When: The last letter is removed.
    await userEvent.type(search, "{Backspace}");
    // Then: The Card with that answer is shown, usable and counted.
    expect(screen.getByRole("button", { name: "View Other" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Open actions for Other" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "View Front" })).not.toBeInTheDocument();
    expect(screen.getByText("1 card")).toBeVisible();
    // When: Another client gives the first Card a matching answer.
    mocks.cards = [{ ...card, backText: "A second answer" }, other];
    view.rerender(createCardListPage(deck.id));
    // Then: Both Cards match, and searching saved nothing.
    expect(screen.getAllByRole("button", { name: /^View / })).toHaveLength(2);
    expect(mocks.editDeck).toHaveBeenCalledOnce();
    expect(mocks.deleteCard).not.toHaveBeenCalled();
    await actAsync(async () => {
      saving.resolve();
      await saving.promise;
    });
  });

  it("keeps the filter panel open while the first tag is selected and saved", async () => {
    // Given: Two Cards have different tags, no tag is selected and the filter panel is open.
    const other = createCard({ id: "other-id", deckId: deck.id, frontText: "Other", tags: ["react"] });
    renderCardList({
      deck: { ...deck, cardFilter: { selectedTags: [], tagAndFilter: false } },
      cards: [{ ...card, tags: ["typescript"] }, other],
    });
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    // When: Select the first tag.
    await userEvent.click(screen.getByRole("checkbox", { name: "typescript" }));
    // Then: One Card remains and the panel stays open for the next choice.
    await waitFor(() => expect(screen.getByRole("button", { name: "View Front" })).toBeEnabled());
    expect(screen.queryByRole("button", { name: "View Other" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Filters/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("checkbox", { name: "typescript" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "react" })).toBeVisible();
  });

  it("removes a selected tag via keyboard, keeps focus on the remaining chip, and continues Tab navigation", async () => {
    // Given: Prepare `user`, `otherMatchingCard`, `typescriptChip` and any shared test state below.
    const user = userEvent.setup();
    const otherMatchingCard = createCard({
      id: "card-2",
      deckId: deck.id,
      frontText: "Second card",
      backText: "Back 2",
      tags: ["typescript", "react"],
    });
    renderCardList({ cards: [card, otherMatchingCard] });

    const typescriptChip = screen.getByRole("button", { name: "Remove typescript filter" });
    typescriptChip.focus();
    expect(typescriptChip).toHaveFocus();

    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard("{Enter}");

    const reactChip = screen.getByRole("button", { name: "Remove react filter" });
    // Then: Verify the expected result in the assertions below.
    expect(reactChip).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Remove typescript filter" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View Front" })).toBeVisible();
    expect(screen.getByRole("button", { name: "View Second card" })).toBeVisible();

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "View Front" })).toHaveFocus();

    expect(mocks.editDeck).toHaveBeenCalledWith("user-id", {
      id: deck.id,
      cardFilter: { selectedTags: ["react"], tagAndFilter: false },
    });
  });

  it("removes the final selected tag via keyboard and moves focus to the closed Filters button", async () => {
    // Given: Prepare `user`, `reactChip` and any shared test state below.
    const user = userEvent.setup();
    renderCardList({ deck: { ...deck, cardFilter: { selectedTags: ["react"], tagAndFilter: false } } });

    const reactChip = screen.getByRole("button", { name: "Remove react filter" });
    reactChip.focus();
    expect(reactChip).toHaveFocus();

    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard(" ");

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("button", { name: "Remove react filter" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Filters\s*No filters$/ })).toHaveFocus();

    expect(mocks.editDeck).toHaveBeenCalledWith("user-id", {
      id: deck.id,
      cardFilter: { selectedTags: [], tagAndFilter: false },
    });
  });

  it("keeps chips usable during autosave and does not steal focus when saving finishes", async () => {
    // Given: Prepare `resolveSave`, `user`, `typescriptChip` and any shared test state below.
    let resolveSave: () => void = vi.fn();
    mocks.editDeck.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        })
    );
    const user = userEvent.setup();
    renderCardList();

    const typescriptChip = screen.getByRole("button", { name: "Remove typescript filter" });
    typescriptChip.focus();
    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard("{Enter}");

    const reactChip = screen.getByRole("button", { name: "Remove react filter" });
    // Then: Verify the expected result in the assertions below.
    expect(reactChip).toHaveFocus();
    expect(reactChip).toBeEnabled();
    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard("{Enter}");

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("button", { name: "Remove react filter" })).not.toBeInTheDocument();

    const settingsButton = screen.getByRole("button", { name: "Open settings" });
    // When: Exercise `settingsButton.focus` with the prepared inputs.
    settingsButton.focus();
    // Then: Verify the expected result in the assertions below.
    expect(settingsButton).toHaveFocus();

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      if (mocks.deck) mocks.deck = { ...mocks.deck, cardFilter: { selectedTags: [], tagAndFilter: false } };
      resolveSave();
      await Promise.resolve();
    });

    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(screen.getByRole("button", { name: "View Front" })).toBeEnabled());
    expect(settingsButton).toHaveFocus();
    expect(mocks.editDeck).toHaveBeenLastCalledWith("user-id", {
      id: deck.id,
      cardFilter: { selectedTags: [], tagAndFilter: false },
    });
  });

  it("preserves focus and does not alter filter state when tabbing through tags without removing them", async () => {
    // Given: Prepare `user`, `typescriptChip` and any shared test state below.
    const user = userEvent.setup();
    renderCardList();

    const typescriptChip = screen.getByRole("button", { name: "Remove typescript filter" });
    typescriptChip.focus();
    expect(typescriptChip).toHaveFocus();

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    const reactChip = screen.getByRole("button", { name: "Remove react filter" });
    // Then: Verify the expected result in the assertions below.
    expect(reactChip).toHaveFocus();

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab({ shift: true });
    // Then: Verify the expected result in the assertions below.
    expect(typescriptChip).toHaveFocus();

    expect(mocks.editDeck).not.toHaveBeenCalled();
  });

  it("coordinates Card view and edit navigation", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderCardList();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "View Front" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("tabpanel", { name: "Back" })).toHaveTextContent("Back");
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Close card" }));

    await userEvent.click(screen.getByRole("button", { name: "Open actions for Front" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { level: 1, name: "Card editor destination" })).toBeVisible();
  });

  it("renders a language Card answer in the overlay", async () => {
    // Given: Prepare `languageCard` and any shared test state below.
    const languageCard = createCard({ ...card, backText: "const answer = 42;", tags: ["typescript"] });
    renderCardList({
      deck: { ...deck, cardFilter: { selectedTags: ["typescript"], tagAndFilter: false } },
      cards: [languageCard],
      preferences: createPreferences({ appearance: { darkMode: true } }),
    });

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "View Front" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("dialog", { name: languageCard.frontText })).toHaveTextContent(languageCard.backText);
  });

  it("[PLAYWRIGHT-CARD-LIST-114] moves between Cards with the arrow keys only from the text itself", async () => {
    // Given: The first of two Cards is open on a back made of code.
    // jsdom has no layout, so it does not implement the scrolling to the shown Card's row.
    Element.prototype.scrollIntoView = vi.fn();
    renderCardList({
      cards: [
        createCard({ ...card, id: "first", frontText: "First", backText: "const first = 1;", tags: ["typescript"] }),
        createCard({ ...card, id: "second", frontText: "Second" }),
      ],
    });
    await userEvent.click(screen.getByRole("button", { name: "View First" }));
    const back = screen.getByRole("tabpanel", { name: "Back" });
    expect(back).toHaveFocus();
    // When: An arrow key reaches the code, or comes with a modifier.
    fireEvent.keyDown(within(back).getByRole("code"), { key: "ArrowRight" });
    for (const modifier of ["ctrlKey", "altKey", "metaKey", "shiftKey"]) {
      fireEvent.keyDown(back, { key: "ArrowRight", [modifier]: true });
    }
    // Then: The same Card stays open.
    expect(screen.getByRole("dialog", { name: "First" })).toBeVisible();
    for (const [key, name] of [
      ["ArrowLeft", "First"],
      ["ArrowRight", "Second"],
      ["ArrowRight", "Second"],
      ["ArrowLeft", "First"],
    ] as const) {
      // When: The arrow key is pressed on the focused text.
      await userEvent.keyboard(`{${key}}`);
      // Then: The Card in that direction shows, if there is one, and its text keeps focus.
      expect(screen.getByRole("dialog", { name })).toBeVisible();
      expect(screen.getByRole("tabpanel")).toHaveFocus();
    }
    expect(screen.getByRole("tabpanel", { name: "Front" })).toHaveTextContent("First");
  });

  it("[PLAYWRIGHT-CARD-LIST-35] keeps Tab inside the preview and returns focus to the row on Escape", async () => {
    // Given: A Card is open on its back, so the Front tab before the Back tab is not a Tab stop.
    renderCardList();
    const opener = screen.getByRole("button", { name: /^View / });
    await userEvent.click(opener);
    const preview = within(screen.getByRole("dialog"));
    const selectedTab = preview.getByRole("tab", { name: "Back" });
    const lastControl = preview.getByRole("button", { name: "Next card" });
    selectedTab.focus();
    // When: Shift+Tab leaves the first Tab stop.
    await userEvent.tab({ shift: true });
    // Then: The last control of the preview has the focus.
    expect(lastControl).toHaveFocus();
    // When: Tab leaves the last control.
    await userEvent.tab();
    // Then: The first Tab stop has the focus again.
    expect(selectedTab).toHaveFocus();
    // When: Escape is pressed.
    await userEvent.keyboard("{Escape}");
    // Then: The preview is closed and the focus is on the row that opened it.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("[PLAYWRIGHT-CARD-LIST-83] renders a math front without taking over the footnote links of the back", async () => {
    // Given: Both sides of a math Card have a formula and a footnote.
    renderCardList({
      deck: createDeck({ id: "deck-id", category: "math" }),
      cards: [
        createCard({
          id: "card-id",
          deckId: "deck-id",
          frontText: "Area $a^2$[^1]\n\n[^1]: Front note",
          backText: "Side $a$[^1]\n\n[^1]: Back note",
          tags: [],
        }),
      ],
    });
    // When: The Card opens on its back.
    await userEvent.click(screen.getByRole("button", { name: /^View Area/ }));
    const preview = within(screen.getByRole("dialog"));
    // Then: The only footnote in the document is the back's.
    expect(screen.getByText("Back note")).toBeVisible();
    expect(screen.queryByText("Front note")).not.toBeInTheDocument();
    // When: The front is shown.
    await userEvent.click(preview.getByRole("tab", { name: "Front" }));
    // Then: Its formula and footnote are rendered instead of their notation.
    const front = preview.getByRole("tabpanel", { name: "Front" });
    expect(within(front).getByRole("math").textContent).toContain("a^2");
    expect(within(front).getByText("Front note")).toBeVisible();
    expect(front).not.toHaveTextContent("$");
  });

  it.each([true, false])(
    "keeps the confirmation snapshot when the Card disappears (confirmed: %s)",
    async (confirmed) => {
      // Given: Prepare `write` and any shared test state below.
      const write = Promise.withResolvers<void>();
      if (confirmed) mocks.deleteCard.mockReturnValueOnce(write.promise);
      const { rerender } = renderCardList();

      // When: Exercise `userEvent.click` with the prepared inputs.
      await userEvent.click(screen.getByRole("button", { name: "Open actions for Front" }));
      await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
      // Then: Verify the expected result in the assertions below.
      expect(screen.getByRole("alertdialog", { name: "Delete card?" })).toBeVisible();
      // When: Exercise `userEvent.click` with the prepared inputs.
      if (confirmed) await userEvent.click(screen.getByRole("button", { name: "Delete card" }));

      mocks.cards = [];
      rerender(createCardListPage(deck.id));
      const dialog = screen.getByRole("alertdialog", { name: "Delete card?" });
      // Then: Verify the expected result in the assertions below.
      expect(dialog).toBeVisible();
      expect(within(dialog).getByText("Front")).toBeVisible();
      expect(
        screen.queryAllByRole("button", { name: "Delete card" }).map((button) => button.hasAttribute("disabled"))
      ).toEqual([confirmed]);
      expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveProperty("disabled", confirmed);
      expect(screen.queryByRole("article")).not.toBeInTheDocument();

      // When: Exercise `userEvent.click` with the prepared inputs.
      if (!confirmed) await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
      // Then: Verify the expected result in the assertions below.
      expect(mocks.deleteCard).toHaveBeenCalledTimes(confirmed ? 1 : 0);

      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        write.resolve();
        await write.promise;
      });
      // Then: Verify the expected result in the assertions below.
      expect(screen.queryByRole("alertdialog", { name: "Delete card?" })).not.toBeInTheDocument();
      expect(screen.queryAllByText("Deleted card “Front”.")).toHaveLength(confirmed ? 1 : 0);
      expect(
        screen.queryByText("Unable to delete this card. Check your connection and try again.")
      ).not.toBeInTheDocument();
      // When: Exercise `fireEvent.keyDown` with the prepared inputs.
      fireEvent.keyDown(window, { key: "t" });
      // Then: Verify the expected result in the assertions below.
      expect(await screen.findByRole("heading", { name: "Deck list destination" })).toBeVisible();
    }
  );

  it("closes a failed deletion and retries after reopening the same Card", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.deleteCard.mockRejectedValueOnce(new Error("delete failed"));
    renderCardList();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Front" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete card" }));

    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByText("Unable to delete this card. Check your connection and try again.")).toBeVisible();
    expect(screen.queryByRole("alertdialog", { name: "Delete card?" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open actions for Front" })).toHaveFocus();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Front" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete card" }));

    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(screen.queryByRole("alertdialog", { name: "Delete card?" })).not.toBeInTheDocument());
    expect(mocks.deleteCard).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Deleted card “Front”.")).toBeVisible();
  });

  it.each(staleMutationCases)("ignores $mutation $outcome after leaving the page", async ({ outcome }) => {
    // Given: Prepare `write`, `save`, `view` and any shared test state below.
    const write = Promise.withResolvers<void>();
    const save = mocks.deleteCard;
    save.mockReturnValueOnce(write.promise);
    const view = renderCardList();
    // When: Exercise `startListMutation` with the prepared inputs.
    await startListMutation();
    // Then: Verify the expected result in the assertions below.
    expect(save).toHaveBeenCalledOnce();

    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();
    render(<ToastViewport />);
    await actAsync(async () => {
      if (outcome === "success") write.resolve();
      else write.reject(new Error("late write failure"));
      await write.promise.catch(() => undefined);
    });

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("status", { name: "Toast notifications" })).toBeEmptyDOMElement();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    // When: Exercise `renderCardList` with the prepared inputs.
    renderCardList();
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add card" })).toBeEnabled();
  });

  it.each(staleMutationCases)(
    "keeps the new mutation and dialog pending when an old $mutation ends in $outcome after revisiting",
    async ({ outcome }) => {
      // Given: Prepare `oldWrite`, `newWrite`, `oldSave` and any shared test state below.
      const oldWrite = Promise.withResolvers<void>();
      const newWrite = Promise.withResolvers<void>();
      const oldSave = mocks.deleteCard;
      oldSave.mockReturnValueOnce(oldWrite.promise);
      const view = renderCardList();
      await startListMutation();
      expect(oldSave).toHaveBeenCalledOnce();
      view.unmount();

      // Keep B's dialog open so A cannot silently close it or release B's lock.
      const newSave = mocks.deleteCard;
      newSave.mockReturnValueOnce(newWrite.promise);
      renderCardList();
      await startListMutation();
      const dialog = screen.getByRole("alertdialog");
      const confirm = within(dialog).getByRole("button", {
        name: "Delete card",
      });
      const callsBeforeCompletion = newSave.mock.calls.length;
      expect(confirm).toBeDisabled();

      // When: Complete the old mutation after the new dialog has opened.
      await actAsync(async () => {
        if (outcome === "success") oldWrite.resolve();
        else oldWrite.reject(new Error("late write failure"));
        await oldWrite.promise.catch(() => undefined);
      });

      // Then: Preserve the new pending dialog and suppress old-operation notifications.
      expect(dialog).toBeVisible();
      expect(confirm).toBeDisabled();
      expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
      expect(screen.getByRole("status", { name: "Toast notifications" })).toBeEmptyDOMElement();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      // When: Exercise `fireEvent.click` with the prepared inputs.
      fireEvent.click(confirm);
      // Then: Verify the expected result in the assertions below.
      expect(newSave).toHaveBeenCalledTimes(callsBeforeCompletion);

      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        newWrite.resolve();
        await newWrite.promise;
      });
      // Then: Verify the expected result in the assertions below.
      expect(dialog).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Add card" })).toBeEnabled();
      expect(screen.getByText("Deleted card “Front”.")).toBeVisible();
    }
  );
});
