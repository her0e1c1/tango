import type { Meta, StoryObj } from "@storybook/react-vite";

import * as fixture from "@/storybook/fixture";

import { MathContent } from "./Math";

// remark-math keeps $$x$$ on one line inline; only $$ marks on lines of their own make a display formula.
const inline = `Einstein's ${fixture.math.inline} fits in a sentence.`;
const display = "The formula stands on its own line.\n\n$$\nE = mc^2\n$$\n\nThe text continues below it.";

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Shared/Content/Math",
  component: MathContent,
  tags: ["autodocs"],
  args: {},
} satisfies Meta<typeof MathContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inline: Story = {
  args: {
    text: inline,
  },
};

export const Block: Story = {
  args: {
    text: display,
  },
};

export const Markdown: Story = {
  args: {
    text: fixture.math.markdown,
  },
};

export const WideMobile: Story = {
  args: {
    text: "$$\n\\sum_{i=1}^{n} \\frac{x_i^2 + y_i^2}{\\sqrt{a_i^2 + b_i^2}} = \\prod_{j=1}^{m}(1 + z_j)\n$$",
  },
  globals: { viewport: { value: "iphone5", isRotated: false } },
};

export const Mistyped: Story = {
  args: {
    text: "The unfinished $\\frac{1}{$ keeps its source and the sentence around it.\n\n$$\n\\sqrt{2\n$$\n\nThe text after it stays readable.",
  },
};

export const Dark: Story = {
  ...Markdown,
  globals: { theme: "dark" },
};

export const Tablet: Story = {
  args: {
    text: `${fixture.math.markdown}\n${WideMobile.args?.text}\n\n| Name | Value |\n| --- | --- |\n| Formula | A long table value |`,
  },
  globals: { theme: "light", viewport: { value: "ipad", isRotated: false } },
};

export const Desktop: Story = {
  args: { text: `${inline}\n${fixture.math.markdown}\n${display}\n\n${display}` },
  decorators: [
    (StoryComponent) => (
      <div className="max-w-2xl min-w-0">
        <StoryComponent />
      </div>
    ),
  ],
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const MobileDark: Story = {
  ...Tablet,
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};
