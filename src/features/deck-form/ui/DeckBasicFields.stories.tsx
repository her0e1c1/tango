import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { CATEGORY } from "@/entities/deck";

import { DeckBasicFields, type DeckFormFields } from "./DeckBasicFields";

interface DeckBasicFieldsStoryProps {
  values: DeckFormFields;
  validationError: boolean;
}

const DeckBasicFieldsStory = ({ values, validationError }: DeckBasicFieldsStoryProps) => {
  const form = useForm<DeckFormFields>({ defaultValues: values });
  useEffect(() => {
    if (validationError) form.setError("name", { type: "too_small", message: "Deck name is required." });
  }, [form, validationError]);
  return <DeckBasicFields categories={CATEGORY} form={form} />;
};

const meta = {
  title: "Features/Deck Form/DeckBasicFields",
  component: DeckBasicFieldsStory,
  tags: ["autodocs"],
  args: { values: { name: "order", category: "" }, validationError: false },
} satisfies Meta<typeof DeckBasicFieldsStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const CodeFormat: Story = { args: { values: { name: "Python basics", category: "python" } } };
export const ValidationError: Story = { args: { values: { name: "", category: "" }, validationError: true } };
export const JapaneseValidationError: Story = { ...ValidationError, parameters: { locale: "ja" } };
