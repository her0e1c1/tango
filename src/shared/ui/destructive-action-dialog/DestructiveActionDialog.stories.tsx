import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { DestructiveActionDialog } from "./DestructiveActionDialog";

// Given: Story args and parameters define the render scenarios below.
// When: Storybook renders each exported variant and runs its play when present.
// Then: Assertions are in the relevant plays; rendering alone adds no behavioral checks.
const meta = {
  title: "Shared/Feedback/DestructiveActionDialog",
  component: DestructiveActionDialog,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: { story: { inline: false, height: "400px" } },
  },
  args: {
    title: "Delete deck?",
    targetLabel: "Deck",
    targetName: "Japanese verbs",
    description: (
      <>
        <p>This permanently deletes 24 cards.</p>
        <p>Any in-progress study session for this deck will also end. This action cannot be undone.</p>
      </>
    ),
    confirmLabel: "Delete deck",
    onCancel: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof DestructiveActionDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Deck: Story = {};

export const Card: Story = {
  args: {
    title: "Delete card?",
    targetLabel: "Card front",
    targetName:
      "A long card front remains available to assistive technology and scrolls instead of overflowing the dialog on small screens.",
    description: <p>This permanently deletes this card. This action cannot be undone.</p>,
    confirmLabel: "Delete card",
  },
};

export const Pending: Story = { args: { pending: true } };

export const Mobile: Story = {
  ...Card,
  globals: { viewport: { value: "iphonex", isRotated: false } },
};

export const Dark: Story = { globals: { theme: "dark" } };

export const Tablet: Story = {
  ...Card,
  globals: { theme: "light", viewport: { value: "ipad", isRotated: false } },
};

export const Desktop: Story = {
  ...Deck,
  globals: { theme: "light", viewport: { value: "desktop1280", isRotated: false } },
};

export const MobileDark: Story = {
  ...Card,
  args: { ...Card.args, pending: false },
  argTypes: { pending: { control: "boolean" } },
  globals: { theme: "dark", viewport: { value: "iphone5", isRotated: false } },
};

export const Landscape: Story = {
  ...Card,
  args: { ...Card.args, targetName: String(Card.args?.targetName).repeat(5) },
  globals: { theme: "light", viewport: { value: "landscape812", isRotated: false } },
};

export const JapaneseLandscape: Story = {
  parameters: { locale: "ja" },
  args: {
    title: "デッキを削除しますか？",
    targetLabel: "デッキ",
    targetName:
      "日本語能力試験N3の語彙と文型をまとめて復習するためのデッキ（教科書の第1章から第12章までの動詞・形容詞・慣用表現を含む）",
    description: (
      <>
        <p>このデッキに含まれる24枚のカードを完全に削除します。</p>
        <p>このデッキの進行中の学習セッションも終了し、学習記録は学習履歴に表示も集計もされなくなります。</p>
        <p>この操作は取り消せません。</p>
      </>
    ),
    confirmLabel: "デッキとすべてのカードを削除",
  },
  globals: { viewport: { value: "iphone5", isRotated: true } },
};

export const JapaneseLandscapePending: Story = {
  ...JapaneseLandscape,
  args: { ...JapaneseLandscape.args, pending: true },
};
