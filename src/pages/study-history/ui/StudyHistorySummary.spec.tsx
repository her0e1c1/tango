import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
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
  expect(screen.getByRole("radiogroup")).toHaveTextContent(new RegExp(`${dates.join("")}$`, "u"));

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

describe("StudyHistorySummary [PLAYWRIGHT-STUDY-HISTORY-32]", () => {
  const bar = (name: string) => screen.getByRole("radio", { name });
  const readout = (text: string) => screen.getByText(text, { selector: "p" });

  it("shows the newest bar first and then the chosen one", async () => {
    // Given: Ninety days grouped by week, ending on a shorter group.
    render(<StudyHistorySummary started={0} completed={0} chart={chartOf(new Date(2026, 3, 3), 90)} />);
    expect(bar("Jun 26 – Jul 1: Started 0 / Completed 0")).toBeChecked();
    expect(readout("Jun 26 – Jul 1: Started 0 / Completed 0")).toBeVisible();
    // When: Choose the first bar.
    await userEvent.click(bar("Apr 3 – Apr 9: Started 0 / Completed 0"));
    // Then: Its date range and counts replace the newest ones.
    expect(readout("Apr 3 – Apr 9: Started 0 / Completed 0")).toBeVisible();
    expect(screen.queryByText("Jun 26 – Jul 1: Started 0 / Completed 0")).not.toBeInTheDocument();
  });

  it("returns to the newest bar when a new period lacks the chosen one", async () => {
    // Given: The first of thirty days is chosen.
    const { rerender } = render(
      <StudyHistorySummary started={0} completed={0} chart={chartOf(new Date(2026, 5, 2), 30)} />
    );
    await userEvent.click(bar("Jun 2: Started 0 / Completed 0"));
    // When: The period becomes the last seven days.
    rerender(<StudyHistorySummary started={0} completed={0} chart={chartOf(new Date(2026, 5, 25), 7)} />);
    // Then: The newest day is shown.
    expect(bar("Jul 1: Started 0 / Completed 0")).toBeChecked();
    expect(readout("Jul 1: Started 0 / Completed 0")).toBeVisible();
  });
});
