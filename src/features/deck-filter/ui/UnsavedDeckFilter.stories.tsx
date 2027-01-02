import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { UnsavedDeckFilter } from "./UnsavedDeckFilter";

const meta = {
  title: "Features/Deck Filter/UnsavedDeckFilter",
  component: UnsavedDeckFilter,
  tags: ["autodocs"],
  args: { onRetry: fn(), filterControlRef: { current: null } },
} satisfies Meta<typeof UnsavedDeckFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const JapaneseMobileDark: Story = {
  parameters: { locale: "ja" },
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};
