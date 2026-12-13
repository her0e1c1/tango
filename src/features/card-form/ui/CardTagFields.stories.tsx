import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useForm } from "react-hook-form";

import type { CardContentInput } from "@/entities/card";
import { CATEGORY } from "@/entities/deck";
import { withPageLayout } from "@/storybook/PageLayoutDecorator";
import * as fixture from "@/storybook/fixture";

import { useCardTagFields } from "../model/useCardTagFields";
import { CardTagFields } from "./CardTagFields";

const CardTagFieldsStory = ({ tags }: { tags: string[] }) => {
  const form = useForm<CardContentInput>({ defaultValues: { frontText: "", backText: "", tags } });
  return <CardTagFields {...useCardTagFields(form, [])} availableTags={CATEGORY} form={form} />;
};

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Rendering alone adds no behavioral checks.
const meta = {
  title: "Features/Card Form/CardTagFields",
  component: CardTagFieldsStory,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withPageLayout],
  args: { tags: fixture.card.default.tags },
} satisfies Meta<typeof CardTagFieldsStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { tags: [] } };
export const LongTags: Story = { args: { tags: [...fixture.tags.toolong] } };
export const TagSelection: Story = {
  play: ({ canvasElement }) => {
    flushSync(() => {
      canvasElement.querySelector<HTMLButtonElement>('button[aria-label="Edit tags"]')?.click();
    });
  },
};
