import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { flushSync } from "react-dom";
import { fn } from "storybook/test";

import * as fixture from "@/storybook/fixture";
import { withPageLayout } from "@/storybook/PageLayoutDecorator";
import { studyPreferencesLimits } from "@/entities/preference";
import { DeckFilterForm } from "@/features/deck-filter";

import { StudySessionOptions, StudySessionStart } from "./StudySessionStart";

const Filters: React.FC<{
  initialSelectedTags: string[];
  initialTagAndFilter: boolean;
  tags: readonly string[];
}> = (props) => {
  const [selectedTags, setSelectedTags] = React.useState(props.initialSelectedTags);
  const [tagAndFilter, setTagAndFilter] = React.useState(props.initialTagAndFilter);

  return (
    <DeckFilterForm
      tags={[...props.tags]}
      selectedTags={selectedTags}
      tagAndFilter={tagAndFilter}
      setSelectedTags={setSelectedTags}
      setTagAndFilter={setTagAndFilter}
    />
  );
};

const filters = (selectedTags: string[] = [], tagAndFilter = false, tags: readonly string[] = fixture.tags.default) => (
  <Filters initialSelectedTags={selectedTags} initialTagAndFilter={tagAndFilter} tags={tags} />
);

const Options: React.FC<{ maxNumberOfCardsToLearn: number }> = (props) => {
  const [shuffled, setShuffled] = React.useState(false);
  const [maxNumberOfCardsToLearn, setMaxNumberOfCardsToLearn] = React.useState(props.maxNumberOfCardsToLearn);
  const [useCardInterval, setUseCardInterval] = React.useState(false);

  return (
    <StudySessionOptions
      shuffled={shuffled}
      maxNumberOfCardsToLearn={maxNumberOfCardsToLearn}
      maxNumberOfCardsToLearnLimits={studyPreferencesLimits.maxNumberOfCardsToLearn}
      useCardInterval={useCardInterval}
      onShuffledChange={setShuffled}
      onMaxNumberOfCardsToLearnChange={setMaxNumberOfCardsToLearn}
      onUseCardIntervalChange={setUseCardInterval}
    />
  );
};

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Pages/Study Session Start/StudySessionStart",
  component: StudySessionStart,
  tags: ["autodocs"],
  decorators: [withPageLayout],
  parameters: { layout: "fullscreen" },
  args: {
    deckName: fixture.deck.default.name,
    maxNumberOfCardsToLearn: 24,
    cardsLength: 123,
    hasHeldCards: true,
    waitingCardCount: 0,
    nextDueAt: undefined,
    selectedTagCount: 0,
    filterSlot: filters(),
    optionsSlot: <Options maxNumberOfCardsToLearn={24} />,
    onClickStart: fn(),
    onClearFilters: fn(),
  },
} satisfies Meta<typeof StudySessionStart>;

export default meta;
type Story = StoryObj<typeof meta>;

const openTags: Story["play"] = ({ canvasElement }) => {
  flushSync(() => {
    canvasElement.querySelector<HTMLElement>("summary")?.click();
  });
};

export const Default: Story = {};
export const Long: Story = {
  args: { deckName: fixture.deck.tooLongName.name },
};
export const ManyCardsAndCombinedFilters: Story = {
  args: {
    cardsLength: 1247,
    maxNumberOfCardsToLearn: 0,
    selectedTagCount: 12,
    filterSlot: filters([...fixture.tags.toolong.slice(0, 12)], true, fixture.tags.toolong),
    optionsSlot: <Options maxNumberOfCardsToLearn={0} />,
  },
};
export const DisabledStart: Story = {
  args: { cardsLength: 0, selectedTagCount: 2, filterSlot: filters(["tag 1", "tag 3"], true) },
};
export const WaitingForReview: Story = {
  args: { cardsLength: 0, waitingCardCount: 3, nextDueAt: new Date(2026, 6, 2, 9, 30).getTime() },
};
export const SomeWaitingForReview: Story = {
  args: { cardsLength: 2, waitingCardCount: 3, nextDueAt: new Date(2026, 6, 2, 9, 30).getTime() },
  globals: { viewport: { value: "iphone5", isRotated: false } },
};
export const SavingStart: Story = {
  args: { disabled: true, savingStart: true },
  globals: { viewport: { value: "iphone5", isRotated: false } },
};
export const NoCards: Story = {
  args: { cardsLength: 0, hasHeldCards: false },
};
export const Dark: Story = { ...ManyCardsAndCombinedFilters, globals: { theme: "dark" }, play: openTags };
export const Mobile320LongDeck: Story = {
  args: {
    deckName: fixture.deck.tooLongName.name,
    selectedTagCount: 12,
    filterSlot: filters([...fixture.tags.toolong.slice(0, 12)], true, fixture.tags.toolong),
  },
  globals: { viewport: { value: "iphone5", isRotated: false } },
  play: openTags,
};
export const Mobile375SafeArea: Story = {
  ...ManyCardsAndCombinedFilters,
  globals: { viewport: { value: "iphonex", isRotated: false } },
};
export const Mobile375DarkEmpty: Story = {
  args: {
    cardsLength: 0,
    deckName: fixture.deck.tooLongName.name,
    selectedTagCount: 12,
    filterSlot: filters([...fixture.tags.toolong.slice(0, 12)], true, fixture.tags.toolong),
  },
  globals: { theme: "dark", viewport: { value: "iphonex", isRotated: false } },
  play: openTags,
};

export const Tablet: Story = {
  ...Mobile320LongDeck,
  globals: { theme: "light", viewport: { value: "ipad", isRotated: false } },
};

export const Desktop: Story = {
  ...ManyCardsAndCombinedFilters,
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const MobileDark: Story = {
  ...Mobile320LongDeck,
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};

export const Landscape: Story = {
  ...Mobile320LongDeck,
  globals: { theme: "light", viewport: { value: "landscape812", isRotated: false } },
};
