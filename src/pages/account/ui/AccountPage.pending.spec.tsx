import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { linkWithPopup, signOut } from "firebase/auth";
import { getI18n } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { replaceAuthSession } from "@/entities/auth";
import { updatePreferences } from "@/entities/preference";
import { useRouterLocationSource } from "@/shared/router";
import { ToastViewport } from "@/shared/ui/toast";
import { dismissToast } from "@/test/utils/toast";
import { actAsync } from "@/test/act";
import { createPreferences } from "@/test/factories";

import { accountPageStore } from "../model/store";
import { AccountPage } from "./AccountPage";

const mocks = vi.hoisted(() => ({
  auth: { currentUser: { isAnonymous: true } },
}));

vi.mock("@/shared/firebase", () => ({ auth: mocks.auth }));
vi.mock("firebase/auth");

describe("ACCOUNT-01 ACCOUNT-02 ACCOUNT-03 AccountPage pending lifetime", () => {
  beforeEach(async () => {
    // Given: Establish the shared setup used by the following cases.
    await getI18n().changeLanguage("en");
    dismissToast();
    accountPageStore.setState(accountPageStore.getInitialState(), true);
    vi.mocked(linkWithPopup).mockReset();
    vi.mocked(linkWithPopup).mockResolvedValue({ user: {} } as never);
    vi.mocked(signOut).mockReset();
    vi.mocked(signOut).mockResolvedValue(undefined);
    updatePreferences(createPreferences({ appearance: { darkMode: false } }));
  });

  describe.each([
    { operation: "signIn", button: "Sign in with Google", success: "Signed in.", failure: "Unable to sign in." },
    { operation: "signOut", button: "Sign out", success: "Signed out.", failure: "Unable to sign out." },
  ] as const)("$operation", ({ operation, button, success, failure }) => {
    it.each(["success", "failure"] as const)(
      "keeps pending across remounts until %s and allows another attempt",
      async (outcome) => {
        // Given: Prepare `request`, `router` and any shared test state below.
        const request = Promise.withResolvers<void>();
        vi.mocked(linkWithPopup).mockImplementationOnce(async () => {
          await request.promise;
          return { user: {} } as never;
        });
        vi.mocked(signOut).mockReturnValueOnce(request.promise);
        const showAccount = (isAnonymous: boolean) =>
          replaceAuthSession({
            displayName: isAnonymous ? null : "Test User",
            isAnonymous,
            status: "authenticated",
            uid: "test-user",
          });
        const startsAnonymous = operation === "signIn";
        // After a success the new account is shown, and only a later account of the first kind offers the button again.
        const changeAccountAndBack = () => {
          showAccount(!startsAnonymous);
          showAccount(startsAnonymous);
        };
        showAccount(startsAnonymous);
        const router = createMemoryRouter(
          [
            { path: "/", element: <div>Home Page</div> },
            { path: "/account", element: <AccountPage /> },
          ],
          { initialEntries: ["/account"] }
        );
        function RoutedPage() {
          useRouterLocationSource(router);
          return (
            <>
              <RouterProvider router={router} />
              <ToastViewport />
            </>
          );
        }
        render(<RoutedPage />);

        // When: Exercise `userEvent.click` with the prepared inputs.
        await userEvent.click(screen.getByRole("button", { name: button }));
        // Then: Verify the expected result in the assertions below.
        expect(screen.getByRole("button", { name: button })).toBeDisabled();

        // When: Exercise `actAsync` with the prepared inputs.
        await actAsync(async () => {
          await router.navigate("/");
        });
        // Then: Verify the expected result in the assertions below.
        expect(screen.getByText("Home Page")).toBeVisible();
        // When: Exercise `actAsync` with the prepared inputs.
        await actAsync(async () => {
          await router.navigate("/account");
        });
        // Then: Verify the expected result in the assertions below.
        expect(screen.getByRole("button", { name: button })).toBeDisabled();

        // When: Exercise `actAsync` with the prepared inputs.
        await actAsync(async () => {
          if (outcome === "success") request.resolve();
          else request.reject(new Error("Action failed"));
          await request.promise.catch(() => undefined);
        });
        if (outcome === "success") await act(async () => changeAccountAndBack());

        // Then: Verify the expected result in the assertions below.
        expect(screen.getByRole("button", { name: button })).toBeEnabled();
        expect(screen.getByRole(outcome === "success" ? "status" : "alert")).toHaveTextContent(
          outcome === "success" ? success : failure
        );

        // When: Exercise `userEvent.click` with the prepared inputs.
        await userEvent.click(screen.getByRole("button", { name: button }));
        // Then: Verify the expected result in the assertions below.
        await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
        expect(screen.getByRole("status", { name: "Toast notifications" })).toHaveTextContent(success);
        await act(async () => changeAccountAndBack());
        expect(screen.getByRole("button", { name: button })).toBeEnabled();
      }
    );
  });
});
