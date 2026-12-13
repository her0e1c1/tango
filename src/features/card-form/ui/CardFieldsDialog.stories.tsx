import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { CardFieldsDialog } from "./CardFieldsDialog";

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant.
// Then: Rendering alone adds no behavioral checks.
const meta = {
  title: "Features/Card Form/CardFieldsDialog",
  component: CardFieldsDialog,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "400px" } } },
  args: { title: "Back", onClose: fn(), children: <p className="text-body">Dialog content</p> },
} satisfies Meta<typeof CardFieldsDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Expanded: Story = { args: { expanded: true } };
export const CloseLabel: Story = { args: { title: "Select tags", closeLabel: "Close" } };
export const Mobile: Story = {
  args: { expanded: true },
  globals: { viewport: { value: "iphonex", isRotated: false } },
};
