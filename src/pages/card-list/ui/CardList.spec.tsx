/**
 * @file Verifies the "CardList" contract with automated examples.
 * The examples make the expected behavior concrete with cases such as "renders the heading, zero
 * count and collapsed no-filter summary", "formats difficulty bounds, tag count, persistent
 * chips, and singular card count", "preserves a long selected tag without changing its
 * text".
 */

import { fireEvent, render, waitFor, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { createCard } from "@/test/factories";

vi.mock("@/shared/firebase", () => ({ auth: {} }));

import { CardList } from "./CardList";

const card = createCard({ id: "card-id", frontText: "Front", backText: "Back", tags: [] });
const otherCard = createCard({ id: "other-id", frontText: "Other", backText: "Other back", tags: ["two"] });
const handlers = {
  onSortOrderChange: vi.fn(),
  onSearchTextChange: vi.fn(),
  onShowCard: vi.fn(),
  onRemoveTag: vi.fn(),
  onAddCard: vi.fn(),
  card: { goToEdit: vi.fn(), onCopyAnswer: vi.fn(), onDelete: vi.fn() },
};

describe("CardList [PLAYWRIGHT-CARD-LIST-42 PLAYWRIGHT-CARD-LIST-35 PLAYWRIGHT-CARD-LIST-36] [CARD-LIST-ACTIONS-01] [CARD-MANAGEMENT-08] [PLAYWRIGHT-CARD-LIST-26] PLAYWRIGHT-CARD-LIST-12 PLAYWRIGHT-CARD-LIST-13 PLAYWRIGHT-CARD-LIST-28 PLAYWRIGHT-CARD-LIST-29", () => {
  it("renders the Deck name heading, zero count, and collapsed no-filter summary", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<CardList {...handlers} deckName="Deck" cards={[]} filterSlot={<div>Controls</div>} />);

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Deck" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "tango" })).not.toBeInTheDocument();
    expect(screen.getByText("0 cards")).toBeInTheDocument();
    expect(screen.getByText("No filters")).toBeInTheDocument();
    expect(screen.getByText("Filters")).toBeVisible();
    expect(screen.queryByText(/no cards/i)).not.toBeInTheDocument();
  });

  it("preserves a long selected tag without changing its text", () => {
    // Given: Prepare `longTag` and any shared test state below.
    const longTag = `tag-${"unbroken".repeat(30)}`;
    // When: Exercise `render` with the prepared inputs.
    render(<CardList {...handlers} deckName="Deck" cards={[card]} filter={{ selectedTags: [longTag] }} />);
    const chip = screen.getByText(longTag);

    // Then: Verify the expected result in the assertions below.
    expect(chip).toHaveTextContent(longTag);
  });

  it("removes one selected tag from the persistent filter summary", async () => {
    // Given: Prepare `onRemoveTag` and any shared test state below.
    const onRemoveTag = vi.fn();
    render(
      <CardList
        {...handlers}
        deckName="Deck"
        cards={[card]}
        filter={{ selectedTags: ["one", "two"] }}
        onRemoveTag={onRemoveTag}
      />
    );

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Remove one filter" }));
    // Then: Verify the expected result in the assertions below.
    expect(onRemoveTag).toHaveBeenCalledExactlyOnceWith("one");
  });

  it("removes a selected tag via keyboard and keeps visible focus on the remaining tag", async () => {
    // Given: Prepare `user`, `onRemoveTag`, `ControlledCardList` and any shared test state below.
    const user = userEvent.setup();
    const onRemoveTag = vi.fn();
    const ControlledCardList = () => {
      const [selectedTags, setSelectedTags] = useState(["one", "two"]);
      return (
        <CardList
          {...handlers}
          deckName="Deck"
          cards={[card]}
          filter={{ selectedTags }}
          onRemoveTag={(tag) => {
            onRemoveTag(tag);
            setSelectedTags((current) => current.filter((item) => item !== tag));
          }}
        />
      );
    };
    render(<ControlledCardList />);

    const oneChip = screen.getByRole("button", { name: "Remove one filter" });
    oneChip.focus();
    expect(oneChip).toHaveFocus();

    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard("{Enter}");
    // Then: Verify the expected result in the assertions below.
    expect(onRemoveTag).toHaveBeenCalledExactlyOnceWith("one");

    const twoChip = screen.getByRole("button", { name: "Remove two filter" });
    expect(twoChip).toHaveFocus();

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "View Front" })).toHaveFocus();
  });

  it("removes the final selected tag via keyboard and moves focus to the Filters button", async () => {
    // Given: Prepare `user`, `onRemoveTag`, `ControlledCardList` and any shared test state below.
    const user = userEvent.setup();
    const onRemoveTag = vi.fn();
    const ControlledCardList = () => {
      const [selectedTags, setSelectedTags] = useState(["two"]);
      return (
        <CardList
          {...handlers}
          deckName="Deck"
          cards={[card]}
          filter={{ selectedTags }}
          onRemoveTag={(tag) => {
            onRemoveTag(tag);
            setSelectedTags((current) => current.filter((item) => item !== tag));
          }}
        />
      );
    };
    render(<ControlledCardList />);

    const twoChip = screen.getByRole("button", { name: "Remove two filter" });
    twoChip.focus();
    expect(twoChip).toHaveFocus();

    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard(" ");
    // Then: Verify the expected result in the assertions below.
    expect(onRemoveTag).toHaveBeenCalledExactlyOnceWith("two");
    expect(screen.queryByRole("button", { name: "Remove two filter" })).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: /^Filters\s*No filters$/ })).toHaveFocus();
  });

  it("maintains focus order through chips without altering filters during tab navigation", async () => {
    // Given: Prepare `user`, `oneChip` and any shared test state below.
    const user = userEvent.setup();
    render(<CardList {...handlers} deckName="Deck" cards={[card]} filter={{ selectedTags: ["one", "two"] }} />);

    const oneChip = screen.getByRole("button", { name: "Remove one filter" });
    oneChip.focus();
    expect(oneChip).toHaveFocus();

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Remove two filter" })).toHaveFocus();

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab({ shift: true });
    // Then: Verify the expected result in the assertions below.
    expect(oneChip).toHaveFocus();
  });

  it("shows and hides the filter controls from the Filters button", async () => {
    // Given: The filter controls are closed, even while a filter change is being saved.
    render(<CardList {...handlers} deckName="Deck" cards={[card]} filterDisabled filterSlot={<div>Controls</div>} />);
    const filters = screen.getByRole("button", { name: /^Filters/ });
    expect(filters).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Controls")).not.toBeVisible();
    // When: Open the filter controls.
    await userEvent.click(filters);
    // Then: They are shown and the button reports it.
    expect(filters).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Controls")).toBeVisible();
    // When: Choose the button again.
    await userEvent.click(filters);
    // Then: They are hidden.
    expect(screen.getByText("Controls")).not.toBeVisible();
  });

  it("keeps only one menu open and removes it with a missing row", async () => {
    // Given: Prepare `view` and any shared test state below.
    const view = render(<CardList {...handlers} deckName="Deck" cards={[card, otherCard]} />);
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Front" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menu", { name: "Actions for Front" })).toBeInTheDocument();

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open actions for Other" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menu", { name: "Actions for Front" })).not.toBeInTheDocument();
    expect(screen.getByRole("menu", { name: "Actions for Other" })).toBeInTheDocument();

    // When: Exercise `view.rerender` with the prepared inputs.
    view.rerender(<CardList {...handlers} deckName="Deck" cards={[card]} />);
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    // When: Exercise `view.rerender` with the prepared inputs.
    view.rerender(<CardList {...handlers} deckName="Deck" cards={[card, otherCard]} />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it.each(["view", "edit"])(
    "preserves the %s target and focus across reorder and other row changes",
    async (target) => {
      // Given: Prepare `onShowCard`, `goToEdit`, `props` and any shared test state below.
      const onShowCard = vi.fn();
      const goToEdit = vi.fn();
      const props = { ...handlers, onShowCard, card: { ...handlers.card, goToEdit } };
      const view = render(<CardList deckName="Deck" cards={[card, otherCard]} {...props} />);
      // When: Exercise `userEvent.click` with the prepared inputs.
      if (target === "edit") await userEvent.click(screen.getByRole("button", { name: "Open actions for Front" }));
      const focused =
        target === "view"
          ? screen.getByRole("button", { name: "View Front" })
          : screen.getByRole("menuitem", { name: "Edit" });
      focused.focus();
      view.rerender(
        <CardList
          deckName="Deck"
          cards={[otherCard, card, createCard({ id: "added", frontText: "Added" })]}
          {...props}
        />
      );
      // Then: Verify the expected result in the assertions below.
      expect(focused).toHaveFocus();
      // When: Exercise `view.rerender` with the prepared inputs.
      view.rerender(<CardList deckName="Deck" cards={[card]} {...props} />);
      // Then: Verify the expected result in the assertions below.
      expect(focused).toHaveFocus();
      // When: Exercise `userEvent.keyboard` with the prepared inputs.
      await userEvent.keyboard("{Enter}");
      // Then: Verify the expected result in the assertions below.
      expect(target === "view" ? onShowCard : goToEdit).toHaveBeenCalledExactlyOnceWith(card.id);
    }
  );

  it("preserves card display and overlay close callbacks", () => {
    // Given: Prepare `onShowCard`, `onClose` and any shared test state below.
    const onShowCard = vi.fn();
    const onClose = vi.fn();
    render(
      <CardList
        {...handlers}
        deckName="Deck"
        cards={[card]}
        onShowCard={onShowCard}
        preview={{
          cardId: card.id,
          title: "Front",
          tags: [],
          children: <div>Overlay back</div>,
          onEdit: vi.fn(),
          onClose,
          onShowCard: vi.fn(),
        }}
      />
    );

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "View Front" }));
    // Then: Verify the expected result in the assertions below.
    expect(onShowCard).toHaveBeenCalledExactlyOnceWith(card.id);
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Close card" }));
    // Then: Verify the expected result in the assertions below.
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByText("Overlay back")).toBeInTheDocument();
  });

  it("renders empty state with Add card action for no-cards", async () => {
    // Given: Prepare `onAdd` and any shared test state below.
    const onAdd = vi.fn();
    render(
      <CardList
        {...handlers}
        deckName="Deck"
        cards={[]}
        empty={{
          reason: "no-cards",
          onAddCard: onAdd,
        }}
      />
    );

    expect(screen.getByRole("heading", { level: 2, name: "No cards yet" })).toBeInTheDocument();
    expect(screen.getByText("Add cards to start studying this deck.")).toBeInTheDocument();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(
      within(screen.getByRole("region", { name: "No cards yet" })).getByRole("button", { name: "Add card" })
    );
    // Then: Verify the expected result in the assertions below.
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("renders empty state with Clear filters action for filter-zero", async () => {
    // Given: Prepare `onClear` and any shared test state below.
    const onClear = vi.fn();
    render(
      <CardList
        {...handlers}
        deckName="Deck"
        cards={[]}
        empty={{
          reason: "filter-zero",
          onClearFilters: onClear,
        }}
      />
    );

    expect(screen.getByRole("heading", { level: 2, name: "No cards match the active filters" })).toBeInTheDocument();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    // Then: Verify the expected result in the assertions below.
    expect(onClear).toHaveBeenCalledOnce();
  });
});
