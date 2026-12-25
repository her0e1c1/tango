import type { Meta, StoryObj } from "@storybook/react-vite";

import * as fixture from "@/storybook/fixture";

import { Select } from "./Select";

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Shared/Forms/Select",
  component: Select,
  tags: ["autodocs"],
  args: {
    "aria-label": "Option selector",
    options: fixture.form.options.default,
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

const optionsWithBlank = [{ label: "", value: "" }, ...fixture.form.options.default];

export const Default: Story = {};

export const Invalid: Story = {
  args: { options: optionsWithBlank, required: true, defaultValue: "" },
};

export const States: Story = {
  render: () => (
    <div className="grid gap-4">
      <Select aria-label="Default selector" options={fixture.form.options.default} />
      <Select aria-label="Empty selector" options={optionsWithBlank} />
      <Select aria-label="Disabled selector" options={fixture.form.options.default} disabled />
    </div>
  ),
};

export const LongValue: Story = {
  args: {
    options: [
      {
        label: "A deliberately long selected option demonstrates how the shared select behaves at constrained widths",
        value: "long",
      },
    ],
    defaultValue: "long",
  },
};

export const LightAndDark: Story = {
  render: () => (
    <div className="grid gap-4">
      <div className="bg-canvas p-4 text-ink">
        <Select aria-label="Light surface selector" options={fixture.form.options.default} />
      </div>
      <div className="dark bg-canvas p-4 text-ink">
        <Select aria-label="Dark surface selector" options={fixture.form.options.default} />
      </div>
    </div>
  ),
};

export const NarrowViewport: Story = {
  args: {
    options: [{ label: "A long option in a narrow mobile viewport", value: "mobile" }],
    defaultValue: "mobile",
  },
  globals: { viewport: { value: "iphone5", isRotated: false } },
};

export const Tablet: Story = {
  ...LongValue,
  args: {
    ...LongValue.args,
    options: [...(LongValue.args?.options ?? []), { label: "Another option", value: "other" }],
  },
  decorators: [
    (StoryComponent) => (
      <div className="max-w-sm min-w-0">
        <StoryComponent />
      </div>
    ),
  ],
  globals: { theme: "light", viewport: { value: "ipad", isRotated: false } },
};

export const Desktop: Story = {
  ...States,
  decorators: [
    (StoryComponent) => (
      <div className="max-w-sm min-w-0">
        <StoryComponent />
      </div>
    ),
  ],
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const MobileDark: Story = {
  render: (args) => (
    <div className="grid min-w-0 gap-4">
      <Select {...args} {...LongValue.args} />
      <Select {...args} options={optionsWithBlank} defaultValue="" />
      <Select {...args} disabled />
    </div>
  ),
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};
