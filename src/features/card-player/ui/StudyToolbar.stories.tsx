import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { fn } from "storybook/test";

import { StudyToolbar } from "./StudyToolbar";

const InteractiveStudyToolbar: React.FC<React.ComponentProps<typeof StudyToolbar>> = (props) => {
  const [open, setOpen] = React.useState(props.open);

  return (
    <div className="relative h-40 bg-canvas text-ink">
      <StudyToolbar
        {...props}
        open={open}
        onToggleOpen={() => {
          props.onToggleOpen();
          setOpen((value) => !value);
        }}
      />
    </div>
  );
};

const meta = {
  title: "Features/Card Player/StudyToolbar",
  component: StudyToolbar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    open: false,
    helpTriggerRef: { current: null },
    help: { onOpen: fn() },
    viewMode: false,
    showViewMode: true,
    showBack: true,
    showHelp: true,
    showCardDetails: true,
    showSwipeControls: true,
    showPlaybackControls: true,
    showSkipControls: false,
    playbackControlsAvailable: true,
    onToggleOpen: fn(),
    onToggleHelp: fn(),
    onToggleViewMode: fn(),
    onToggleShowViewMode: fn(),
    onToggleShowBack: fn(),
    onBack: fn(),
    onToggleCardDetails: fn(),
    onToggleSwipeControls: fn(),
    onTogglePlaybackControls: fn(),
    onToggleSkipControls: fn(),
  },
  render: (args) => <InteractiveStudyToolbar {...args} />,
} satisfies Meta<typeof StudyToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ActionsOpen: Story = { args: { open: true } };

export const PlaybackUnavailable: Story = { args: { open: true, playbackControlsAvailable: false } };

export const WithEditLink: Story = {
  args: {
    open: true,
    editLink: { visible: true, onToggle: fn(), element: <a href="#edit">Edit</a> },
  },
};

export const Mobile: Story = {
  ...ActionsOpen,
  globals: { theme: "light", viewport: { value: "iphone5", isRotated: false } },
};

export const Dark: Story = {
  ...ActionsOpen,
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};
