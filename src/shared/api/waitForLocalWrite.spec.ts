import type { DocumentReference } from "firebase/firestore";
import { afterEach, describe, expect, it, vi } from "vitest";
import { waitForLocalWrite } from "./waitForLocalWrite";

vi.mock("firebase/firestore", () => ({ getDocFromCache: () => Promise.resolve() }));

const reference = {} as DocumentReference;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("anonymous write completion [DECK-MANAGEMENT-08]", () => {
  it("rejects a local storage failure to the caller without reporting it globally", async () => {
    // Given: A write that the local cache cannot store.
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    const failure = new Error("storage failed");
    // When: Wait for the write.
    const result = waitForLocalWrite(Promise.reject(failure), reference);
    // Then: Only the caller receives the failure.
    await expect(result).rejects.toBe(failure);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("reports a failure that arrives after the write is stored", async () => {
    // Given: A stored write that is still waiting for the server.
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    const write = Promise.withResolvers<void>();
    await waitForLocalWrite(write.promise, reference);
    const failure = new Error("rejected later");
    // When: The write fails afterwards.
    write.reject(failure);
    // Then: The failure is reported globally.
    await vi.waitFor(() => expect(reportError).toHaveBeenCalledWith(failure));
  });
});
