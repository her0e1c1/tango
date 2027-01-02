import { flushSync } from "react-dom";
import { useCardTagFields, useCardPreviewContent } from "@/features/card-form";
import { BackText } from "@/entities/card";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { fn } from "storybook/test";

import type { Card, CardContentInput } from "@/entities/card";
import { CATEGORY } from "@/entities/deck";
import { withPageLayout } from "@/storybook/PageLayoutDecorator";
import * as fixture from "@/storybook/fixture";

import { CardEditor } from "./CardEditor";

interface CardEditorStoryProps {
  card: Card;
  isSaving: boolean;
  validationError: boolean;
  onCancel: () => void;
}

const CardEditorStory = ({ card, isSaving, validationError, onCancel }: CardEditorStoryProps) => {
  const form = useForm<CardContentInput>({
    defaultValues: { frontText: card.frontText, backText: card.backText, tags: card.tags },
  });

  useEffect(() => {
    if (validationError) {
      form.setError("frontText", { message: "Front text is required." });
      form.setError("backText", { message: "Back text is required." });
    }
  }, [form, validationError]);

  useEffect(() => {
    if (!isSaving) return;
    const pending = Promise.withResolvers<void>();
    // Drive the saving preview through RHF, just as a pending persistence request does.
    void form.handleSubmit(() => pending.promise)();
    return () => pending.resolve();
  }, [form, isSaving]);

  const preview = useCardPreviewContent(form.control, "raw", false);

  return (
    <CardEditor
      {...useCardTagFields(form, [])}
      cardInfo={{
        id: card.id,
        uniqueKey: card.uniqueKey,
        ...(card.createdAt ? { createdAt: card.createdAt } : {}),
      }}
      availableTags={CATEGORY}
      preview={<BackText {...preview} />}
      form={form}
      onCancel={onCancel}
      onSubmit={form.handleSubmit(() => undefined)}
    />
  );
};

const longCard = { ...fixture.card.long, tags: [...fixture.tags.toolong] };

const japaneseLongCard = {
  ...fixture.card.long,
  frontText: `教科書の第3章で学んだ表現を、例文の場面を思い浮かべながら日本語で説明してください。${"unbrokenfronttext0123456789".repeat(6)}`,
  tags: ["日本語能力試験N3の語彙と文型をまとめて復習するためのタグ", "unbrokentagname0123456789".repeat(3)],
};

const meta = {
  title: "Pages/Card Edit/CardEditor",
  component: CardEditorStory,
  tags: ["autodocs"],
  decorators: [withPageLayout],
  parameters: { layout: "fullscreen" },
  args: { card: fixture.card.default, isSaving: false, validationError: false, onCancel: fn() },
} satisfies Meta<typeof CardEditorStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Saving: Story = { args: { isSaving: true } };
export const ValidationError: Story = { args: { validationError: true } };
export const LongValues: Story = { args: { card: longCard } };
export const Dark: Story = { ...LongValues, globals: { theme: "dark" } };
export const Mobile: Story = { ...LongValues, globals: { viewport: { value: "iphonex", isRotated: false } } };

export const Tablet: Story = {
  ...LongValues,
  globals: { theme: "light", viewport: { value: "ipad", isRotated: false } },
};

export const Desktop: Story = {
  ...LongValues,
  play: ({ canvasElement }) => {
    flushSync(() => {
      canvasElement.querySelector<HTMLButtonElement>('[role="tab"][id$="-backText-tab"]')?.click();
    });
    flushSync(() => {
      Array.from((canvasElement.querySelector("dialog") ?? canvasElement).querySelectorAll<HTMLButtonElement>("button"))
        .find((button) => button.textContent === "Preview answer")
        ?.click();
    });
  },
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const MobileDark: Story = {
  args: { card: longCard, validationError: true },
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};

export const DarkSaving: Story = {
  args: { card: longCard, isSaving: true },
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};

export const JapaneseErrors: Story = {
  parameters: { locale: "ja" },
  args: { card: japaneseLongCard, validationError: true },
  globals: { viewport: { value: "iphone5", isRotated: false } },
};

export const JapaneseLargeText: Story = {
  ...JapaneseErrors,
  // The text size belongs to the whole document, so the Docs page shows this story in its own frame.
  parameters: { ...JapaneseErrors.parameters, docs: { story: { inline: false, height: "568px" } } },
  beforeEach: () => {
    document.documentElement.style.fontSize = "200%";
    return () => {
      document.documentElement.style.fontSize = "";
    };
  },
};
