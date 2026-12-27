import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { withPageLayout } from "@/storybook/PageLayoutDecorator";

import { CardFormHeader } from "./CardFormHeader";

const meta = {
  title: "Features/Card Form/CardFormHeader",
  component: CardFormHeader,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withPageLayout],
  args: {
    title: "Edit card",
    disabled: false,
    onBack: fn(),
  },
} satisfies Meta<typeof CardFormHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };

export const LongDescription: Story = {
  args: {
    title: "Create card",
    description: "Add a card to Business English — presentations, meetings and everyday communication.",
  },
};

export const MobileDark: Story = {
  ...LongDescription,
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};
