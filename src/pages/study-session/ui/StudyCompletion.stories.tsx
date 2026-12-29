import type { Meta, StoryObj } from "@storybook/react-vite";

import { withPageLayout } from "@/storybook/PageLayoutDecorator";

import { StudyCompletion } from "./StudyCompletion";

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Pages/Study Session/StudyCompletion",
  component: StudyCompletion,
  tags: ["autodocs"],
  decorators: [withPageLayout],
  args: {
    cardCount: 12,
    ratings: { again: 2, hard: 1, good: 7, easy: 1 },
    next: { status: "review", due: 3, new: 16 },
    onClickBack: () => undefined,
    onClickStudyNext: () => undefined,
  },
} satisfies Meta<typeof StudyCompletion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SingleCard: Story = {
  args: { cardCount: 1, ratings: { again: 0, hard: 0, good: 1, easy: 0 } },
};

export const WithoutReviewSchedule: Story = {
  args: { next: { status: "study" } },
};

export const NothingLeft: Story = {
  args: { next: { status: "done", nextDueAt: undefined } },
};

export const NextReview: Story = {
  args: { next: { status: "done", nextDueAt: new Date(2026, 6, 2, 9).getTime() } },
};

export const MobileNextReview: Story = {
  ...NextReview,
  parameters: { locale: "ja" },
  globals: { theme: "light", viewport: { value: "iphone5", isRotated: false } },
};

export const RatingsUnknown: Story = {
  args: { ratings: undefined },
};

export const Mobile: Story = {
  parameters: { locale: "ja" },
  globals: { theme: "light", viewport: { value: "iphone5", isRotated: false } },
};

export const Tablet: Story = {
  ...Default,
  globals: { theme: "light", viewport: { value: "ipad", isRotated: false } },
};

export const Desktop: Story = {
  ...Default,
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const Dark: Story = {
  ...Default,
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};

export const MobileDark: Story = {
  ...Mobile,
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};
