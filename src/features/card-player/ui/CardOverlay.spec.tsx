import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { getI18n } from "react-i18next";
import { describe, expect, it } from "vitest";
import { CardOverlay } from "./CardOverlay";
describe("CardOverlay [PLAYWRIGHT-CARD-LIST-42]", () => {
  it("shows FSRS difficulty only after rating", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    const view = render(<CardOverlay fsrs={null} />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("Not studied yet")).toBeVisible();
    // When: Exercise `view.rerender` with the prepared inputs.
    view.rerender(<CardOverlay fsrs={{ difficulty: 8, lastReviewedAt: Date.UTC(2024, 0, 2) }} />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText(/FSRS D: 8/)).toBeVisible();
  });

  it.each([
    ["en", "FSRS D: 8 · Last review: Apr 3, 2026"],
    ["ja", "FSRS D: 8・最終評価：2026/04/03"],
  ])("writes the last review date so that its month is clear in %s", async (language, text) => {
    // Given: The app language and a day whose number could be read as a month.
    await getI18n().changeLanguage(language);
    // When: The details of a rated Card are shown.
    render(<CardOverlay fsrs={{ difficulty: 8, lastReviewedAt: new Date(2026, 3, 3, 12).getTime() }} />);
    // Then: The date uses the same medium format as other screens.
    expect(screen.getByText(text)).toBeVisible();
  });
});
