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

// Given: Story args and parameters define the render scenario below.
// When: Storybook renders the exported variant.
// Then: Rendering alone adds no behavioral checks.
// CardFields.stories.tsx covers the empty, long-content, and tag-selection states through the composed form.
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
