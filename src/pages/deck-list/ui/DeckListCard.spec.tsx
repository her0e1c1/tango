/**
 * @file Verifies the Deck List Page's card behavior.
 * The examples make the expected behavior concrete with cases such as "renders compact progress
 * for an active deck", "renders the card count and Study action for an inactive deck", "passes the
 * deck id to navigation and management actions".
 */

import type { DeckId } from "@/entities/deck";

import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as React from "react";

import { DeckListCard, type DeckListCardProps } from "./DeckListCard";
import { createDeck, createLocalDeck } from "@/test/factories";

/**
 * Renders the test-only Controlled Deck Card component with controlled state or providers.
 * Individual tests reuse it to exercise realistic interactions without repeating setup code.
 */
const ControlledDeckListCard: React.FC<DeckListCardProps> = (props) => {
  const [openMenuDeckId, setOpenMenuDeckId] = React.useState<DeckId>();
  return (
    <DeckListCard
      {...props}
      openMenuDeckId={openMenuDeckId}
      onToggleMenu={(id) => setOpenMenuDeckId((value) => (value === id ? undefined : id))}
      onCloseMenu={() => setOpenMenuDeckId(undefined)}
    />
  );
};

const deck = createDeck({
  id: "deck-id",
  name: "Deck name",
  category: "math",
});

const handlers = {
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
  onToggleMenu: vi.fn(),
  onCloseMenu: vi.fn(),
};

