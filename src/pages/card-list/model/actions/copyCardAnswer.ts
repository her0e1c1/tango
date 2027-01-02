import { type CardId, findCardById } from "@/entities/card";
import { showToast } from "@/shared/ui/toast";

/** Copies the back as it was typed, including its Markdown, formulas and spaces. */
export async function copyCardAnswer(cardId: CardId): Promise<void> {
  try {
    const card = findCardById(cardId);
    if (card === undefined) throw new Error(`Card not found: ${cardId}`);
    await navigator.clipboard.writeText(card.backText);
  } catch {
    showToast({ messageKey: "cardList.toast.copyFailure", tone: "error" });
    return;
  }
  showToast({ messageKey: "cardList.toast.copied", tone: "success" });
}
