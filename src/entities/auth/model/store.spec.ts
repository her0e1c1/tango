import { beforeEach, describe, expect, it, vi } from "vitest";

import { getAuthSession, getAuthUid, replaceAuthSession } from "./store";

describe("authSessionStore [ACCOUNT-03] [ACCOUNT-04]", () => {
  beforeEach(() => replaceAuthSession({ status: "initializing" }));

  it("starts without an identity", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `getAuthSession` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getAuthSession()).toEqual({ status: "initializing" });
    expect("uid" in getAuthSession()).toBe(false);
  });

  it("replaces the current session", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession({
      status: "authenticated",
      uid: "uid-a",
      isAnonymous: true,
      displayName: null,
    });

    // Then: Verify the expected result in the assertions below.
    expect(getAuthSession()).toEqual({
      status: "authenticated",
      uid: "uid-a",
      isAnonymous: true,
      displayName: null,
    });
  });

  it("represents anonymous authentication without an SDK credential", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession({ status: "authenticating" });

    // Then: Verify the expected result in the assertions below.
    expect(getAuthSession()).toEqual({ status: "authenticating" });
  });
});

describe("getAuthUid [ACCOUNT-01] [ACCOUNT-03] [ACCOUNT-04] [DECK-MANAGEMENT-07]", () => {
  beforeEach(() => replaceAuthSession({ status: "initializing" }));

  it("returns the linked account UID", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession({
      status: "authenticated",
      uid: "uid-a",
      isAnonymous: false,
      displayName: null,
    });

    // Then: Verify the expected result in the assertions below.
    expect(getAuthUid()).toBe("uid-a");
  });

  it("preserves the same persistence identity when an anonymous account is linked", () => {
    // Given: Prepare `session` and any shared test state below.
    const session = { status: "authenticated" as const, uid: "uid-a", isAnonymous: true, displayName: null };
    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession(session);

    // Then: Verify the expected result in the assertions below.
    expect(getAuthUid()).toBe("uid-a");

    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession({ ...session, isAnonymous: false });

    // Then: Verify the expected result in the assertions below.
    expect(getAuthUid()).toBe("uid-a");
  });

  it.each([
    { status: "initializing" as const },
    { status: "authenticating" as const },
    { status: "error" as const, source: "auth" as const, error: new Error("authentication failed") },
  ])("returns an empty string when the session is $status", (session) => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession(session);

    // Then: Verify the expected result in the assertions below.
    expect(getAuthUid()).toBe("");
  });
});

describe("Auth Store contracts", () => {
  // @document unit/store/auth Auth Store Unit | Check which identity and authentication state are available before and after a change. [ACCOUNT-03](../../e2e/account.md#account-03) [ACCOUNT-04](../../e2e/account.md#account-04) [AGENTS](./AGENTS.md)
  // @case UNIT-STORE-AUTH-01 auth 1 initial normal
  it("UNIT-STORE-AUTH-01 starts a fresh runtime without an identity", async () => {
    // Given: A newly loaded authentication model has received no authentication result.
    vi.resetModules();
    const model = await import("./store");

    // When: Read the initial session and persistence identity.
    const session = model.getAuthSession();
    const uid = model.getAuthUid();

    // Then: Initialization exposes no identity or authenticated-user metadata.
    expect(session).toEqual({ status: "initializing" });
    expect(uid).toBe("");
    expect(session).not.toHaveProperty("uid");
    expect(session).not.toHaveProperty("displayName");
    expect(session).not.toHaveProperty("isAnonymous");
  });

  // @case UNIT-STORE-AUTH-02 auth 2 state-change both
  // @title replaces a previous session with the current identity
  // | Before | Identity received |
  // | --- | --- |
  // | Signed-in user A with a name | Anonymous B without a name |
  // | Anonymous sign-in pending | Linked user A, Alice |
  // | Sign-in failed | Linked user A, Alice |
  it.each([
    {
      previous: { status: "authenticated", uid: "old", displayName: "Old", isAnonymous: false },
      next: { status: "authenticated", uid: "new", displayName: null, isAnonymous: true },
    },
    {
      previous: { status: "authenticating" },
      next: { status: "authenticated", uid: "alice", displayName: "Alice", isAnonymous: false },
    },
    {
      previous: { status: "error", source: "auth", error: new Error("Old failure") },
      next: { status: "authenticated", uid: "alice", displayName: "Alice", isAnonymous: false },
    },
  ] as const)("UNIT-STORE-AUTH-02 replaces $previous.status with the current identity", ({ previous, next }) => {
    // Given: The previous session contains another identity, a pending attempt, or an authentication failure.
    replaceAuthSession(previous);

    // When: Publish the newly authenticated user's identity.
    replaceAuthSession(next);

    // Then: Only the current identity remains, with no previous failure details.
    expect(getAuthSession()).toEqual(next);
    expect(getAuthUid()).toBe(next.uid);
    expect(getAuthSession()).not.toHaveProperty("error");
  });

  // @case UNIT-STORE-AUTH-03 auth 3 state-change both
  // @title clears identity when authentication becomes unavailable
  // | Before | New state | Allowed details |
  // | --- | --- | --- |
  // | Authenticated A | Initializing | None |
  // | Authenticated A | Authenticating | None |
  // | Authenticating | Failure | Current failure only |
  it.each([
    {
      previous: { status: "authenticated", uid: "old", displayName: "Old", isAnonymous: true },
      next: { status: "initializing" },
    },
    {
      previous: { status: "authenticated", uid: "old", displayName: "Old", isAnonymous: false },
      next: { status: "authenticating" },
    },
    {
      previous: { status: "authenticating" },
      next: { status: "error", source: "auth", error: new Error("Current failure") },
    },
  ] as const)("UNIT-STORE-AUTH-03 clears identity when changing to $next.status", ({ previous, next }) => {
    // Given: Authentication has the previous identity or an unfinished attempt.
    replaceAuthSession(previous);

    // When: Publish the current unfinished or failed authentication state.
    replaceAuthSession(next);

    // Then: Only that state and its own failure information remain available.
    expect(getAuthSession()).toEqual(next);
    expect(getAuthUid()).toBe("");
    expect(getAuthSession()).not.toHaveProperty("uid");
    expect(getAuthSession()).not.toHaveProperty("displayName");
    expect(getAuthSession()).not.toHaveProperty("isAnonymous");
  });
});
