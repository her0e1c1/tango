import { type CardId, getCards, mustFindCardById } from "@/entities/card";
import { showToast } from "@/shared/ui/toast";

/** Copies the back as it was typed, including its Markdown, formulas and spaces. */
export async function copyCardAnswer(cardId: CardId): Promise<void> {
  try {
    await navigator.clipboard.writeText(mustFindCardById(getCards(), cardId).backText);
  } catch {
    showToast({ messageKey: "cardList.toast.copyFailure", tone: "error" });
    return;
  }
  showToast({ messageKey: "cardList.toast.copied", tone: "success" });
}
