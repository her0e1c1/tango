import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { replaceAuthSession } from "@/entities/auth";
import { ToastViewport } from "@/shared/ui/toast";
import { dismissToast } from "@/test/utils/toast";
import { actAsync } from "@/test/act";

import { accountPageStore } from "../store";
import { signIn } from "./signIn";

const mocks = vi.hoisted(() => ({
  signInWithGoogle: vi.fn<() => Promise<unknown>>(),
}));

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

vi.mock("@/entities/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/auth")>()),
  signInWithGoogle: mocks.signInWithGoogle,
}));

describe("ACCOUNT-01 ACCOUNT-02 signIn", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    dismissToast();
    accountPageStore.setState(accountPageStore.getInitialState(), true);
    mocks.signInWithGoogle.mockReset();
    mocks.signInWithGoogle.mockResolvedValue(undefined);
  });

  it("announces a successful sign-in", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(<ToastViewport />);

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await signIn();
    });

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("status", { name: "Toast notifications" })).toHaveTextContent("Signed in.");
  });

  it("stays pending after success until the Google account is shown [PLAYWRIGHT-ACCOUNT-29]", async () => {
    // Given: An anonymous account is shown.
    const session = { status: "authenticated", uid: "user", displayName: null } as const;
    replaceAuthSession({ ...session, isAnonymous: true });

    // When: Google sign-in succeeds, and the user selects it again before the account changes.
    await signIn();
    await signIn();

    // Then: The second request is ignored.
    expect(accountPageStore.getState().signIn.pending).toBe(true);
    expect(mocks.signInWithGoogle).toHaveBeenCalledOnce();

    // When: The Google account arrives.
    replaceAuthSession({ ...session, isAnonymous: false });

    // Then: Sign-in is available for a later anonymous account.
    expect(accountPageStore.getState().signIn.pending).toBe(false);
  });

  it("replaces a handled failure with success when retried", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.signInWithGoogle.mockRejectedValueOnce(new Error("Action failed"));
    render(<ToastViewport />);

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await signIn();
    });

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to sign in.");

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await signIn();
    });

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Toast notifications" })).toHaveTextContent("Signed in.");
  });
});
