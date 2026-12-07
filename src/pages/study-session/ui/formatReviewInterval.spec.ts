import { describe, expect, it } from "vitest";
import { formatReviewInterval } from "./formatReviewInterval";

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

describe("formatReviewInterval [PLAYWRIGHT-STUDY-SESSION-48]", () => {
  it.each([
    { interval: 10_000, en: "1 min", ja: "1 分" },
    { interval: 6 * minute, en: "6 min", ja: "6 分" },
    { interval: 59 * minute, en: "59 min", ja: "59 分" },
    { interval: 59.6 * minute, en: "1 hr", ja: "1 時間" },
    { interval: 3 * hour, en: "3 hr", ja: "3 時間" },
    { interval: 23.6 * hour, en: "1 day", ja: "1 日" },
    { interval: 8 * day, en: "8 days", ja: "8 日" },
    { interval: 29.6 * day, en: "1 mth", ja: "1 か月" },
    { interval: 45.65625 * day, en: "1.5 mths", ja: "1.5 か月" },
    { interval: 11.96 * 30.4375 * day, en: "1 yr", ja: "1 年" },
    { interval: 1.5 * 365.25 * day, en: "1.5 yrs", ja: "1.5 年" },
    { interval: 100 * 365.25 * day, en: "100 yrs", ja: "100 年" },
  ])("shows $interval ms as $en in English and $ja in Japanese", ({ interval, en, ja }) => {
    // Given: An interval from the unit table and the English and Japanese display languages.
    // When: Format the interval for each language.
    const english = formatReviewInterval(interval, "en");
    const japanese = formatReviewInterval(interval, "ja");
    // Then: The first unit whose rounded value stays below its limit is used with the language's short unit name.
    expect(english).toBe(en);
    expect(japanese).toBe(ja);
  });
});
