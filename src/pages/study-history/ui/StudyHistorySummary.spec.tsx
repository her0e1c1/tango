import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { getI18n } from "react-i18next";
import { describe, expect, it } from "vitest";
import { getStudyHistoryChart } from "../model/queries/getStudyHistoryChart";
import { StudyHistorySummary } from "./StudyHistorySummary";

const chartOf = (start: Date, length: number) =>
  getStudyHistoryChart(
    Array.from({ length }, (_, index) => ({
      date: new Date(start.getFullYear(), start.getMonth(), start.getDate() + index).getTime(),
      started: 0,
      completed: 0,
    }))
  );
const expectAxisDates = (dates: string[]) =>
  expect(screen.getByRole("img")).toHaveTextContent(new RegExp(`${dates.join("")}$`, "u"));

describe("StudyHistorySummary [PLAYWRIGHT-STUDY-HISTORY-28]", () => {
  it.each([
    ["en", ["Jul 12024", "Mar 12025", "Oct 312025", "Jul 12026"], "Dec 3, 2024 – Jan 2, 2025: Started 0 / Completed 0"],
    [
      "ja",
      ["7月1日2024年", "3月1日2025年", "10月31日2025年", "7月1日2026年"],
      "2024年12月3日 – 2025年1月2日: 開始 0 / 完了 0",
    ],
  ])("adds the year to %s dates of a period that crosses New Year", async (language, dates, bar) => {
    // Given: A period of exactly two years in the selected language.
    await getI18n().changeLanguage(language);
    // When: Display its chart.
    render(<StudyHistorySummary started={0} completed={0} chart={chartOf(new Date(2024, 6, 1), 731)} />);
    // Then: Each axis date has its year and a bar that crosses New Year names both years.
    expectAxisDates(dates);
    expect(screen.getByTitle(bar)).toBeInTheDocument();
  });

  it("keeps compact dates for a whole calendar year", () => {
    // Given: A period from January 1 to December 31 of one year.
    const chart = chartOf(new Date(2025, 0, 1), 365);
    // When: Display its chart.
    render(<StudyHistorySummary started={0} completed={0} chart={chart} />);
    // Then: Neither the axis nor the bars repeat the year.
    expectAxisDates(["Jan 1", "May 2", "Sep 1", "Dec 31"]);
    expect(screen.getByTitle("Jan 1 – Jan 30: Started 0 / Completed 0")).toBeInTheDocument();
  });
});
