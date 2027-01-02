/**
 * @file Verifies the Deck List presentation contract with automated examples.
 */

import { fireEvent, render, within, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { getI18n } from "react-i18next";
import { describe, expect, it, vi } from "vitest";

import { createDeck } from "@/test/factories";

import { DeckList, type DeckListProps } from "./DeckList";

const activeDeck = createDeck({ id: "active", name: "Active deck", category: "math" });
const otherDeck = createDeck({ id: "other", name: "Other deck", category: "history" });
const onCreateDeck = () => undefined;
const onImportDeck = () => undefined;
const deckCard = {
  onClickName: vi.fn(),
  onClickView: vi.fn(),
  onClickContinue: vi.fn(),
  onClickStudy: vi.fn(),
  onClickAddCards: vi.fn(),
  onClickRestart: vi.fn(),
  onClickHistory: vi.fn(),
  onClickDownload: vi.fn(),
  onClickEdit: vi.fn(),
  onClickDelete: vi.fn(),
};

const sections = {
  studying: [
    {
      deck: activeDeck,
      cardCount: 10,
      studySession: {
        sessionId: "active-session",
        deckId: activeDeck.id,
        cardOrderIds: ["card-1", "card-2", "card-3", "card-4"],
        currentIndex: 1,
        lastStudiedAt: Date.now(),
        remote: { uid: "uid", startedAt: 0 },
      },
    },
  ],
  other: [{ deck: otherDeck, cardCount: 7 }],
} satisfies DeckListProps["sections"];

describe("SETTINGS-04 PLAYWRIGHT-DECK-LIST-27 PLAYWRIGHT-DECK-LIST-06 PLAYWRIGHT-DECK-LIST-28 DeckList PLAYWRIGHT-DECK-LIST-10 PLAYWRIGHT-DECK-LIST-11 PLAYWRIGHT-DECK-LIST-23 PLAYWRIGHT-DECK-LIST-30 PLAYWRIGHT-DECK-LIST-01 PLAYWRIGHT-DECK-LIST-02 PLAYWRIGHT-DECK-LIST-12 PLAYWRIGHT-DECK-LIST-09 PLAYWRIGHT-DECK-LIST-17 PLAYWRIGHT-DECK-LIST-31 PLAYWRIGHT-DECK-LIST-05 PLAYWRIGHT-DECK-LIST-36", () => {
  it("groups active decks before other decks with visible headings", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckList deckCard={deckCard} sections={sections} onCreateDeck={onCreateDeck} onImportDeck={onImportDeck} />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Decks" })).toBeInTheDocument();
    expect(screen.getByText("2 decks")).toBeInTheDocument();

    const list = screen.getByRole("region", { name: "Decks" });
    expect(within(list).getAllByRole("article")).toHaveLength(2);
    expect(within(list).getAllByRole("article")[0]).toHaveAccessibleName(activeDeck.name);
    expect(within(list).getAllByRole("article")[1]).toHaveAccessibleName(otherDeck.name);
    expect(within(list).getByRole("heading", { name: "Studying 1 deck" })).toBeVisible();
    expect(within(list).getByRole("heading", { name: "Other decks 1 deck" })).toBeVisible();
    expect(within(list).queryByRole("region", { name: "Ready to study" })).not.toBeInTheDocument();
  });

  it("keeps inactive decks available and omits empty groups", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckList
        deckCard={deckCard}
        sections={{ studying: [], other: sections.other }}
        onCreateDeck={onCreateDeck}
        onImportDeck={onImportDeck}
      />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("article", { name: otherDeck.name })).toBeVisible();
    expect(screen.getByRole("region", { name: "Other decks" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Studying" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Ready to study" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue Active deck" })).not.toBeInTheDocument();
  });

  it("shows ready decks between studying and other decks", () => {
    // Given: Prepare `readyDeck` and any shared test state below.
    const readyDeck = createDeck({ id: "ready", name: "Ready deck" });
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckList
        deckCard={deckCard}
        sections={{
          ...sections,
          reviewNow: [{ deck: readyDeck, cardCount: 3, review: { due: 2, new: 1, nextDueAt: undefined } }],
        }}
        onCreateDeck={onCreateDeck}
        onImportDeck={onImportDeck}
      />
    );
    const list = screen.getByRole("region", { name: "Decks" });
    // Then: Verify the expected result in the assertions below.
    expect(
      within(list)
        .getAllByRole("region")
        .map((region) => region.getAttribute("aria-label"))
    ).toEqual(["Studying", "Ready to study", "Other decks"]);
    const readyGroup = screen.getByRole("region", { name: "Ready to study" });
    expect(within(readyGroup).getByRole("article", { name: readyDeck.name })).toBeVisible();
    expect(within(readyGroup).getByRole("button", { name: "Review Ready deck" })).toBeVisible();
    expect(within(list).getAllByRole("article")).toHaveLength(3);
  });

  it.each([
    { before: "Open cards in Other deck", after: "Open cards in Other deck" },
    { before: "Open actions for Other deck", after: "Open actions for Other deck" },
    { before: "Study Other deck", after: "Review Other deck" },
    { before: "Add", after: "Add" },
  ])("PLAYWRIGHT-DECK-LIST-98 keeps focus on $after when the deck becomes due", ({ before, after }) => {
    // Given: A control has focus while the deck is listed under Other decks.
    const actions = { deckCard, onCreateDeck, onImportDeck };
    const view = render(<DeckList sections={sections} {...actions} />);
    screen.getByRole("button", { name: before }).focus();
    const review = { due: 3, new: 0, nextDueAt: undefined };

    // When: The deck moves to Ready to study.
    view.rerender(
      <DeckList
        sections={{ ...sections, other: [], reviewNow: [{ deck: otherDeck, cardCount: 7, review }] }}
        {...actions}
      />
    );

    // Then: The same control has focus in the new group, or the control outside the deck keeps it.
    expect(screen.getByRole("region", { name: "Ready to study" })).toBeVisible();
    expect(screen.getByRole("button", { name: after })).toHaveFocus();
  });

  it("PLAYWRIGHT-DECK-LIST-98 keeps focus on its deck when several decks become due together", () => {
    // Given: The first of two decks listed under Other decks has focus.
    const actions = { deckCard, onCreateDeck, onImportDeck };
    const other = [...sections.other, { deck: createDeck({ id: "third", name: "Third deck" }), cardCount: 2 }];
    const view = render(<DeckList sections={{ ...sections, other }} {...actions} />);
    screen.getByRole("button", { name: "Open cards in Other deck" }).focus();

    // When: Both decks move to Ready to study.
    view.rerender(<DeckList sections={{ ...sections, other: [], reviewNow: other }} {...actions} />);

    // Then: The deck that had focus keeps it.
    expect(screen.getByRole("button", { name: "Open cards in Other deck" })).toHaveFocus();
  });

  it("PLAYWRIGHT-DECK-LIST-98 leaves focus alone after it has left the moving deck", () => {
    // Given: Focus has left the deck listed under Other decks without reaching another control.
    const actions = { deckCard, onCreateDeck, onImportDeck };
    const view = render(<DeckList sections={sections} {...actions} />);
    const study = screen.getByRole("button", { name: "Study Other deck" });
    study.focus();
    study.blur();

    // When: The deck moves to Ready to study.
    view.rerender(<DeckList sections={{ ...sections, other: [], reviewNow: sections.other }} {...actions} />);

    // Then: The deck does not take focus.
    expect(document.body).toHaveFocus();
  });

  it.each(["button", "menuitem"] as const)(
    "closes the mobile sheet through its %s without running an action",
    async (role) => {
      // Given: Prepare `create`, `importDeck`, `trigger` and any shared test state below.
      const create = vi.fn();
      const importDeck = vi.fn();
      render(<DeckList deckCard={deckCard} sections={sections} onCreateDeck={create} onImportDeck={importDeck} />);
      const trigger = screen.getByRole("button", { name: "Add" });
      // When: Exercise `userEvent.click` with the prepared inputs.
      await userEvent.click(trigger);
      await userEvent.click(screen.getByRole(role, { name: "Close menu" }));
      // Then: Verify the expected result in the assertions below.
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
      expect(create).not.toHaveBeenCalled();
      expect(importDeck).not.toHaveBeenCalled();
    }
  );

  it("opens one deck actions menu at a time", () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <DeckList deckCard={deckCard} sections={sections} onCreateDeck={onCreateDeck} onImportDeck={onImportDeck} />
    );

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Active deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menu", { name: "Actions for Active deck" })).toBeInTheDocument();

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Other deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menu", { name: "Actions for Active deck" })).not.toBeInTheDocument();
    expect(screen.getByRole("menu", { name: "Actions for Other deck" })).toBeInTheDocument();
  });

  it("keeps the list and deck menus mutually exclusive", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <DeckList deckCard={deckCard} sections={sections} onCreateDeck={onCreateDeck} onImportDeck={onImportDeck} />
    );

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Active deck" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getAllByRole("menu")).toHaveLength(1);
    expect(screen.getByRole("menu", { name: "Add" })).toBeVisible();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Open actions for Other deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getAllByRole("menu")).toHaveLength(1);
    expect(screen.getByRole("menu", { name: "Actions for Other deck" })).toBeVisible();
  });

  it("reports create and import intents and closes the list menu", async () => {
    // Given: Prepare `create`, `importDeck`, `trigger` and any shared test state below.
    const create = vi.fn();
    const importDeck = vi.fn();
    render(<DeckList deckCard={deckCard} sections={sections} onCreateDeck={create} onImportDeck={importDeck} />);
    const trigger = screen.getByRole("button", { name: "Add" });

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole("menuitem", { name: "Create deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(create).toHaveBeenCalledExactlyOnceWith();
    expect(importDeck).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole("menuitem", { name: "Import decks" }));
    // Then: Verify the expected result in the assertions below.
    expect(importDeck).toHaveBeenCalledExactlyOnceWith();
    expect(create).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("supports keyboard selection and Escape without executing an action", async () => {
    // Given: Prepare `create`, `importDeck`, `trigger` and any shared test state below.
    const create = vi.fn();
    const importDeck = vi.fn();
    render(<DeckList deckCard={deckCard} sections={sections} onCreateDeck={create} onImportDeck={importDeck} />);
    const trigger = screen.getByRole("button", { name: "Add" });
    trigger.focus();

    // When: Exercise `userEvent.keyboard` with the prepared inputs.
    await userEvent.keyboard("{Enter}");
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menuitem", { name: "Create deck" })).toHaveFocus();
    // When: Exercise `userEvent.keyboard` with the prepared inputs.
    await userEvent.keyboard("{ArrowDown}");
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menuitem", { name: "Import decks" })).toHaveFocus();
    // When: Exercise `userEvent.keyboard` with the prepared inputs.
    await userEvent.keyboard("{Escape}");

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(create).not.toHaveBeenCalled();
    expect(importDeck).not.toHaveBeenCalled();
  });

  it("keeps list actions available when empty", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <DeckList
        deckCard={deckCard}
        sections={{ studying: [], other: [] }}
        empty={{
          reason: "confirmed-empty",
        }}
        onCreateDeck={onCreateDeck}
        onImportDeck={onImportDeck}
      />
    );

    expect(screen.getByText("0 decks")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "No decks yet" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create deck" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import decks" })).toBeInTheDocument();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menuitem", { name: "Create deck" })).toBeEnabled();
    expect(screen.getByRole("menuitem", { name: "Import decks" })).toBeEnabled();
  });

  it("renders checking status without confirmed empty guidance", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckList
        deckCard={deckCard}
        sections={{ studying: [], other: [] }}
        empty={{
          reason: "checking",
        }}
        onCreateDeck={onCreateDeck}
        onImportDeck={onImportDeck}
      />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("status")).toHaveTextContent("Checking for sample deck…");
    expect(screen.queryByRole("heading", { name: "No decks yet" })).not.toBeInTheDocument();
  });

  it("renders bootstrap error with Retry, Create deck, and Import actions", async () => {
    // Given: Prepare `onRetry`, `create`, `importDeck` and any shared test state below.
    const onRetry = vi.fn();
    const create = vi.fn();
    const importDeck = vi.fn();
    render(
      <DeckList
        deckCard={deckCard}
        sections={{ studying: [], other: [] }}
        empty={{
          reason: "error",
          onRetry,
        }}
        onCreateDeck={create}
        onImportDeck={importDeck}
      />
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Unable to load sample deck" })).toBeInTheDocument();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    // Then: Verify the expected result in the assertions below.
    expect(onRetry).toHaveBeenCalledTimes(1);

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Create deck" }));
    // Then: Verify the expected result in the assertions below.
    expect(create).toHaveBeenCalledTimes(1);

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Import decks" }));
    // Then: Verify the expected result in the assertions below.
    expect(importDeck).toHaveBeenCalledTimes(1);
  });

  it("localizes fixed copy without translating user-created deck names", async () => {
    // Given: Use this case's inputs and any shared test setup.
    await getI18n().changeLanguage("ja");
    render(
      <DeckList deckCard={deckCard} sections={sections} onCreateDeck={onCreateDeck} onImportDeck={onImportDeck} />
    );

    expect(screen.getByRole("heading", { level: 1, name: "デッキ" })).toBeInTheDocument();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "追加" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menuitem", { name: "デッキを作成" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "デッキをインポート" })).toBeInTheDocument();
    expect(screen.getByText("2件")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "デッキ" })).toHaveTextContent(activeDeck.name);
    expect(screen.getByRole("article", { name: otherDeck.name })).toBeVisible();
    expect(screen.getByRole("button", { name: `${activeDeck.name}の操作を開く` })).toBeInTheDocument();
  });
});
