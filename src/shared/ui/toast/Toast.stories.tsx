import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { AiOutlineArrowRight } from "react-icons/ai";

import type { ToastTone } from ".";
import { ToastViewport } from "./Toast";
import { dismissToast, showToast } from "./model";

interface ToastStoryProps {
  messageKey: string;
  messageParams?: Readonly<Record<string, string | number>>;
  tone: ToastTone;
  dismissible?: boolean;
  visualContent?: React.ReactNode;
}

const useStoryToast = (props: ToastStoryProps) => {
  React.useEffect(() => {
    const id = showToast({
      messageKey: props.messageKey,
      messageParams: props.messageParams,
      tone: props.tone,
      durationMs: null,
      dismissible: props.dismissible ?? true,
      visualContent: props.visualContent,
    });
    return () => dismissToast(id);
  }, [props.dismissible, props.messageKey, props.messageParams, props.tone, props.visualContent]);
};

const ToastStory = (props: ToastStoryProps) => {
  useStoryToast(props);
  return <ToastViewport />;
};

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Shared/Feedback/Toast",
  component: ToastStory,
  tags: ["autodocs"],
  args: {
    messageKey: "account.toast.signInSuccess",
    tone: "neutral",
  },
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "400px" } } },
} satisfies Meta<typeof ToastStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};
export const Success: Story = { args: { tone: "success" } };
export const Warning: Story = { args: { tone: "warning", messageKey: "deckFilter.saveError" } };
export const ErrorState: Story = {
  args: { tone: "error", messageKey: "toast.saveFailure" },
};
export const LongMessage: Story = {
  args: {
    tone: "error",
    messageKey: "deckImport.errors.storage",
  },
};
export const LongCardCreated: Story = {
  args: {
    tone: "success",
    messageKey: "cardForm.toast.created",
    messageParams: { name: "A long card with useful context and a detailed explanation. ".repeat(32) },
  },
  globals: { viewport: { value: "iphone5", isRotated: false } },
};
export const LongCardCreatedJapanese: Story = {
  ...LongCardCreated,
  parameters: { locale: "ja" },
};
export const NonInteractive: Story = {
  args: {
    dismissible: false,
    messageKey: "studySession.feedback.swipedRight",
    messageParams: { action: "RateGood" },
  },
};
export const DirectionIcon: Story = {
  args: {
    dismissible: false,
    messageKey: "studySession.feedback.swipedRight",
    messageParams: { action: "RateGood" },
    visualContent: <AiOutlineArrowRight aria-hidden="true" className="text-3xl" />,
  },
};
export const Dark: Story = {
  args: { tone: "success" },
  globals: { theme: "dark" },
};

export const WithParameters: Story = {
  args: { tone: "success", messageKey: "deckImport.toast.imported", messageParams: { count: 3 } },
};

export const Tablet: Story = {
  ...LongCardCreated,
  globals: { theme: "light", viewport: { value: "ipad", isRotated: false } },
};

export const Desktop: Story = {
  ...Neutral,
  argTypes: { tone: { control: "radio", options: ["neutral", "success", "warning", "error"] } },
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const MobileDark: Story = {
  ...LongCardCreatedJapanese,
  args: { ...LongCardCreatedJapanese.args, messageParams: { name: "長い名前の学習カードと詳しい説明".repeat(20) } },
  argTypes: { tone: { control: "radio", options: ["neutral", "success", "warning", "error"] } },
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};

export const Landscape: Story = {
  ...LongCardCreated,
  globals: { theme: "light", viewport: { value: "landscape812", isRotated: false } },
};
