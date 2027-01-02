import { FirebaseError } from "firebase/app";
import { describe, expect, it } from "vitest";
import { getSaveFailureKey } from "./storageFailure";

describe("PLAYWRIGHT-DECK-LIST-97 message of a failed save", () => {
  it.each([
    ["a full storage reported by the browser", new DOMException("No space", "QuotaExceededError")],
    [
      "a full storage reported by Firestore as a lost connection",
      new FirebaseError("unavailable", "IndexedDB transaction 'Locally write mutations' failed: QuotaExceededError"),
    ],
  ])("names %s", (_cause, error) => {
    // Given: The save failed because the browser storage is full.
    // When: Choose its message.
    const key = getSaveFailureKey(error, "toast.saveFailure");
    // Then: It asks for free storage space.
    expect(key).toBe("toast.storageFull");
  });

  it.each([
    ["a lost connection", new FirebaseError("unavailable", "The client is offline")],
    ["an unknown cause", undefined],
  ])("keeps the message of the operation for %s", (_cause, error) => {
    // Given: The save failed for another reason.
    // When: Choose its message.
    const key = getSaveFailureKey(error, "toast.saveFailure");
    // Then: The operation's own message is kept.
    expect(key).toBe("toast.saveFailure");
  });
});
