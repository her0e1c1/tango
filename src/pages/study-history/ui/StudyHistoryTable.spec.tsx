import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { getI18n } from "react-i18next";
import { describe, expect, it } from "vitest";
import { StudyHistoryTable } from "./StudyHistoryTable";

const daysOf = (length: number) =>
  Array.from({ length }, (_, index) => ({ date: new Date(2023, 0, index + 1).getTime(), started: 0, completed: 0 }));

describe("StudyHistoryTable [PLAYWRIGHT-STUDY-HISTORY-11 PLAYWRIGHT-STUDY-HISTORY-13]", () => {
  it.each([
    ["en", 1, "Show daily counts · 1 day"],
    ["en", 2, "Show daily counts · 2 days"],
    ["en", 1455, "Show daily counts · 1,455 days"],
    ["ja", 1, "日別の数値を表示 · 1日分"],
    ["ja", 1455, "日別の数値を表示 · 1,455日分"],
  ])("labels a %s range of %i days", async (language, length, label) => {
    // Given: Study history covers the given number of days in the selected language.
    await getI18n().changeLanguage(language);
    // When: Display the daily counts.
    render(<StudyHistoryTable days={daysOf(length)} />);
    // Then: The heading uses the matching plural form and groups thousands.
    expect(screen.getByText(label)).toBeVisible();
  });

  it.each([
    ["en", "1–30 of 1,455 days"],
    ["ja", "1–30 / 1,455日"],
  ])("groups thousands in the %s page position", async (language, position) => {
    // Given: Study history covers more than one thousand days in the selected language.
    await getI18n().changeLanguage(language);
    // When: Display the daily counts.
    render(<StudyHistoryTable days={daysOf(1455)} />);
    // Then: The total uses the same number format as the visible range.
    expect(screen.getByText(position)).toBeInTheDocument();
  });
});
