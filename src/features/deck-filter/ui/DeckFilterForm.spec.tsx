import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type * as React from "react";
import { getI18n } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { DeckFilterForm } from "./DeckFilterForm";

const tagNames = () => screen.getAllByRole<HTMLInputElement>("checkbox").map((checkbox) => checkbox.value);

const ControlledDeckFilterForm: React.FC<{ tags: string[]; initialSelectedTags?: string[] }> = ({
  tags,
  initialSelectedTags = [],
}) => {
  const [selectedTags, setSelectedTags] = useState(initialSelectedTags);

  return (
    <DeckFilterForm
      tags={tags}
      selectedTags={selectedTags}
      matchAll={false}
      onSelectedTagsChange={setSelectedTags}
      onMatchAllChange={vi.fn()}
    />
  );
};

describe("CARD-LIST-ACTIONS-01 STUDY-SESSION-08 DeckFilterForm", () => {
  it("filters by tags without manual difficulty controls", async () => {
    // Given: Prepare `select` and any shared test state below.
    const select = vi.fn();
    render(
      <DeckFilterForm
        tags={["one", "two"]}
        selectedTags={[]}
        matchAll={false}
        onSelectedTagsChange={select}
        onMatchAllChange={vi.fn()}
      />
    );
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("checkbox", { name: "one" }));
    // Then: Verify the expected result in the assertions below.
    expect(select).toHaveBeenCalledWith(["one"]);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("reports tag, clear, and explicit match-mode changes with a deduplicated selection count", async () => {
    // Given: Prepare `user`, `onSelectedTagsChange`, `onMatchAllChange` and any shared test state below.
    const user = userEvent.setup();
    const onSelectedTagsChange = vi.fn();
    const onMatchAllChange = vi.fn();
    const filter = (matchAll: boolean) => (
      <DeckFilterForm
        tags={["one", "two"]}
        selectedTags={["one", "one"]}
        matchAll={matchAll}
        onSelectedTagsChange={onSelectedTagsChange}
        onMatchAllChange={onMatchAllChange}
      />
    );
    const view = render(filter(false));

    const region = screen.getByRole("region", { name: "Tags" });
    expect(within(region).getByText("1 selected")).toBeVisible();
    expect(within(region).getByRole("group", { name: "Match" })).toBeVisible();
    expect(within(region).getByRole("radio", { name: "Any" })).toBeChecked();
    expect(within(region).getByRole("radio", { name: "All" })).not.toBeChecked();
    expect(within(region).getByRole("button", { name: "Clear" })).toBeEnabled();

    // When: Exercise `user.click` with the prepared inputs.
    await user.click(within(region).getByRole("checkbox", { name: "two" }));
    await user.click(within(region).getByRole("checkbox", { name: "one" }));
    await user.click(within(region).getByRole("radio", { name: "All" }));
    view.rerender(filter(true));
    await user.click(within(region).getByRole("radio", { name: "Any" }));
    await user.click(within(region).getByRole("button", { name: "Clear" }));

    // Then: Verify the expected result in the assertions below.
    expect(onSelectedTagsChange).toHaveBeenNthCalledWith(1, ["one", "two"]);
    expect(onSelectedTagsChange).toHaveBeenNthCalledWith(2, []);
    expect(onSelectedTagsChange).toHaveBeenNthCalledWith(3, []);
    expect(onMatchAllChange).toHaveBeenNthCalledWith(1, true);
    expect(onMatchAllChange).toHaveBeenNthCalledWith(2, false);
  });

  it("keeps selected and stale tags first while progressively disclosing unselected tags", async () => {
    // Given: Prepare `user`, `tags`, `showMore` and any shared test state below.
    const user = userEvent.setup();
    const tags = [
      "one",
      "two",
      "three",
      "four",
      "five",
      "six",
      "seven",
      "eight",
      "nine",
      "ten",
      "eleven",
      "twelve",
      "two",
    ];
    render(<ControlledDeckFilterForm tags={tags} initialSelectedTags={["stale", "four", "stale"]} />);

    expect(tagNames()).toEqual(["stale", "four", "one", "two", "three", "five", "six", "seven", "eight", "nine"]);
    const showMore = screen.getByRole("button", { name: "Show 3 more tags" });
    expect(showMore).toHaveAttribute("aria-expanded", "false");
    expect(showMore).toHaveAttribute("aria-controls");

    // When: Exercise `user.click` with the prepared inputs.
    await user.click(showMore);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Show fewer tags" })).toHaveAttribute("aria-expanded", "true");
    expect(tagNames()).toEqual([
      "stale",
      "four",
      "one",
      "two",
      "three",
      "five",
      "six",
      "seven",
      "eight",
      "nine",
      "ten",
      "eleven",
      "twelve",
    ]);

    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("checkbox", { name: "twelve" }));
    // Then: Verify the expected result in the assertions below.
    expect(tagNames().slice(0, 3)).toEqual(["stale", "four", "twelve"]);
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "Show fewer tags" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("checkbox", { name: "twelve" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "twelve" })).toBeChecked();
    expect(screen.queryByRole("checkbox", { name: "ten" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "eleven" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show 2 more tags" })).toHaveAttribute("aria-expanded", "false");
  });

  it("moves keyboard focus through newly revealed tags and keeps it on the disclosure when collapsing", async () => {
    // Given: Prepare `user`, `tags`, `showMore` and any shared test state below.
    const user = userEvent.setup();
    const tags = Array.from({ length: 12 }, (_, index) => `tag-${String(index + 1)}`);
    render(<ControlledDeckFilterForm tags={tags} />);

    const showMore = screen.getByRole("button", { name: "Show 4 more tags" });
    showMore.focus();
    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard("{Enter}");

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("checkbox", { name: "tag-9" })).toHaveFocus();
    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("checkbox", { name: "tag-10" })).toHaveFocus();
    // When: Exercise `user.tab` with the prepared inputs.
    await user.tab();
    await user.tab();
    await user.tab();

    const showFewer = screen.getByRole("button", { name: "Show fewer tags" });
    // Then: Verify the expected result in the assertions below.
    expect(showFewer).toHaveFocus();
    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard(" ");

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Show 4 more tags" })).toHaveFocus();
    expect(screen.queryByRole("checkbox", { name: "tag-9" })).not.toBeInTheDocument();
  });

  it("moves focus to a remaining tag when deselection removes a collapsed chip", async () => {
    // Given: Prepare `user`, `tags` and any shared test state below.
    const user = userEvent.setup();
    const tags = Array.from({ length: 12 }, (_, index) => `tag-${String(index + 1)}`);
    render(<ControlledDeckFilterForm tags={tags} initialSelectedTags={["tag-12"]} />);

    screen.getByRole("checkbox", { name: "tag-12" }).focus();
    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard(" ");

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("checkbox", { name: "tag-12" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "tag-1" })).toHaveFocus();
  });

  it("moves focus to the match controls when the last stale selected tag disappears", async () => {
    // Given: Prepare `user` and any shared test state below.
    const user = userEvent.setup();
    render(<ControlledDeckFilterForm tags={[]} initialSelectedTags={["stale"]} />);

    screen.getByRole("checkbox", { name: "stale" }).focus();
    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard(" ");

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("checkbox", { name: "stale" })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Any" })).toHaveFocus();
  });

  it("moves focus before Clear disables itself", async () => {
    // Given: Prepare `user` and any shared test state below.
    const user = userEvent.setup();
    render(<ControlledDeckFilterForm tags={["one"]} initialSelectedTags={["one"]} />);

    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "Clear" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Any" })).toHaveFocus();
  });

  it("omits disclosure when there are no more than eight unselected tags", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckFilterForm
        tags={Array.from({ length: 8 }, (_, index) => `tag-${String(index + 1)}`)}
        selectedTags={[]}
        matchAll={false}
        onSelectedTagsChange={vi.fn()}
        onMatchAllChange={vi.fn()}
      />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("No filter")).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
    expect(screen.getAllByRole("checkbox")).toHaveLength(8);
    expect(screen.queryByRole("button", { name: /Show/ })).not.toBeInTheDocument();
  });

  it("shows a simple empty state when no tags are available", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckFilterForm
        tags={[]}
        selectedTags={[]}
        matchAll={true}
        onSelectedTagsChange={vi.fn()}
        onMatchAllChange={vi.fn()}
      />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("No tags available.")).toBeVisible();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Show/ })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "All" })).toBeChecked();
  });

  it("bounds a large all-selected tag list while keeping every selection available", () => {
    // Given: Prepare `tags` and any shared test state below.
    const tags = Array.from({ length: 120 }, (_, index) => `tag-${String(index + 1)}`);
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckFilterForm
        tags={tags}
        selectedTags={tags}
        matchAll={false}
        onSelectedTagsChange={vi.fn()}
        onMatchAllChange={vi.fn()}
      />
    );

    const tagChoices = screen.getByRole("group", { name: "Tag choices" });
    // Then: Verify the expected result in the assertions below.
    expect(within(tagChoices).getAllByRole("checkbox")).toHaveLength(120);
    expect(tagChoices).toHaveClass("max-h-64", "overflow-y-auto");
    expect(screen.getByText("120 selected")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Show/ })).not.toBeInTheDocument();
  });

  it("keeps a long tag available through its native checkbox", () => {
    // Given: Prepare `longTag` and any shared test state below.
    const longTag = "averylongunbrokentag".repeat(12);
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckFilterForm
        tags={[longTag]}
        selectedTags={[]}
        matchAll={false}
        onSelectedTagsChange={vi.fn()}
        onMatchAllChange={vi.fn()}
      />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("checkbox", { name: longTag })).toBeVisible();
  });

  it("keeps the expanded filter and tag controls mounted when the locale changes", async () => {
    // Given: Prepare `user`, `tags` and any shared test state below.
    const user = userEvent.setup();
    const tags = Array.from({ length: 10 }, (_, index) => `tag-${String(index + 1)}`);
    render(<ControlledDeckFilterForm tags={tags} />);
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "Show 2 more tags" }));
    const disclosure = screen.getByRole("button", { name: "Show fewer tags" });
    const revealedTag = screen.getByRole("checkbox", { name: "tag-9" });

    act(() => {
      void getI18n().changeLanguage("ja");
    });

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "表示するタグを減らす" })).toBe(disclosure);
    expect(screen.getByRole("checkbox", { name: "tag-9" })).toBe(revealedTag);
    expect(disclosure).toHaveAttribute("aria-expanded", "true");
  });
});