describe("PLAYWRIGHT-DECK-LIST-06 PLAYWRIGHT-DECK-LIST-28 PLAYWRIGHT-DECK-VIEW-09 DeckListCard [STUDY-SESSION-03] PLAYWRIGHT-DECK-LIST-09 PLAYWRIGHT-DECK-LIST-17 PLAYWRIGHT-DECK-LIST-31 PLAYWRIGHT-DECK-LIST-16 PLAYWRIGHT-DECK-LIST-18 PLAYWRIGHT-DECK-LIST-50 DECK-LIST-13", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-18T00:10:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [0, undefined, "No cards held on this device", "Add cards to Deck name"],
    [3, undefined, "No cards match saved filters", "Study Deck name"],
    [
      3,
      Date.UTC(2026, 8, 23, 12),
      `Next review: ${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(Date.UTC(2026, 8, 23, 12))}`,
      "Study Deck name",
    ],
  ])("distinguishes zero-count decks (%s cards)", (cardCount, nextDueAt, note, action) => {
    // Given: Use this case's inputs and any shared test setup.
    render(<DeckListCard {...handlers} deck={deck} cardCount={cardCount} review={{ due: 0, new: 0, nextDueAt }} />);
    expect(screen.getByText(note)).not.toBeVisible();
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByText("No due or new cards"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText(note)).toBeVisible();
    expect(screen.getByRole("button", { name: action })).toBeEnabled();
  });

  it.each([
    [1, 2, "Review Deck name"],
    [0, 2, "Study new cards in Deck name"],
  ])("opens study settings for due=%s and new=%s", (due, newCount, label) => {
    // Given: Prepare `onClickStudy` and any shared test state below.
    const onClickStudy = vi.fn();
    render(
      <DeckListCard
        {...handlers}
        deck={deck}
        cardCount={3}
        review={{ due, new: newCount, nextDueAt: undefined }}
        onClickStudy={onClickStudy}
      />
    );
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: label }));
    // Then: Verify the expected result in the assertions below.
    expect(onClickStudy).toHaveBeenCalledWith(deck.id);
  });

  it("renders compact progress for an active deck", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckListCard
        {...handlers}
        deck={deck}
        cardCount={8}
        studySession={{
          sessionId: "study-session",
          deckId: deck.id,
          cardOrderIds: ["card-1", "card-2", "card-3"],
          currentIndex: 1,
          lastStudiedAt: new Date("2026-07-18T00:05:00Z").getTime(),
          remote: { uid: "uid", startedAt: 0 },
        }}
      />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("8 cards")).toBeVisible();
    expect(screen.getByText("Studying · Card 2 of 3")).toBeVisible();
    expect(screen.queryByText("math")).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open cards in Deck name" })).toHaveAccessibleDescription(
      "8 cards Studying · Card 2 of 3"
    );
    expect(screen.getByRole("button", { name: "Continue Deck name" })).toBeInTheDocument();
  });

  it("does not show the remote mode icon for a local deck", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<DeckListCard {...handlers} deck={createLocalDeck()} cardCount={0} />);

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByLabelText("Remote deck")).not.toBeInTheDocument();
  });

  it("shows the restored position without inventing a last-studied time", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckListCard
        {...handlers}
        deck={deck}
        cardCount={2}
        studySession={{
          sessionId: "restored",
          deckId: deck.id,
          cardOrderIds: ["first", "second"],
          currentIndex: 1,
          lastStudiedAt: 0,
          remote: { uid: "uid", startedAt: 0 },
        }}
      />
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Open cards in Deck name" })).toHaveAccessibleDescription(
      "2 cards Studying · Card 2 of 2"
    );
    expect(screen.getByRole("button", { name: "Continue Deck name" })).toBeVisible();
  });

  it("renders the card count and Study action for an inactive deck", () => {
    // Given: Use this case's inputs and any shared test setup.
    render(<ControlledDeckListCard {...handlers} deck={deck} cardCount={8} />);

    expect(screen.getByText("8 cards")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Study Deck name" })).toBeInTheDocument();

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Deck name" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menuitem", { name: "Restart" })).not.toBeInTheDocument();
  });

  it("passes the deck id to navigation and management actions", () => {
    // Given: Prepare `actions` and any shared test state below.
    const actions = {
      onClickName: vi.fn(),
      onClickView: vi.fn(),
      onClickContinue: vi.fn(),
      onClickStudy: vi.fn(),
      onClickRestart: vi.fn(),
      onClickDownload: vi.fn(),
      onClickEdit: vi.fn(),
      onClickDelete: vi.fn(),
    };
    render(
      <ControlledDeckListCard
        {...handlers}
        deck={deck}
        cardCount={8}
        studySession={{
          sessionId: "study-session",
          deckId: deck.id,
          cardOrderIds: ["card-1", "card-2", "card-3"],
          currentIndex: 0,
          lastStudiedAt: Date.now(),
          remote: { uid: "uid", startedAt: 0 },
        }}
        {...actions}
      />
    );

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open cards in Deck name" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue Deck name" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("button", { name: "View" })).not.toBeInTheDocument();
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Deck name" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "View" }));
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Deck name" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Restart" }));
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Deck name" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Download" }));
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Deck name" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Deck name" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));

    // Then: Verify the expected result in the assertions below.
    expect(actions.onClickName).toHaveBeenCalledExactlyOnceWith(deck.id);
    expect(actions.onClickView).toHaveBeenCalledExactlyOnceWith(deck.id);
    expect(actions.onClickContinue).toHaveBeenCalledExactlyOnceWith(deck.id);
    expect(actions.onClickStudy).not.toHaveBeenCalled();
    expect(actions.onClickRestart).toHaveBeenCalledExactlyOnceWith(deck.id);
    expect(actions.onClickDownload).toHaveBeenCalledExactlyOnceWith(deck.id);
    expect(actions.onClickEdit).toHaveBeenCalledExactlyOnceWith(deck.id);
    expect(actions.onClickDelete).toHaveBeenCalledExactlyOnceWith(deck.id);
  });

  it("routes inactive Study without opening the row", () => {
    // Given: Prepare `onClickName`, `onClickStudy` and any shared test state below.
    const onClickName = vi.fn();
    const onClickStudy = vi.fn();
    render(
      <DeckListCard {...handlers} deck={deck} cardCount={1} onClickName={onClickName} onClickStudy={onClickStudy} />
    );

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Study Deck name" }));

    // Then: Verify the expected result in the assertions below.
    expect(onClickStudy).toHaveBeenCalledExactlyOnceWith(deck.id);
    expect(onClickName).not.toHaveBeenCalled();
  });

  it("makes only the pending Deck row unavailable", () => {
    // Given: Prepare `otherDeck` and any shared test state below.
    const otherDeck = createDeck({ id: "other-deck", name: "Other deck" });
    // When: Exercise `render` with the prepared inputs.
    render(
      <>
        <ControlledDeckListCard {...handlers} deck={deck} cardCount={8} isPending={(id) => id === deck.id} />
        <ControlledDeckListCard {...handlers} deck={otherDeck} cardCount={2} isPending={(id) => id === deck.id} />
      </>
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Open cards in Deck name" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Study Deck name" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Open actions for Deck name" })).toBeDisabled();
    expect(screen.getAllByRole("article")[0]).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Open cards in Other deck" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Study Other deck" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Open actions for Other deck" })).not.toBeDisabled();
  });

  it("PLAYWRIGHT-DECK-LIST-38 keeps selected Study disabled when its session disappears during Continue", () => {
    // Given: A selected Deck whose Continue is pending.
    const onClickStudy = vi.fn();
    const props = { ...handlers, deck, cardCount: 2, continuingDeckId: deck.id, onClickStudy };
    const { rerender } = render(
      <DeckListCard
        {...props}
        studySession={{
          sessionId: "session",
          remote: { uid: "uid", startedAt: 0 },
          deckId: deck.id,
          cardOrderIds: ["card"],
          currentIndex: 0,
          lastStudiedAt: 0,
        }}
      />
    );
    // When: The subscription removes the session before Continue settles.
    rerender(<DeckListCard {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Study Deck name" }));
    // Then: Study remains unavailable and cannot open another operation.
    expect(screen.getByRole("button", { name: "Study Deck name" })).toBeDisabled();
    expect(onClickStudy).not.toHaveBeenCalled();
    // When: Continue settles.
    rerender(<DeckListCard {...props} continuingDeckId={undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Study Deck name" }));
    // Then: Explicit Study becomes available again.
    expect(onClickStudy).toHaveBeenCalledExactlyOnceWith(deck.id);
  });

  it("PLAYWRIGHT-DECK-LIST-38 updates the existing live region when Continue starts and settles", () => {
    // Given: A mounted card with an empty status region.
    const { rerender } = render(<DeckListCard {...handlers} deck={deck} cardCount={2} />);
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    // When: Continue starts.
    rerender(<DeckListCard {...handlers} deck={deck} cardCount={2} continuingDeckId={deck.id} />);
    // Then: The existing live region announces pending feedback.
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toHaveTextContent("Resuming study…");
    expect(status).toBeVisible();
    // When: Continue settles.
    rerender(<DeckListCard {...handlers} deck={deck} cardCount={2} />);
    // Then: The same region remains ready for subsequent feedback.
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toBeEmptyDOMElement();
  });
});
