import type { Meta, StoryObj } from "@storybook/react-vite";

import { FullScreen } from "./FullScreen";
import { Container } from "@/storybook/Decorator";

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Shared/Layout/FullScreen",
  component: FullScreen,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  args: {
    className: "bg-surface-muted text-ink",
  },
} satisfies Meta<typeof FullScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: <div className="p-shell-gutter">Exact dynamic viewport surface</div> },
  globals: {
    theme: "light",
  },
};

export const InContainer: Story = {
  args: { children: "text" },
  decorators: [
    (Story) => (
      <Container>
        <Story />
      </Container>
    ),
  ],
};

export const Mobile: Story = {
  ...Default,
  globals: { theme: "light", viewport: { value: "iphone5", isRotated: false } },
};

export const Desktop: Story = {
  ...Default,
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const MobileDark: Story = {
  ...Default,
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};
