import { describe, expect, it } from "vitest";

import { getCardTagOptions } from "./getCardTagOptions";

describe("PLAYWRIGHT-CARD-FORM-06 tag candidates", () => {
  it("merges Deck and draft tags into one order that ignores letter case", () => {
    // Given: Tags from the Deck and the draft, with a shared tag and a blank draft row.
    const availableTags = ["Zoo", "math", "css"];
    const draftTags = ["Python", "math", " "];

    // When: The candidates are listed for an English user.
    const options = getCardTagOptions(availableTags, draftTags, "en");

    // Then: Each named tag appears once, and capital letters do not come first.
    expect(options).toEqual(["css", "math", "Python", "Zoo"]);
  });

  it.each([
    ["English lessons", "en", ["Lesson 10", "Lesson 2", "Lesson 1"], ["Lesson 1", "Lesson 2", "Lesson 10"]],
    ["Japanese lessons", "ja", ["第10課", "第2課", "第1課"], ["第1課", "第2課", "第10課"]],
    ["Japanese words in English", "en", ["亜熱帯", "一般"], ["一般", "亜熱帯"]],
    ["Japanese words in Japanese", "ja", ["一般", "亜熱帯"], ["亜熱帯", "一般"]],
  ])("orders %s by number and app language", (_name, language, tags, expected) => {
    // Given: Tags in an order that differs from the expected one.
    // When: The candidates are listed for the language.
    const options = getCardTagOptions(tags, [], language);

    // Then: Numbers follow their size, and the language sets the rest.
    expect(options).toEqual(expected);
  });
});
