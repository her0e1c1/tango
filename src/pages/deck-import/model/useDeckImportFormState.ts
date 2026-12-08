import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";

import { deckFormSchema } from "@/entities/deck";
import type { DeckFormFields } from "@/features/deck-form";

import { getDeckImportFormValues } from "./queries/getDeckImportFormValues";
import { deckImportStore } from "./store";

export function useDeckImportFormState() {
  const values = useStore(deckImportStore, useShallow(getDeckImportFormValues));
  // Every selection passes through an empty source, so each one starts from its own suggested settings.
  return useForm<DeckFormFields>({ values, resolver: zodResolver(deckFormSchema) });
}
