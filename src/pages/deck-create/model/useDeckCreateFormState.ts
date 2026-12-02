import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { deckFormSchema } from "@/entities/deck";
import type { DeckFormFields } from "@/features/deck-form";

export const useDeckCreateFormState = () =>
  useForm<DeckFormFields>({
    defaultValues: { name: "", category: "" },
    resolver: zodResolver(deckFormSchema),
  });
