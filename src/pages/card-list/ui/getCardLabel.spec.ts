import { describe, expect, it } from "vitest";

import { getCardLabel } from "./getCardLabel";

describe("PLAYWRIGHT-CARD-LIST-115 getCardLabel", () => {
  it.each([
    ["keeps a front of 60 characters", "a".repeat(60), "a".repeat(60)],
    ["cuts a longer front", "a".repeat(61), `${"a".repeat(60)}…`],
    ["does not split an emoji", `${"a".repeat(59)}😀b`, `${"a".repeat(59)}😀…`],
    ["joins spaces and line breaks before counting", ` a${" \n\t".repeat(30)}b `, "a b"],
  ])("%s", (_, frontText, expected) => {
    // Given: The front text of this row.
    // When: The name for its controls is made.
    const label = getCardLabel(frontText);
    // Then: It is on one line and no longer than the limit.
    expect(label).toBe(expected);
  });
});
