import { fireEvent, render, screen } from "@testing-library/react";
import { getI18n } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { StudyCompletion, type StudyCompletionProps } from "./StudyCompletion";

describe("STUDY-SESSION-05 StudyCompletion", () => {
  it.each([
    { language: "en", cardCount: 1, summary: "Session: 1 card", title: "Study complete", back: "Back to deck list" },
    { language: "en", cardCount: 2, summary: "Session: 2 cards", title: "Study complete", back: "Back to deck list" },
    { language: "ja", cardCount: 1, summary: "対象カード: 1枚", title: "学習完了", back: "デッキ一覧へ戻る" },
    { language: "ja", cardCount: 2, summary: "対象カード: 2枚", title: "学習完了", back: "デッキ一覧へ戻る" },
  ])(
    "shows the session Card count in $language for $cardCount cards and reports the return action",
    async ({ language, cardCount, summary, title, back }) => {
      // Given: Prepare `onClickBack` and any shared test state below.
      await getI18n().changeLanguage(language);
      const onClickBack = vi.fn();
      render(
        <StudyCompletion
          cardCount={cardCount}
          next={{ status: "done" }}
          onClickBack={onClickBack}
          onClickStudyNext={vi.fn()}
        />
      );

      expect(screen.getByRole("heading", { name: title })).toHaveFocus();
      expect(screen.getByText(summary)).toBeVisible();

      // When: Exercise `fireEvent.click` with the prepared inputs.
      fireEvent.click(screen.getByRole("button", { name: back }));
      // Then: Verify the expected result in the assertions below.
      expect(onClickBack).toHaveBeenCalledOnce();
    }
  );
});

const nextStudyCases: {
  id: string;
  language: string;
  next: StudyCompletionProps["next"];
  note?: string;
  buttons: string[];
}[] = [
  {
    id: "PLAYWRIGHT-STUDY-SESSION-52",
    language: "en",
    next: { status: "review", due: 1, new: 1 },
    note: "Still to study: 1 due · 1 new",
    buttons: ["Back to deck list", "Keep studying"],
  },
  {
    id: "PLAYWRIGHT-STUDY-SESSION-52",
    language: "en",
    next: { status: "review", due: 3, new: 16 },
    note: "Still to study: 3 due · 16 new",
    buttons: ["Back to deck list", "Keep studying"],
  },
  {
    id: "PLAYWRIGHT-STUDY-SESSION-52",
    language: "ja",
    next: { status: "review", due: 3, new: 16 },
    note: "残り: 復習 3 件 · 新規 16 件",
    buttons: ["デッキ一覧へ戻る", "続けて学習する"],
  },
  {
    id: "PLAYWRIGHT-STUDY-SESSION-55",
    language: "en",
    next: { status: "study" },
    buttons: ["Back to deck list", "Keep studying"],
  },
  {
    id: "PLAYWRIGHT-STUDY-SESSION-55",
    language: "ja",
    next: { status: "study" },
    buttons: ["デッキ一覧へ戻る", "続けて学習する"],
  },
  {
    id: "PLAYWRIGHT-STUDY-SESSION-54",
    language: "en",
    next: { status: "done" },
    note: "No cards left to study right now.",
    buttons: ["Back to deck list"],
  },
  {
    id: "PLAYWRIGHT-STUDY-SESSION-54",
    language: "ja",
    next: { status: "done" },
    note: "今学習できるカードはありません。",
    buttons: ["デッキ一覧へ戻る"],
  },
];

describe("PLAYWRIGHT-STUDY-SESSION-52 StudyCompletion next study", () => {
  it.each(nextStudyCases)(
    "$id shows the $next.status next step in $language",
    async ({ language, next, note, buttons }) => {
      // Given: The interface language for this row.
      await getI18n().changeLanguage(language);

      // When: The completion screen renders what the Deck offers next.
      render(<StudyCompletion cardCount={2} next={next} onClickBack={vi.fn()} onClickStudyNext={vi.fn()} />);

      // Then: The status line shows only the row's note, or neither note when the row has none,
      // and the next-study action appears only when Cards remain.
      expect(screen.getByRole("status").textContent).toBe(note ?? "");
      expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(buttons);
    }
  );
});
