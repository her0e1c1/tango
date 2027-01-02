import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { showToast } from "@/shared/ui/toast";
import { createCard, createDeck } from "@/test/factories";
import { replaceRemoteCards, replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { copyCardAnswer } from "./copyCardAnswer";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/shared/ui/toast", () => ({ showToast: vi.fn() }));

const backText = "  答え\n\n```py\n    print(1)\n```\n$\\frac{1}{2}$ \n";

describe("Copying an answer [PLAYWRIGHT-CARD-LIST-117 PLAYWRIGHT-CARD-LIST-118]", () => {
  beforeEach(() => {
    // Given: Two Cards with the same front are stored.
    vi.resetAllMocks();
    replaceRemoteDecks([createDeck({ id: "deck", uid: "owner" })]);
    replaceRemoteCards([
      createCard({ id: "other", deckId: "deck", uid: "owner", frontText: "Front", backText: "Other" }),
      createCard({ id: "chosen", deckId: "deck", uid: "owner", frontText: "Front", backText }),
    ]);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("writes the unchanged back of the chosen Card and reports success only afterwards", async () => {
    // Given: The clipboard has not answered yet.
    const pending = Promise.withResolvers<void>();
    const writeText = vi.fn(() => pending.promise);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    // When: The answer is copied.
    const copied = copyCardAnswer("chosen");
    // Then: Its exact text is written without a notification.
    expect(writeText).toHaveBeenCalledExactlyOnceWith(backText);
    expect(showToast).not.toHaveBeenCalled();
    // When: The clipboard accepts the text.
    pending.resolve();
    await copied;
    // Then: Success is reported.
    expect(showToast).toHaveBeenCalledExactlyOnceWith({ messageKey: "cardList.toast.copied", tone: "success" });
  });

  it.each([
    ["the browser refuses the clipboard", "chosen", { writeText: () => Promise.reject(new Error("denied")) }],
    ["the browser has no clipboard", "chosen", undefined],
    ["the Card is gone", "removed", { writeText: () => Promise.resolve() }],
  ])("reports only a failure when %s", async (_, id, clipboard) => {
    // Given: The state of the clipboard in this row.
    vi.stubGlobal("navigator", { clipboard });
    // When: The answer is copied.
    await copyCardAnswer(id);
    // Then: Only the failure is reported.
    expect(showToast).toHaveBeenCalledExactlyOnceWith({ messageKey: "cardList.toast.copyFailure", tone: "error" });
  });
});
