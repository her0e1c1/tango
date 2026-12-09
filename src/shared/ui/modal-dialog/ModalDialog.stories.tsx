import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { fn } from "storybook/test";

import { ModalDialog } from "./ModalDialog";

// The dialog needs a ref to its initial focus target, which args cannot carry.
const ModalDialogExample = ({ onCancel }: { onCancel: () => void }) => {
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  return (
    <ModalDialog
      aria-labelledby={titleId}
      initialFocusRef={closeRef}
      onCancel={onCancel}
      className="w-[calc(100%_-_2*var(--spacing-shell-gutter))] max-w-reading rounded-surface border border-border bg-surface-elevated p-4 text-ink shadow-elevated backdrop:bg-canvas/70 sm:p-6"
    >
      <h2 id={titleId} className="text-title font-bold">
        Dialog title
      </h2>
      <p className="mt-4 text-body text-ink-muted">Content behind the dialog stays inert until it closes.</p>
      <button
        ref={closeRef}
        type="button"
        className="mt-6 min-h-touch rounded-control border border-border px-4 font-bold"
        onClick={onCancel}
      >
        Close
      </button>
    </ModalDialog>
  );
};

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Shared/ModalDialog",
  component: ModalDialogExample,
  tags: ["autodocs"],
  args: { onCancel: fn() },
  parameters: {
    layout: "fullscreen",
    docs: { story: { inline: false, height: "400px" } },
  },
} satisfies Meta<typeof ModalDialogExample>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Mobile: Story = {
  globals: { theme: "light", viewport: { value: "iphone5", isRotated: false } },
};

export const Dark: Story = {
  globals: { theme: "dark", viewport: { value: "desktop1280", isRotated: false } },
};
