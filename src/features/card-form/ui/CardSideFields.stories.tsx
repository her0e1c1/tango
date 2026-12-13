import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useForm } from "react-hook-form";

import { BackText, type Card, type CardContentInput } from "@/entities/card";
import { withPageLayout } from "@/storybook/PageLayoutDecorator";
import * as fixture from "@/storybook/fixture";

import { useCardPreviewContent } from "../model/queries/useCardPreviewContent";
import { CardSideFields } from "./CardSideFields";

const CardSideFieldsStory = ({ card, validationError }: { card: Card; validationError: boolean }) => {
  const form = useForm<CardContentInput>({
    defaultValues: { frontText: card.frontText, backText: card.backText, tags: card.tags },
    ...(validationError ? { errors: { frontText: { type: "custom" }, backText: { type: "custom" } } } : {}),
  });
  const preview = useCardPreviewContent(form.control, "raw", false);
  return <CardSideFields preview={<BackText {...preview} />} form={form} />;
};

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Rendering alone adds no behavioral checks.
const meta = {
  title: "Features/Card Form/CardSideFields",
  component: CardSideFieldsStory,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withPageLayout],
  args: { card: fixture.card.default, validationError: false },
} satisfies Meta<typeof CardSideFieldsStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ValidationError: Story = { args: { validationError: true } };
export const Back: Story = {
  play: ({ canvasElement }) => {
    flushSync(() => {
      canvasElement.querySelector<HTMLButtonElement>('[role="tab"][id$="-backText-tab"]')?.click();
    });
  },
};
