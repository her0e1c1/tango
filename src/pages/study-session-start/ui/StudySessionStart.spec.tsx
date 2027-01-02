import type React from "react";
import { act, render, screen } from "@testing-library/react";
import { getI18n } from "react-i18next";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

import { StudySessionStart } from "./StudySessionStart";

const renderView = (overrides: Partial<React.ComponentProps<typeof StudySessionStart>> = {}) => {
  const onClickStart = vi.fn();
  const onClearFilters = vi.fn();
  const view = render(
    <StudySessionStart
      deckName="Japanese vocabulary"
      maxNumberOfCardsToLearn={24}
      cardsLength={123}
      hasHeldCards
      waitingCardCount={0}
      nextDueAt={undefined}
      onClickStart={onClickStart}
      onClearFilters={onClearFilters}
      selectedTagCount={0}
      filterSlot={<div>Filter controls</div>}
      {...overrides}
    />
  );
  return { ...view, onClickStart, onClearFilters };
};

describe("SETTINGS-04 PLAYWRIGHT-STUDY-SESSION-START-04 PLAYWRIGHT-STUDY-SESSION-START-02 PLAYWRIGHT-STUDY-SESSION-START-15 PLAYWRIGHT-STUDY-SESSION-START-20 PLAYWRIGHT-STUDY-SESSION-START-25 PLAYWRIGHT-STUDY-SESSION-START-47 StudySessionStart", () => {
  it("shows deck context, capped session size, the limit, and closed filters", async () => {
    // Given: Prepare `view` and any shared test state below.
    const view = renderView();

    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "24 cards in this session" })).toBeVisible();
    expect(screen.getByText("Maximum cards: 24 of 123.")).toBeVisible();
    expect(screen.queryByText("123 cards match your filters.")).not.toBeInTheDocument();
    expect(screen.getByText("No filter")).toBeVisible();
    expect(screen.getByText("Filter controls")).not.toBeVisible();
    expect(screen.queryByRole("button", { name: "tango" })).not.toBeInTheDocument();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Start 24 cards" }));
    // Then: Verify the expected result in the assertions below.
    expect(view.onClickStart).toHaveBeenCalledOnce();
  });

  it("keeps the selected tag count visible and opens the filters on request", async () => {
    // Given: Two tags limit the session.
    renderView({ selectedTagCount: 2 });
    expect(screen.getByText("2 selected")).toBeVisible();
    // When: Open the tags.
    await userEvent.click(screen.getByText("Tags"));
    // Then: The filter controls are shown.
    expect(screen.getByText("Filter controls")).toBeVisible();
  });

  it("uses singular wording", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `renderView` with the prepared inputs.
    renderView({ maxNumberOfCardsToLearn: 1, cardsLength: 1 });
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("1 card matches your filters.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Start 1 card" })).toBeVisible();
  });

  it.each([0, -1, 123, 124])(
    "uses all matching cards without a limit message when the maximum is %i",
    (maxNumberOfCardsToLearn) => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Exercise `renderView` with the prepared inputs.
      renderView({ maxNumberOfCardsToLearn, cardsLength: 123 });
      // Then: Verify the expected result in the assertions below.
      expect(screen.getByRole("button", { name: "Start 123 cards" })).toBeVisible();
      expect(screen.getByText("123 cards match your filters.")).toBeVisible();
      expect(screen.queryByText(/^Maximum cards:/u)).not.toBeInTheDocument();
    }
  );

  it("explains and disables an empty session", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `renderView` with the prepared inputs.
    renderView({ cardsLength: 0 });
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("No cards match your filters.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Start 0 cards" })).toBeDisabled();
  });

  // A local wall-clock time formats the same in every host time zone.
  const nextDueAt = new Date(2026, 6, 2, 9, 30).getTime();

  it.each([
    ["no tag match", { hasHeldCards: true, nextDueAt: undefined }, "en", "No cards match your filters."],
    ["no held Card", { hasHeldCards: false, nextDueAt: undefined }, "en", "No cards held on this device."],
    ["no held Card", { hasHeldCards: false, nextDueAt: undefined }, "ja", "この端末に保持中のカードはありません。"],
    [
      "the review schedule",
      { hasHeldCards: true, waitingCardCount: 3, nextDueAt },
      "en",
      "Next review: Jul 2, 2026, 9:30 AM.",
    ],
    [
      "the review schedule",
      { hasHeldCards: true, waitingCardCount: 3, nextDueAt },
      "ja",
      "次回の復習は2026/07/02 9:30です。",
    ],
  ])("explains an empty session caused by %s in %s", (_reason, cards, language, message) => {
    // Given: No Card is eligible for the given reason, in the given language.
    act(() => {
      void getI18n().changeLanguage(language);
    });
    // When: Render the summary.
    renderView({ cardsLength: 0, ...cards });
    // Then: The summary names that reason and Start stays disabled.
    expect(screen.getByText(message, { exact: true })).toBeVisible();
    expect(screen.getByRole("button", { name: language === "en" ? "Start 0 cards" : "0枚で開始" })).toBeDisabled();
  });

  it.each([
    ["en", 1, "1 card is not due yet. Next review: Jul 2, 2026, 9:30 AM."],
    ["en", 3, "3 cards are not due yet. Next review: Jul 2, 2026, 9:30 AM."],
    ["ja", 3, "3枚は復習時刻の前です。次回の復習は2026/07/02 9:30です。"],
  ])("explains in %s that %i matching Cards wait for review next to the ready ones", (language, waiting, message) => {
    // Given: Two Cards are ready and the review schedule holds the others back.
    act(() => {
      void getI18n().changeLanguage(language);
    });
    // When: Render the summary.
    renderView({ cardsLength: 2, waitingCardCount: waiting, nextDueAt });
    // Then: It names the waiting Cards instead of calling the ready ones all that match, and Start keeps its count.
    expect(screen.getByText(message, { exact: true })).toBeVisible();
    expect(screen.queryByText(/match your filters|フィルターに一致/u)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: language === "en" ? "Start 2 cards" : "2枚で開始" })).toBeEnabled();
  });

  it("keeps the limit message when the maximum also limits the ready Cards", () => {
    // Given: Two Cards are ready, three wait for review, and the maximum is 1.
    // When: Render the summary.
    renderView({ maxNumberOfCardsToLearn: 1, cardsLength: 2, waitingCardCount: 3, nextDueAt });
    // Then: The summary explains the limit that decides the number of Cards to start.
    expect(screen.getByText("Maximum cards: 1 of 2.")).toBeVisible();
    expect(screen.queryByText(/not due yet/u)).not.toBeInTheDocument();
  });

  it("clears the tag filter that leaves no card and moves focus to the tags", async () => {
    // Given: Two selected tags match none of the held Cards.
    const view = renderView({ cardsLength: 0, selectedTagCount: 2 });
    const clear = screen.getByRole("button", { name: "Clear filters" });
    clear.focus();
    // When: Press Clear filters with the keyboard.
    await userEvent.keyboard("{Enter}");
    // Then: The clear is requested once and focus stays on the page's tag control.
    expect(view.onClearFilters).toHaveBeenCalledOnce();
    expect(screen.getByText((_text, element) => element?.tagName === "SUMMARY")).toHaveFocus();
  });

  it.each([
    ["Cards are ready", { cardsLength: 1 }],
    ["no Card is held", { cardsLength: 0, hasHeldCards: false }],
    ["matching Cards wait for review", { cardsLength: 0, waitingCardCount: 1, nextDueAt }],
  ])("does not offer to clear the tag filter when %s", (_reason, overrides) => {
    // Given: Two tags are selected, but they are not what leaves the session empty.
    // When: Render the summary.
    renderView({ selectedTagCount: 2, ...overrides });
    // Then: Clear filters is not offered.
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });

  it("places filter controls before the start action in keyboard order", async () => {
    // Given: Prepare `user` and any shared test state below.
    const user = userEvent.setup();
    renderView({ filterSlot: <button type="button">Filter control</button> });
    await user.click(screen.getByText("Tags"));

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Filter control" })).toHaveFocus();

    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Start 24 cards" })).toHaveFocus();
  });

  it("localizes session counts without translating the Deck name", () => {
    // Given: Use this case's inputs and any shared test setup.
    renderView({ maxNumberOfCardsToLearn: 1, cardsLength: 1 });

    // When: Exercise `act` with the prepared inputs.
    act(() => {
      void getI18n().changeLanguage("ja");
    });

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "Japanese vocabulary" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "1枚をこのセッションで学習" })).toBeVisible();
    expect(screen.getByText("フィルターに一致するカードは1枚です。")).toBeVisible();
    expect(screen.getByRole("button", { name: "1枚で開始" })).toBeVisible();
  });
});
