import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { CardFieldsDialog } from "./CardFieldsDialog";

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant.
// Then: Rendering alone adds no behavioral checks.
// CardFields.stories.tsx covers the tag dialog's close label and the mobile and landscape viewports.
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
