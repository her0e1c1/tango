import type { DocumentReference } from "firebase/firestore";
import { afterEach, describe, expect, it, vi } from "vitest";
import { waitForWrite } from "./waitForWrite";

const mocks = vi.hoisted(() => ({ auth: { currentUser: { isAnonymous: true } } }));

vi.mock("firebase/firestore", () => ({ getDocFromCache: () => Promise.resolve() }));
vi.mock("@/shared/firebase", () => ({ auth: mocks.auth }));

const reference = {} as DocumentReference;

afterEach(() => {
  vi.unstubAllGlobals();
  mocks.auth.currentUser = { isAnonymous: true };
});

describe("anonymous write completion [DECK-MANAGEMENT-08]", () => {
  it("rejects a local storage failure to the caller without reporting it globally", async () => {
    // Given: An anonymous user and a write that the local cache cannot store.
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    const failure = new Error("storage failed");
    // When: Wait for the write.
    const result = waitForWrite(Promise.reject(failure), reference);
    // Then: Only the caller receives the failure.
    await expect(result).rejects.toBe(failure);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("reports a failure that arrives after the write is stored", async () => {
    // Given: An anonymous user's stored write that is still waiting for the server.
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    const write = Promise.withResolvers<void>();
    await waitForWrite(write.promise, reference);
    const failure = new Error("rejected later");
    // When: The write fails afterwards.
    write.reject(failure);
    // Then: The failure is reported globally.
    await vi.waitFor(() => expect(reportError).toHaveBeenCalledWith(failure));
  });
});

describe("signed-in write completion [DECK-MANAGEMENT-06]", () => {
  it("waits for the server and rejects its failure to the caller", async () => {
    // Given: A signed-in user's write that the server has not answered, while its cache read has finished.
    mocks.auth.currentUser = { isAnonymous: false };
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    const write = Promise.withResolvers<void>();
    const settled = vi.fn();
    const result = waitForWrite(write.promise, reference);
    void result.then(settled, settled);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(settled).not.toHaveBeenCalled();
    const failure = new Error("rejected by server");
    // When: The server rejects the write.
    write.reject(failure);
    // Then: Only the caller receives the failure.
    await expect(result).rejects.toBe(failure);
    expect(reportError).not.toHaveBeenCalled();
  });
});
