import { describe, expect, it } from "vitest";
import { formatReviewInterval } from "./formatReviewInterval";

const minute = 60_000;
const day = 86_400_000;

describe("PLAYWRIGHT-STUDY-SESSION-48 review interval formatting", () => {
  it.each([
    { interval: 0, en: "1 min", ja: "1 分" },
    { interval: minute, en: "1 min", ja: "1 分" },
    { interval: 59.4 * minute, en: "59 min", ja: "59 分" },
    { interval: 59.5 * minute, en: "1 hr", ja: "1 時間" },
    { interval: 3 * 60 * minute, en: "3 hr", ja: "3 時間" },
    { interval: 23.5 * 60 * minute, en: "1 day", ja: "1 日" },
    { interval: 8 * day, en: "8 days", ja: "8 日" },
    { interval: 29.5 * day, en: "1 mth", ja: "1 か月" },
    { interval: 1.5 * 30.4375 * day, en: "1.5 mths", ja: "1.5 か月" },
    { interval: 11.95 * 30.4375 * day, en: "1 yr", ja: "1 年" },
    { interval: 2 * 365.25 * day, en: "2 yrs", ja: "2 年" },
  ])("formats $interval milliseconds in both supported display languages", ({ interval, en, ja }) => {
    // Given: An interval at a documented unit boundary or representative value.
    const languages = ["en", "ja"];
    // When: Format the same interval using the user's display language.
    const labels = languages.map((language) => formatReviewInterval(interval, language));
    // Then: The first unit below its rounded upper limit uses the documented precision and localized short label.
    expect(labels).toEqual([en, ja]);
  });
});
