import type { Meta, StoryObj } from "@storybook/react-vite";
import { useForm } from "react-hook-form";

import { BackText, type Card, type CardContentInput } from "@/entities/card";
import { withPageLayout } from "@/storybook/PageLayoutDecorator";
import * as fixture from "@/storybook/fixture";

import { useCardPreviewContent } from "../model/queries/useCardPreviewContent";
import { CardSideFields } from "./CardSideFields";

const CardSideFieldsStory = ({ card }: { card: Card }) => {
  const form = useForm<CardContentInput>({
    defaultValues: { frontText: card.frontText, backText: card.backText, tags: card.tags },
  });
  const preview = useCardPreviewContent(form.control, "raw", false);
  return <CardSideFields preview={<BackText {...preview} />} form={form} />;
};

// Given: Story args and parameters define the render scenario below.
// When: Storybook renders the exported variant.
// Then: Rendering alone adds no behavioral checks.
// CardFields.stories.tsx covers the validation, back-side, and viewport states through the composed form.
const meta = {
  title: "Features/Card Form/CardSideFields",
  component: CardSideFieldsStory,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withPageLayout],
  args: { card: fixture.card.default },
} satisfies Meta<typeof CardSideFieldsStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
