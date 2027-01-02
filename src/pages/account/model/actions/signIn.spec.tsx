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

const session = { status: "authenticated", uid: "user", displayName: null } as const;
const showGoogleAccount = () => replaceAuthSession({ ...session, isAnonymous: false });

describe("ACCOUNT-01 ACCOUNT-02 signIn", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    dismissToast();
    accountPageStore.setState(accountPageStore.getInitialState(), true);
    mocks.signInWithGoogle.mockReset();
    mocks.signInWithGoogle.mockImplementation(async () => showGoogleAccount());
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

  it.each<[string, Parameters<typeof replaceAuthSession>[0]]>([
    ["the Google account", { ...session, isAnonymous: false }],
    ["an error", { status: "error", source: "firestore", error: new Error("No access") }],
    ["another anonymous account", { ...session, uid: "other", isAnonymous: true }],
  ])("stays pending after success until %s is shown [PLAYWRIGHT-ACCOUNT-29]", async (_, next) => {
    // Given: An anonymous account is shown.
    replaceAuthSession({ ...session, isAnonymous: true });
    mocks.signInWithGoogle.mockResolvedValue(undefined);

    // When: Google sign-in succeeds, and the user selects it again before the session changes.
    render(<ToastViewport />);
    const operation = signIn();
    expect(await screen.findByText("Signed in.")).toBeVisible();
    await signIn();

    // Then: The second request is ignored.
    expect(accountPageStore.getState().signIn.pending).toBe(true);
    expect(mocks.signInWithGoogle).toHaveBeenCalledOnce();

    // When: The session changes.
    replaceAuthSession(next);
    await operation;

    // Then: Sign-in is released.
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
