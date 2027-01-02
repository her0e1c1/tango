import type { Page } from "@playwright/test";
import { callScenario, open, expect, test } from "./fixtures";

const deliver = (page: Page, name: string, arg?: string) => callScenario(page, "identity", name, arg);
const waiting = (page: Page) => page.getByText("Starting Tango…", { exact: true });
const previous = (page: Page) => page.getByText(/Japanese verbs|Hello|Second|playwright-user/);
for (const linked of [false, true]) {
  // @case PLAYWRIGHT-ACCOUNT-24 account 23 interaction normal
  // @title Block previous data during an account switch
  test(`PLAYWRIGHT-ACCOUNT-24 ${linked ? "sign-out" : "sign-in"} blocks old routes through identity and initial data changes`, async ({
    page,
  }) => {
    await test.step("Given: the previous owner has a deck, cards and a session on the second card", async () => {
      await open(page, "identity", linked ? "linked" : "anonymous");
      await expect(page.getByText("playwright-user", { exact: true })).toBeVisible();
    });
    await test.step("When: a provider switch starts at Account", () =>
      page.getByRole("button", { name: linked ? "Sign out" : "Sign in with Google", exact: true }).click());
    await test.step("Then: the startup gate hides the previous owner's content", async () => {
      await expect(waiting(page)).toBeVisible();
      await expect(previous(page)).toHaveCount(0);
    });
    await test.step("When: the provider accepts the next identity but its data is still pending", async () => {
      await deliver(page, "accept");
      await expect(page.getByText(linked ? "Signed out." : "Signed in.", { exact: true })).toBeVisible();
    });
    await test.step("Then: no previous content is available while the new stores load", async () => {
      await expect(waiting(page)).toBeVisible();
      await expect(previous(page)).toHaveCount(0);
    });
    await test.step("When: the next owner's initial data arrives", () => deliver(page, "deliverData"));
    await test.step("Then: Account and Home show only the new owner and their deck", async () => {
      await expect(page.getByText("next-user", { exact: true })).toBeVisible();
      await page.keyboard.press("t");
      await expect(page.getByText("Next owner's deck", { exact: true })).toBeVisible();
      await expect(previous(page)).toHaveCount(0);
    });
    for (const path of ["/deck/contract-deck", "/card/contract-card-0", "/deck/contract-deck/study"]) {
      await test.step("When: the user opens the old deck, card or study URL directly", () =>
        deliver(page, "navigate", path));
      await test.step("Then: the requested content cannot be viewed or edited", async () => {
        await expect(
          page.getByText(
            path.startsWith("/card/")
              ? "Card not found"
              : path.endsWith("study")
                ? "Study session unavailable."
                : "Deck not found",
            { exact: true }
          )
        ).toBeVisible();
        await expect(previous(page)).toHaveCount(0);
      });
    }
  });
}
// @case PLAYWRIGHT-ACCOUNT-30 account 29 interaction error
test("PLAYWRIGHT-ACCOUNT-30 sign-out waits for a connection", async ({ page }) => {
  const signOut = page.getByRole("button", { name: "Sign out", exact: true });
  await test.step("Given: the linked account has no unsynced changes and the browser is offline", async () => {
    await open(page, "identity", "linked");
    await expect(page.getByText("playwright-user", { exact: true })).toBeVisible();
    await deliver(page, "accept");
    await page.context().setOffline(true);
  });
  await test.step("When: the user tries to sign out", () => signOut.click());
  await test.step("Then: Account keeps the same user and asks to check the connection", async () => {
    await expect(page.getByRole("alert")).toHaveText(
      "Unable to sign out. Check your connection, let any changes sync, and try again."
    );
    await expect(page.getByText("playwright-user", { exact: true })).toBeVisible();
    await expect(signOut).toBeEnabled();
  });
  await test.step("When: the connection returns and sign-out is tried again", async () => {
    await page.context().setOffline(false);
    await signOut.click();
  });
  await test.step("Then: sign-out succeeds", async () => {
    await expect(page.getByText("Signed out.", { exact: true })).toBeVisible();
    await expect(signOut).toHaveCount(0);
  });
});
for (const outcome of ["same owner", "different owner", "stopped"]) {
  // @case PLAYWRIGHT-ACCOUNT-25 account 24 interaction error
  // @title Restore editing only for the current owner after a failed switch
  test(`PLAYWRIGHT-ACCOUNT-25 failed switch preparation with ${outcome}`, async ({ page }) => {
    await test.step("Given: the linked owner has an editable deck and cards, and the pending-write check is delayed", () =>
      open(page, "identity", "linked"));
    await test.step("When: sign-out begins and the pending-write check fails", async () => {
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await expect(waiting(page)).toBeVisible();
      if (outcome === "different owner") {
        await deliver(page, "deliverIdentity");
        await deliver(page, "deliverData");
        await expect(page.getByText("next-user", { exact: true })).toBeVisible();
      }
      if (outcome === "stopped") {
        await deliver(page, "toggle");
        await expect(page.getByText("Session stopped")).toBeVisible();
      }
      await deliver(page, "refuse");
      if (outcome === "stopped") await deliver(page, "toggle");
    });
    await test.step("Then: only the still-current owner can recover editing, a late failure cannot restore a previous user", async () => {
      if (outcome === "same owner") {
        await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeEnabled();
        await deliver(page, "navigate", "/deck/contract-deck");
        await expect(page.getByText("Hello", { exact: true })).toBeVisible();
        await deliver(page, "navigate", "/card/contract-card-0/edit");
        await expect(page.getByRole("textbox").first()).toBeEditable();
        await expect(page.getByRole("textbox").first()).toHaveValue("Hello");
      } else {
        if (outcome === "stopped") await expect(waiting(page)).toBeVisible();
        else await expect(page.getByText("next-user", { exact: true })).toBeVisible();
        await expect(previous(page)).toHaveCount(0);
      }
    });
  });
}
