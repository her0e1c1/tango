import { describe, expect, it } from "vitest";

import { createCard as createCardFixture } from "@/test/factories";

import { cardContentInputSchema, cardContentSchema, createCardSchema, editCardSchema } from "./schema";

describe("Card content input schema [CARD-MANAGEMENT-05 PLAYWRIGHT-CARD-EDIT-16]", () => {
  it("accepts content without asking for an identity", () => {
    // Given: Prepare `content` and any shared test state below.
    const content = { frontText: "Front", backText: "Back", tags: ["custom"] };

    // When: Evaluate `cardContentInputSchema.parse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(cardContentInputSchema.parse(content)).toEqual(content);
  });

  it("reports the required fields when both sides are empty", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `cardContentInputSchema.safeParse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(cardContentInputSchema.safeParse({ frontText: "", backText: "", tags: [] })).toMatchObject({
      success: false,
      error: {
        issues: [
          { path: ["frontText"], message: "Front text is required." },
          { path: ["backText"], message: "Back text is required." },
        ],
      },
    });
  });
});

describe("Card content schema [PLAYWRIGHT-CARD-LIST-42]", () => {
  it.each(["", "   ", "\n\t"])("rejects blank front text: %j", (frontText) => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `cardContentSchema.parse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() => cardContentSchema.parse({ frontText, backText: "back", tags: [], uniqueKey: "key" })).toThrow(
      "Front text is required."
    );
  });

  it.each(["", "   ", "\n\t"])("rejects blank back text: %j", (backText) => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `cardContentSchema.parse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() => cardContentSchema.parse({ frontText: "front", backText, tags: [], uniqueKey: "key" })).toThrow(
      "Back text is required."
    );
  });

  it.each(["", "   ", "\n\t"])("rejects blank unique keys: %j", (uniqueKey) => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `cardContentSchema.parse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() => cardContentSchema.parse({ frontText: "front", backText: "back", tags: [], uniqueKey })).toThrow(
      "Unique key is required."
    );
  });
});

describe("Card operation schemas [PLAYWRIGHT-CARD-LIST-42]", () => {
  const card = createCardFixture({ id: "card", deckId: "deck", uid: "uid-a" });

  it("applies entity defaults without adding persistence timestamps", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `createCardSchema.parse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(
      createCardSchema.parse({
        uid: "uid-a",
        card: {
          id: "card",
          deckId: "deck",
          frontText: "front",
          backText: "back",
          tags: ["tag"],
          uniqueKey: "key",
        },
      })
    ).toEqual({
      uid: "uid-a",
      card: {
        id: "card",
        deckId: "deck",
        frontText: "front",
        backText: "back",
        tags: ["tag"],
        uniqueKey: "key",
        deletedAt: null,
      },
    });
  });

  it("takes the Card owner only from the authenticated user", () => {
    // Given: A create payload that names another owner.
    const payload = { ...card, uid: "uid-b" };
    // When: Parse the create operation for the authenticated user.
    const input = createCardSchema.parse({ uid: "uid-a", card: payload });
    // Then: The payload owner is dropped and only the authenticated user remains.
    expect(input.uid).toBe("uid-a");
    expect(input.card).not.toHaveProperty("uid");
  });

  it("applies Card content validation to creates and edits", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `createCardSchema.parse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() => createCardSchema.parse({ uid: "uid-a", card: { ...card, uniqueKey: " " } })).toThrow(
      "Unique key is required."
    );
    expect(() => editCardSchema.parse({ id: card.id, frontText: " " })).toThrow("Front text is required.");
  });

  it("keeps ordinary edits within Card-owned editable fields", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `editCardSchema.parse` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(
      editCardSchema.parse({ ...card, frontText: "Updated", deckId: "other", difficulty: 99, numberOfSeen: 99 })
    ).toEqual({
      id: card.id,
      frontText: "Updated",
      backText: card.backText,
      tags: card.tags,
      uniqueKey: card.uniqueKey,
      fsrs: null,
    });
  });
});
