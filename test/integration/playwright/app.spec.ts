import type { Locator, Page } from "@playwright/test";
import type { Preferences } from "@/entities/preference";
import { expect, test } from "./fixtures";
import { open, callScenario } from "./fixtures";
import { controlContrast, markContrast } from "./contrast";

const account = (page: Page, params: Record<string, string> = {}) => open(page, "app", "account", params);
const operation = (linked: boolean) => (linked ? "Sign out" : "Sign in with Google");
const success = (linked: boolean) => (linked ? "Signed out." : "Signed in.");
const failure = (linked: boolean) => (linked ? "Unable to sign out." : "Unable to sign in.");
const finish = (page: Page, linked: boolean, failed = false) =>
  callScenario(page, "app", "finishAuth", { operation: linked ? "out" : "in", failure: failed });
const notify = (page: Page) => page.getByRole("status", { name: "Toast notifications" });

for (const linked of [false, true]) {
  const successId = linked ? "PLAYWRIGHT-ACCOUNT-02" : "PLAYWRIGHT-ACCOUNT-01";
  const pendingId = linked ? "PLAYWRIGHT-ACCOUNT-04" : "PLAYWRIGHT-ACCOUNT-03";
  // @document integration/playwright/account Account Playwright Integration | Check account identity, authentication outcomes and notifications across changes of account and route. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-ACCOUNT-01 account 1 interaction normal
  // @case PLAYWRIGHT-ACCOUNT-02 account 2 interaction normal
  test(`${successId} authentication success and received identity`, async ({ page }) => {
    await test.step("Given: the account and a successful external operation", () =>
      account(page, { linked: String(linked) }));
    await test.step("When: authentication is selected", () =>
      page.getByRole("button", { name: operation(linked), exact: true }).click());
    await test.step("Then: success is announced", async () => {
      await expect(notify(page)).toContainText(success(linked));
    });
    await test.step("When: the new identity arrives", () => callScenario(page, "app", "setAccount", !linked));
    await test.step("Then: its opposite operation is available", async () => {
      await expect(
        page.getByText(linked ? "Anonymous account" : "Signed in with Google", { exact: true })
      ).toBeVisible();
      await expect(page.getByRole("button", { name: operation(!linked), exact: true })).toBeEnabled();
    });
  });
  // @case PLAYWRIGHT-ACCOUNT-03 account 3 interaction normal
  // @case PLAYWRIGHT-ACCOUNT-04 account 4 interaction normal
  test(`${pendingId} pending authentication is busy and releases on completion`, async ({ page }) => {
    await test.step("Given: a deferred authentication response", () =>
      account(page, { linked: String(linked), mode: "pending" }));
    const button = page.getByRole("button", { name: operation(linked), exact: true });
    await test.step("When: authentication starts", () => button.click());
    await test.step("Then: the action is disabled and busy", async () => {
      await expect(button).toBeDisabled();
      await expect(button).toHaveAttribute("aria-busy", "true");
    });
    await test.step("When: the response and the new identity arrive", async () => {
      await finish(page, linked);
      await callScenario(page, "app", "setAccount", !linked);
    });
    await test.step("Then: the opposite action is available", async () => {
      await expect(page.getByRole("button", { name: operation(!linked), exact: true })).toBeEnabled();
    });
    await test.step("When: a later identity is of the first kind", () =>
      callScenario(page, "app", "setAccount", linked));
    await test.step("Then: the action is available again", async () => {
      await expect(button).toBeEnabled();
    });
  });
  // @case PLAYWRIGHT-ACCOUNT-06 account 6 render normal
  // @title Show the current account type and UID
  // @when Display the account view.
  test(`PLAYWRIGHT-ACCOUNT-06 ${linked ? "linked" : "anonymous"} identity`, async ({ page }) => {
    await test.step("Given: the prepared identity", () => account(page, { linked: String(linked) }));
    await test.step("Then: identity fields and only the relevant operation are displayed", async () => {
      for (const text of linked
        ? ["Signed in with Google", "Test User", "linked-user"]
        : ["Anonymous account", "Not available", "anonymous-user"])
        await expect(page.getByText(text, { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: operation(linked), exact: true })).toBeEnabled();
      await expect(page.getByRole("button", { name: operation(!linked), exact: true })).toHaveCount(0);
    });
  });
  // @case PLAYWRIGHT-ACCOUNT-10 account 10 interaction error
  // @title Retry a failed authentication attempt
  test(`PLAYWRIGHT-ACCOUNT-10 failed ${linked ? "sign-out" : "sign-in"} can be retried`, async ({ page }) => {
    await test.step("Given: failure followed by external success", () =>
      account(page, { linked: String(linked), mode: "retry" }));
    await test.step("When: authentication fails", () =>
      page.getByRole("button", { name: operation(linked), exact: true }).click());
    await test.step("Then: its failure is visible", async () => {
      await expect(page.getByRole("alert")).toContainText(failure(linked));
    });
    await test.step("When: the operation is retried", () =>
      page.getByRole("button", { name: operation(linked), exact: true }).click());
    await test.step("Then: the error is removed and success announced", async () => {
      await expect(page.getByRole("alert")).toHaveCount(0);
      await expect(notify(page)).toContainText(success(linked));
    });
  });
  // @case PLAYWRIGHT-ACCOUNT-12 account 12 interaction error
  // @title Announce authentication failure after leaving Account
  test(`PLAYWRIGHT-ACCOUNT-12 late ${linked ? "sign-out" : "sign-in"} failure stays on Home`, async ({ page }) => {
    await test.step("Given: authentication awaits a response", () =>
      account(page, { linked: String(linked), mode: "pending" }));
    await test.step("When: authentication starts and the user leaves", async () => {
      await page.getByRole("button", { name: operation(linked), exact: true }).click();
      await page.keyboard.press("t");
    });
    await test.step("Then: Home is displayed", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "Decks" })).toBeVisible();
    });
    await test.step("When: the response fails", () => finish(page, linked, true));
    await test.step("Then: the original failure is announced without navigation", async () => {
      await expect(page.getByRole("alert")).toContainText(failure(linked));
      await expect(page.getByRole("heading", { level: 1, name: "Decks" })).toBeVisible();
    });
  });
  for (const failed of [false, true]) {
    // @case PLAYWRIGHT-ACCOUNT-14 account 14 interaction both
    // @title Preserve a pending request across navigation
    test(`PLAYWRIGHT-ACCOUNT-14 ${linked ? "sign-out" : "sign-in"} ${failed ? "failure" : "success"} survives reentry`, async ({
      page,
    }) => {
      await test.step("Given: a deferred authentication operation", () =>
        account(page, { linked: String(linked), mode: "pending" }));
      await test.step("When: authentication starts, then Account is left and reopened", async () => {
        await page.getByRole("button", { name: operation(linked), exact: true }).click();
        await page.keyboard.press("t");
        await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Open account" }).click();
      });
      await test.step("Then: the original operation is still pending", async () => {
        await expect(page.getByRole("button", { name: operation(linked), exact: true })).toBeDisabled();
      });
      await test.step("When: the original response finishes and, after a success, the new identity is later replaced by one of the first kind", async () => {
        await finish(page, linked, failed);
        if (failed) return;
        await callScenario(page, "app", "setAccount", !linked);
        await callScenario(page, "app", "setAccount", linked);
      });
      await test.step("Then: its result is visible and the button releases", async () => {
        if (failed) await expect(page.getByRole("alert")).toContainText(failure(linked));
        else await expect(notify(page)).toContainText(success(linked));
        await expect(page.getByRole("button", { name: operation(linked), exact: true })).toBeEnabled();
      });
      await test.step("When: authentication is retried", async () => {
        await callScenario(page, "app", "prepareRetry");
        await page.getByRole("button", { name: operation(linked), exact: true }).click();
      });
      await test.step("Then: the new operation succeeds", async () => {
        await expect(page.getByRole("alert")).toHaveCount(0);
        await expect(notify(page)).toContainText(success(linked));
      });
    });
  }
}

for (const [locale, description, label] of [
  ["en", "Identity and Google sign-in", "Sign in with Google"],
  ["ja", "アカウント情報とGoogleログイン", "Googleでログイン"],
] as const) {
  // @case PLAYWRIGHT-ACCOUNT-28 account 27 interaction normal
  // @title Keep the profile and authentication actions visible on narrow screens
  test(`PLAYWRIGHT-ACCOUNT-28 sign-in fits below the profile on a narrow screen in ${locale}`, async ({ page }) => {
    const button = page.getByRole("button", { name: label, exact: true });
    const checkLayout = async () => {
      await button.scrollIntoViewIfNeeded();
      const textBottom = await page
        .getByText(description, { exact: true })
        .evaluate((el) => el.getBoundingClientRect().bottom);
      await expect(button).toBeInViewport({ ratio: 1 });
      expect((await button.boundingBox())?.y).toBeGreaterThanOrEqual(textBottom);
    };

    await test.step("Given: an anonymous account on a compact phone with a deferred response", async () => {
      await page.setViewportSize({ width: 320, height: 568 });
      await account(page, { locale, mode: "pending" });
      await checkLayout();
    });
    await test.step("When: sign-in starts", () => button.click());
    await test.step("Then: the busy button still fits below the profile description", async () => {
      await expect(button).toHaveAttribute("aria-busy", "true");
      await checkLayout();
    });
  });
}

for (const { locale, notice, risk, newAccount, usedAccount } of [
  {
    locale: "en",
    notice: "Your data is only in this browser",
    risk: "It is not synced. If you clear your browser data, you may not be able to get it back.",
    newAccount: ["An account new to Tango", "Keeps and syncs your current data"],
    usedAccount: ["An account already used with Tango", "Does not bring your current data"],
  },
  {
    locale: "ja",
    notice: "今のデータは、このブラウザだけにあります",
    risk: "同期されません。ブラウザのデータを消すと、元に戻せない場合があります。",
    newAccount: ["Tangoで初めて使うアカウント", "今のデータを引き継いで同期します"],
    usedAccount: ["すでにTangoで使っているアカウント", "今のデータは引き継がれません"],
  },
]) {
  // @case PLAYWRIGHT-ACCOUNT-16 account 16 render normal
  // @title Explain how Google sign-in affects anonymous data
  test(`PLAYWRIGHT-ACCOUNT-16 explains what happens to anonymous data in ${locale}`, async ({ page }) => {
    const region = page.getByRole("region", { name: notice, exact: true });
    await test.step("Given: an anonymous account with local data on a 320×568 phone", () =>
      page.setViewportSize({ width: 320, height: 568 }));
    await test.step("When: the anonymous Account opens", () => account(page, { locale }));
    await test.step("Then: the notice fits the screen and explains local data loss, sync for a new account and no transfer for an existing account", async () => {
      await expect(
        page.getByRole("button", { name: locale === "ja" ? "Googleでログイン" : operation(false) })
      ).toBeEnabled();
      await expect(region.getByText(risk, { exact: true })).toBeVisible();
      await expect(region.getByRole("listitem")).toHaveText([newAccount.join(""), usedAccount.join("")]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
    await test.step("When: a linked identity arrives", () => callScenario(page, "app", "setAccount", true));
    await test.step("Then: the notice is gone", () => expect(region).toHaveCount(0));
  });
}

// @case PLAYWRIGHT-ACCOUNT-05 account 5 render normal
// @when Display the account view.
test("PLAYWRIGHT-ACCOUNT-05 Japanese Account retains its profile", async ({ page }) => {
  await test.step("Given: Japanese and a linked identity", () => account(page, { linked: "true", locale: "ja" }));
  await test.step("Then: the heading and operation are translated", async () => {
    await expect(page.getByRole("heading", { name: "アカウント" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ログアウト" })).toBeEnabled();
    await expect(page.getByText("Test User", { exact: true })).toBeVisible();
  });
});
// @case PLAYWRIGHT-ACCOUNT-08 account 8 interaction normal
test("PLAYWRIGHT-ACCOUNT-08 changing language preserves profile fields", async ({ page }) => {
  await test.step("Given: the linked English Account", () => account(page, { linked: "true" }));
  await test.step("When: Japanese is selected", () => callScenario(page, "app", "language", "ja"));
  await test.step("Then: only fixed copy is translated", async () => {
    for (const text of ["Test User", "linked-user", "表示名", "Googleでログイン済み"])
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "アカウント" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ログアウト" })).toBeEnabled();
  });
});
// @case PLAYWRIGHT-ACCOUNT-07 account 7 interaction normal
test("PLAYWRIGHT-ACCOUNT-07 concurrent authentication has independent pending state", async ({ page }) => {
  await test.step("Given: both responses are deferred", () => account(page, { mode: "pending" }));
  await test.step("When: sign-in starts, linked identity arrives, then sign-out starts", async () => {
    await page.getByRole("button", { name: "Sign in with Google" }).click();
    await callScenario(page, "app", "setAccount", true);
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await finish(page, false);
  });
  await test.step("Then: sign-in completion leaves sign-out pending", async () => {
    await expect(notify(page)).toContainText("Signed in.");
    await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeDisabled();
  });
  await test.step("When: sign-out completes and a new anonymous identity arrives", async () => {
    await finish(page, true);
    await callScenario(page, "app", "receiveIdentity", { uid: "next-anonymous-user", linked: false });
  });
  await test.step("Then: the new identity can sign in", async () => {
    await expect(notify(page)).toContainText("Signed out.");
    await expect(page.getByText("next-anonymous-user", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
  });
});
// @case PLAYWRIGHT-ACCOUNT-29 account 28 interaction normal
test("PLAYWRIGHT-ACCOUNT-29 sign-in stays locked until the Google account is shown", async ({ page }) => {
  const signIn = page.getByRole("button", { name: "Sign in with Google", exact: true });
  await test.step("Given: an anonymous account awaits the Google response", async () => {
    await account(page, { mode: "pending" });
    await signIn.click();
  });
  await test.step("When: the response succeeds before the account changes", () => finish(page, false));
  await test.step("Then: success is announced, and the anonymous account cannot start another sign-in", async () => {
    await expect(notify(page)).toContainText("Signed in.");
    await expect(page.getByText("Anonymous account", { exact: true })).toBeVisible();
    await expect(signIn).toBeDisabled();
    await expect(signIn).toHaveAttribute("aria-busy", "true");
  });
  await test.step("When: the Google account arrives", () => callScenario(page, "app", "setAccount", true));
  await test.step("Then: Account shows it and offers sign-out", async () => {
    await expect(page.getByText("Signed in with Google", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeEnabled();
  });
});
// @case PLAYWRIGHT-ACCOUNT-11 account 11 interaction error
test("PLAYWRIGHT-ACCOUNT-11 a visible sign-in failure survives leaving Account", async ({ page }) => {
  await test.step("Given: failed sign-in", async () => {
    await account(page, { mode: "failure" });
    await page.getByRole("button", { name: "Sign in with Google" }).click();
    await expect(page.getByRole("alert")).toContainText("Unable to sign in.");
  });
  await test.step("When: Home is opened", () => page.keyboard.press("t"));
  await test.step("Then: Home and the failure remain visible", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("Unable to sign in.");
  });
});
// @case PLAYWRIGHT-ACCOUNT-13 account 13 interaction normal
test("PLAYWRIGHT-ACCOUNT-13 Japanese authentication result", async ({ page }) => {
  await test.step("Given: Japanese Account", () => account(page, { locale: "ja" }));
  await test.step("When: sign-in succeeds", () => page.getByRole("button", { name: "Googleでログイン" }).click());
  await test.step("Then: the result is announced in Japanese", async () => {
    await expect(page.getByRole("status", { name: "トースト通知" })).toContainText("ログインしました。");
  });
});
for (const outcome of [
  { id: "PLAYWRIGHT-ACCOUNT-19", code: "auth/popup-closed-by-user", failure: null },
  { id: "PLAYWRIGHT-ACCOUNT-19", code: "auth/user-cancelled", failure: null },
  { id: "PLAYWRIGHT-ACCOUNT-19", code: "auth/cancelled-popup-request", failure: null },
]) {
  // @case PLAYWRIGHT-ACCOUNT-19 account 19 interaction normal
  // @title Retain anonymous data after cancelling sign-in
  test(`${outcome.id} anonymous data stays usable after ${outcome.code}`, async ({ page }) => {
    const button = page.getByRole("button", { name: "Sign in with Google" });
    await test.step("Given: an anonymous account with a Deck and Card awaits the Google response", async () => {
      await account(page, { mode: "pending" });
      await button.click();
      await expect(button).toBeDisabled();
    });
    await test.step(`When: Google sign-in ends with ${outcome.code}`, () =>
      callScenario(page, "app", "finishAuth", { operation: "in", code: outcome.code }));
    await test.step("Then: sign-in becomes available again, the anonymous identity is retained, and cancellation produces no notification", async () => {
      await expect(button).toBeEnabled();
      await expect(page.getByText("anonymous-user", { exact: true })).toBeVisible();
      await expect(page.getByText("Anonymous account", { exact: true })).toBeVisible();
      // Toasts close after 4 s, before the default 5 s timeout, so the absence check must give up sooner to catch one.
      await expect(page.getByRole("alert")).toHaveCount(0, { timeout: 1000 });
      await expect(notify(page)).toBeEmpty({ timeout: 1000 });
    });
    await test.step("When: the original Deck and Card are opened from Home", async () => {
      await page.keyboard.press("t");
      await page.getByRole("button", { name: "Open cards in Japanese verbs" }).click();
      await page.getByRole("button", { name: "View Hello", exact: true }).click();
    });
    await test.step("Then: the Card is displayed", async () => {
      await expect(page.getByRole("dialog", { name: "Hello", exact: true })).toContainText("Hola");
    });
  });
}

// @case PLAYWRIGHT-ACCOUNT-26 account 25 interaction error
test("PLAYWRIGHT-ACCOUNT-26 anonymous data stays usable after auth/internal-error", async ({ page }) => {
  const button = page.getByRole("button", { name: "Sign in with Google" });
  await test.step("Given: an anonymous account with a Deck and Card awaits the Google response", async () => {
    await account(page, { mode: "pending" });
    await button.click();
    await expect(button).toBeDisabled();
  });
  await test.step("When: Google sign-in ends with auth/internal-error", () =>
    callScenario(page, "app", "finishAuth", { operation: "in", code: "auth/internal-error" }));
  await test.step("Then: sign-in becomes available again, the anonymous identity is retained, and the failure is announced", async () => {
    await expect(button).toBeEnabled();
    await expect(page.getByText("anonymous-user", { exact: true })).toBeVisible();
    await expect(page.getByText("Anonymous account", { exact: true })).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("Unable to sign in.");
  });
  await test.step("When: the original Deck and Card are opened from Home", async () => {
    await page.keyboard.press("t");
    await page.getByRole("button", { name: "Open cards in Japanese verbs" }).click();
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
  });
  await test.step("Then: the Card is displayed", async () => {
    await expect(page.getByRole("dialog", { name: "Hello", exact: true })).toContainText("Hola");
  });
  await test.step("When: Account is reopened and sign-in is retried", async () => {
    await callScenario(page, "app", "prepareRetry");
    await page.getByRole("dialog", { name: "Hello", exact: true }).getByRole("button", { name: "Close card" }).click();
    await page.keyboard.press("t");
    await page.getByRole("button", { name: "Open account" }).click();
    await button.click();
  });
  await test.step("Then: the retry succeeds", async () => {
    await expect(notify(page)).toContainText("Signed in.");
  });
});
const blockedPopup = {
  en: "Unable to sign in. Allow popups for Tango in your browser and try again.",
  ja: "ログインできません。ブラウザで Tango のポップアップを許可してください。",
};
const connectionFailure = {
  en: "Unable to sign in. Check your connection and try again.",
  ja: "ログインできません。接続を確認して再試行してください。",
};
// The offline row shares the network copy, so Japanese runs only for the two distinct messages.
const signInFailures = [
  { code: "auth/popup-blocked", offline: false, locale: "en", message: blockedPopup.en },
  { code: "auth/popup-blocked", offline: false, locale: "ja", message: blockedPopup.ja },
  { code: "auth/network-request-failed", offline: false, locale: "en", message: connectionFailure.en },
  { code: "auth/network-request-failed", offline: false, locale: "ja", message: connectionFailure.ja },
  { code: "auth/internal-error", offline: true, locale: "en", message: connectionFailure.en },
] as const;
for (const failure of signInFailures) {
  const { locale } = failure;
  const network = failure.offline ? "offline" : "online";
  // @case PLAYWRIGHT-ACCOUNT-27 account 26 interaction error
  // @title Explain each sign-in failure and how to retry
  test(`PLAYWRIGHT-ACCOUNT-27 ${locale} ${network} sign-in failure ${failure.code} is explained`, async ({ page }) => {
    const button = page.getByRole("button", { name: locale === "ja" ? "Googleでログイン" : "Sign in with Google" });
    await test.step(`Given: anonymous ${locale} ${network} Account and Google sign-in failing with ${failure.code}`, async () => {
      await account(page, { locale, code: failure.code });
      await page.context().setOffline(failure.offline);
    });
    await test.step("When: Google sign-in is selected", () => button.click());
    await test.step("Then: the cause is explained and sign-in can be retried", async () => {
      await expect(page.getByRole("alert")).toContainText(failure.message);
      await expect(button).toBeEnabled();
      await expect(page.getByText("anonymous-user", { exact: true })).toBeVisible();
    });
  });
}
for (const leave of [false, true])
  for (const failSave of [false, true]) {
    test(`PLAYWRIGHT-ACCOUNT-15 card ${failSave ? "failure" : "success"} and sign-out refusal ${leave ? "on Home" : "inline"}`, async ({
      page,
    }) => {
      const cardMessage = failSave ? "Unable to save changes. Try again." : "Updated card “Saved content”.";
      const logoutMessage = "Unable to sign out. Check your connection, let any changes sync, and try again.";
      await test.step("Given: the real Card save action waits for external I/O", async () => {
        await page.clock.install();
        await account(page, { mode: "concurrent", save: failSave ? "failure" : "success" });
        await callScenario(page, "app", "beginCardSave");
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
      });
      await test.step("When: sign-out starts, then Card result precedes sign-out refusal", async () => {
        await page.getByRole("button", { name: "Sign out", exact: true }).click();
        if (leave) await page.keyboard.press("t");
        await callScenario(page, "app", "finishCardAndSignOut");
      });
      await test.step("Then: both independent results remain on the user's current page", async () => {
        await expect(
          page.getByRole("heading", { level: 1, name: leave ? "Decks" : "Account", exact: true })
        ).toBeVisible();
        await expect(page.getByText(logoutMessage, { exact: true })).toBeVisible();
        await expect(page.getByText(cardMessage, { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Dismiss notification" })).toHaveCount(leave ? 2 : 1);
        await expect(
          page.getByRole("button", { name: "Dismiss notification", description: cardMessage })
        ).toBeVisible();
        if (leave)
          await expect(
            page.getByRole("button", { name: "Dismiss notification", description: logoutMessage })
          ).toBeVisible();
        await expect(notify(page)).toHaveAttribute("aria-atomic", "false");
      });
      const dismissed = failSave && leave ? logoutMessage : cardMessage;
      const retained = failSave && leave ? cardMessage : logoutMessage;
      await test.step("When: dismiss one result just before its four-second deadline", async () => {
        await page.clock.runFor(3900);
        await page.getByRole("button", { name: "Dismiss notification", description: dismissed }).click();
      });
      await test.step("Then: the other result remains independently available", async () => {
        await expect(page.getByText(dismissed, { exact: true })).toBeHidden();
        await expect(page.getByText(retained, { exact: true })).toBeVisible();
      });
      await test.step("When: the original deadline passes and the same account is checked again", async () => {
        await page.clock.runFor(150);
        await callScenario(page, "app", "checking");
        await callScenario(page, "app", "receiveIdentity", { uid: "playwright-user", linked: true });
      });
      await test.step("Then: only an inline refusal on the same visit survives", async () => {
        await expect(notify(page)).toBeEmpty();
        await expect(page.getByText(logoutMessage, { exact: true })).toHaveCount(leave ? 0 : 1);
      });
    });
  }
for (const boundary of ["visit", "identity"]) {
  // @case PLAYWRIGHT-ACCOUNT-15 account 15 interaction error
  // @title Keep card save and sign-out results independent
  test(`PLAYWRIGHT-ACCOUNT-15 inline refusal is limited to its ${boundary}`, async ({ page }) => {
    await test.step("Given: inline sign-out refusal", async () => {
      await account(page, { linked: "true", mode: "failure" });
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await expect(page.getByRole("alert")).toContainText("Unable to sign out.");
    });
    await test.step("When: the original boundary ends and Account returns", async () => {
      if (boundary === "visit") {
        await page.keyboard.press("t");
        await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Open account" }).click();
      } else {
        await callScenario(page, "app", "setAccount", false);
        await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
        await callScenario(page, "app", "setAccount", true);
      }
    });
    await test.step("Then: the old inline refusal is absent", async () => {
      await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
  });
}

for (const failSave of [false, true]) {
  // @case PLAYWRIGHT-ACCOUNT-31 account 30 interaction both
  // @title Announce a deck save that ends during a refused sign-out
  test(`PLAYWRIGHT-ACCOUNT-31 deck save ${failSave ? "failure" : "success"} is announced after a refused sign-out`, async ({
    page,
  }) => {
    await test.step("Given: a renamed deck is saving while the user is on Account", async () => {
      await open(page, "decks", "edit", { account: "linked" });
      await callScenario(page, "decks", "prepareDelayedEdit");
      await callScenario(page, "decks", "prepareSignOutCheck");
      await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Renamed contract");
      await page.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(page.getByRole("button", { name: "Saving…", exact: true })).toBeDisabled();
      await page.getByRole("button", { name: "Open account", exact: true }).click();
      await page.getByRole("button", { name: "Leave page", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Account", exact: true })).toBeVisible();
    });
    await test.step("When: the save ends while sign-out checks for pending changes, and sign-out is refused", async () => {
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Starting Tango…" })).toBeVisible();
      await callScenario(page, "decks", failSave ? "reject" : "finish");
      await callScenario(page, "decks", "refuseSignOut");
    });
    await test.step("Then: Account shows both the save result and the refused sign-out", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "Account", exact: true })).toBeVisible();
      await expect(
        page.getByText("Unable to sign out. Check your connection, let any changes sync, and try again.", {
          exact: true,
        })
      ).toBeVisible();
      await expect(
        page.getByText(failSave ? "Unable to save changes. Try again." : "Updated deck “Renamed contract”.", {
          exact: true,
        })
      ).toBeVisible();
    });
  });
}

for (const { screen, launch, texts, control } of [
  {
    screen: "Account",
    launch: (page: Page) => account(page),
    texts: ["anonymous-user"],
    control: "Sign in with Google",
  },
  {
    screen: "Card editing",
    launch: async (page: Page) => {
      await open(page, "card-forms", "edit");
      await page.getByText("Card information", { exact: true }).click();
    },
    texts: ["form-key", "form-card"],
    control: "Save changes",
  },
  {
    screen: "Deck editing",
    launch: async (page: Page) => {
      await open(page, "decks", "edit");
      await page.getByText("Deck information", { exact: true }).click();
    },
    texts: ["contract-deck"],
    control: "Save changes",
  },
  {
    screen: "Settings",
    launch: async (page: Page) => {
      await open(page, "app", "settings");
      await page.getByText("Advanced", { exact: true }).click();
    },
    texts: ["1.2.3"],
    control: "Advanced",
  },
  {
    screen: "Import preview",
    launch: async (page: Page) => {
      const longAnswer = "Long answer ".repeat(30);
      await open(page, "decks", "import");
      await page.getByLabel("Upload a csv file").setInputFiles({
        name: "deck.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          `Import question,Import answer,,key-1\nOther question,${longAnswer},,key-2\nNo key,answer,,`
        ),
      });
      await page.getByText("Show the full answer", { exact: true }).click();
    },
    texts: ["Import question", "Import answer", "Unique key: key-1", "Long answer", "Unique key is required."],
    control: "Show the full answer",
  },
  {
    screen: "Import of an unreadable file",
    launch: async (page: Page) => {
      await open(page, "decks", "import");
      await page
        .getByLabel("Upload a csv file")
        .setInputFiles({ name: "deck.csv", mimeType: "text/csv", buffer: Buffer.from([0xff]) });
    },
    texts: ["This CSV cannot be read as UTF-8."],
    control: "CSV format",
  },
]) {
  // @case PLAYWRIGHT-APPLICATION-71 application 71 interaction both
  // @title IDs, the version and import review text can be selected for copying
  // | Screen | Selectable text | Unselectable control |
  // | --- | --- | --- |
  // | Account | User ID | Sign in with Google |
  // | Card editing | Unique key and Card ID | Save changes |
  // | Deck editing | Deck ID | Save changes |
  // | Settings | Version | Advanced |
  // | Import preview | Both sides and key of a Card, an expanded long answer, and a CSV diagnostic | Show the full answer |
  // | Import of an unreadable file | The reason | CSV format |
  test(`PLAYWRIGHT-APPLICATION-71 text to copy can be selected on ${screen}`, async ({ page }) => {
    await test.step("Given: the screen with its collapsed details expanded", () => launch(page));
    for (const text of texts) {
      // The start of a text holds its first line, while the center of a block with several lines can hold another.
      await test.step("When: a text to copy is triple-clicked", () =>
        page.getByText(text).click({ clickCount: 3, position: { x: 4, y: 4 } }));
      await test.step("Then: the selection holds that text", async () => {
        await expect.poll(() => page.evaluate(() => String(getSelection()))).toContain(text);
      });
    }
    await test.step("Then: the text of a control stays unselectable", async () => {
      await expect(page.getByText(control, { exact: true })).toHaveCSS("user-select", "none");
    });
  });
}

for (const variant of ["account", "settings"]) {
  const id = variant === "account" ? "PLAYWRIGHT-ACCOUNT-09" : "PLAYWRIGHT-SETTINGS-11";
  // @case PLAYWRIGHT-ACCOUNT-09 account 9 interaction normal
  // @document integration/playwright/settings Settings Playwright Integration | Check preference editing, persistence and application to later study sessions. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-SETTINGS-11 settings 11 interaction normal
  test(`${id} home shortcut`, async ({ page }) => {
    const heading = variant === "account" ? "Account" : "Settings";
    await test.step("Given: the real page", () => open(page, "app", variant));
    await test.step("When: t is pressed with Ctrl, Meta and Alt", async () => {
      for (const modifier of ["Control", "Meta", "Alt"]) await page.keyboard.press(`${modifier}+t`);
    });
    await test.step("Then: the page stays open", async () => {
      await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`/${variant}$`));
    });
    await test.step("When: t is pressed", () => page.keyboard.press("t"));
    await test.step("Then: Decks is shown", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "Decks", exact: true })).toBeVisible();
    });
  });
}
// @document integration/playwright/card-list Card List Playwright Integration | Check card ordering, tags, filters, preview navigation and deletion. [AGENTS](./AGENTS.md)
// @case PLAYWRIGHT-CARD-LIST-10 card-list 14 render normal
// @title Avoid premature empty-state instructions
test("PLAYWRIGHT-CARD-LIST-10 real AuthProvider hides unconfirmed data", async ({ page }) => {
  await test.step("Given: a real app authentication gate with a ready Card fixture behind it", () =>
    open(page, "app", "gate"));
  await test.step("Then: startup is shown without either empty-card message", async () => {
    await expect(page.getByRole("heading", { name: "Starting Tango…" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No cards yet" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "No cards match the active filters" })).toHaveCount(0);
  });
  await test.step("When: authentication is confirmed", () => callScenario(page, "app", "authenticate"));
  await test.step("Then: the stored Card becomes usable", async () => {
    await expect(page.getByRole("button", { name: "View Hello", exact: true })).toBeVisible();
  });
});
// @document integration/playwright/not-found Not Found Playwright Integration | Check the explanation and available routes when a page cannot be found. [AGENTS](./AGENTS.md)
// @case PLAYWRIGHT-NOT-FOUND-01 not-found 1 render error
// @when Display the not found view.
test("PLAYWRIGHT-NOT-FOUND-01 unknown route is explained", async ({ page }) => {
  await test.step("Given: an unknown application route", () => open(page, "app", "not-found"));
  await test.step("Then: recovery is available", async () => {
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Go home" })).toBeEnabled();
  });
});
// @case PLAYWRIGHT-NOT-FOUND-02 not-found 2 interaction error
test("PLAYWRIGHT-NOT-FOUND-02 unknown route can return to a usable Deck list", async ({ page }) => {
  await test.step("Given: an unknown application route", () => open(page, "app", "not-found"));
  await test.step("When: Go home is selected", () => page.getByRole("button", { name: "Go home" }).click());
  await test.step("Then: Deck list and study action are usable", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Study Japanese verbs" })).toBeEnabled();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-SHARED-68 shared-components 30 interaction normal
// @title Move the focus to the content of a screen opened inside the app
test("PLAYWRIGHT-SHARED-68 continues with the content after an action opens another screen", async ({ page }) => {
  const decks = page.getByRole("heading", { level: 1, name: "Decks", exact: true });
  await test.step("Given: the Deck list is open", async () => {
    await open(page, "app", "not-found");
    await page.getByRole("button", { name: "Go home", exact: true }).click();
    await expect(decks).toBeVisible();
  });
  for (const [action, title, firstControl] of [
    ["Open settings", "Settings", page.getByRole("combobox", { name: "Language", exact: true })],
    ["Import decks", "Add a deck", page.getByLabel("Upload a csv file")],
    ["Study history", "Study history", page.getByRole("combobox", { name: "Deck", exact: true })],
    ["Open cards in Japanese verbs", "Japanese verbs", page.getByRole("searchbox", { name: "Search front or back" })],
  ] as const) {
    await test.step(`When: Enter activates ${action}`, async () => {
      await page.getByRole("button", { name: action, exact: true }).focus();
      await page.keyboard.press("Enter");
    });
    await test.step(`Then: the focus is on the content of ${title} and not on the document`, async () => {
      await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
      await expect(page.locator(":focus").getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
    });
    await test.step("When: Tab is pressed", () => page.keyboard.press("Tab"));
    await test.step("Then: the first control of the content has the focus", () => expect(firstControl).toBeFocused());
    await test.step("When: the browser goes back", () => page.goBack());
    await test.step("Then: the Deck list is open and the focus is not on the document", async () => {
      await expect(decks).toBeVisible();
      await expect(page.getByLabel("Application shell", { exact: true })).toBeFocused();
    });
  }
});

// @case PLAYWRIGHT-SETTINGS-01 settings 1 render normal
// @when Display the settings view.
test("PLAYWRIGHT-SETTINGS-01 system language follows the Japanese browser", async ({ page }) => {
  await test.step("Given: system language and Japanese browser locale", () =>
    open(page, "app", "settings", { locale: "ja", system: "true" }));
  await test.step("Then: Japanese copy keeps System selected", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "設定", exact: true })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "言語" })).toHaveValue("system");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });
});
// @case PLAYWRIGHT-SETTINGS-02 settings 2 interaction normal
test("PLAYWRIGHT-SETTINGS-02 playback can toggle in both directions", async ({ page }) => {
  await test.step("Given: playback controls are enabled", async () => {
    await open(page, "app", "settings");
    await expect(page.getByRole("checkbox", { name: "Show playback controls" })).toBeChecked();
  });
  const checkbox = page.getByRole("checkbox", { name: "Show playback controls" });
  await test.step("When: playback is disabled", () => checkbox.locator("xpath=parent::label").click());
  await test.step("Then: playback is unchecked", async () => {
    await expect(checkbox).not.toBeChecked();
  });
  await test.step("When: playback is enabled again", () => checkbox.locator("xpath=parent::label").click());
  await test.step("Then: playback is checked", async () => {
    await expect(checkbox).toBeChecked();
  });
});
// @case PLAYWRIGHT-SETTINGS-03 settings 3 interaction normal
test("PLAYWRIGHT-SETTINGS-03 swipe visibility changes independently", async ({ page }) => {
  await test.step("Given: swipe, playback and details are enabled", async () => {
    await open(page, "app", "settings");
    await expect(page.getByRole("checkbox", { name: "Show swipe controls" })).toBeChecked();
  });
  await test.step("When: swipe visibility is disabled", () =>
    page.getByRole("checkbox", { name: "Show swipe controls" }).locator("xpath=parent::label").click());
  await test.step("Then: playback and details remain enabled", async () => {
    await expect(page.getByRole("checkbox", { name: "Show swipe controls" })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Show playback controls" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Show card details" })).toBeChecked();
  });
});
// @case PLAYWRIGHT-SETTINGS-04 settings 4 render normal
// @when Display the settings view.
test("PLAYWRIGHT-SETTINGS-04 settings owns preferences rather than account operations", async ({ page }) => {
  await test.step("Given: Settings", () => open(page, "app", "settings"));
  await test.step("Then: sections and automatic-save guidance are visible without account fields", async () => {
    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
    for (const name of ["Language", "Appearance", "Study"])
      await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
    await expect(page.getByText("Advanced", { exact: true })).toBeVisible();
    await expect(page.getByText("Changes are saved automatically")).toBeVisible();
    await expect(page.getByRole("form")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Account" })).toHaveCount(0);
    await expect(page.getByText("User ID", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /log in|log out|sign in|sign out/i })).toHaveCount(0);
  });
});
// @case PLAYWRIGHT-SETTINGS-05 settings 5 interaction normal
test("PLAYWRIGHT-SETTINGS-05 edited values update the actual Page", async ({ page }) => {
  await test.step("Given: the settings fixture", () => open(page, "app", "settings"));
  await test.step("When: Japanese is selected", () =>
    page.getByRole("combobox", { name: "Language", exact: true }).selectOption("ja"));
  await test.step("Then: language is applied", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "設定", exact: true })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "言語" })).toHaveValue("ja");
    await expect(page.getByRole("combobox", { name: "言語" })).toContainText("日本語");
  });
  await test.step("Then: the card details explanation names FSRS difficulty and the last review", async () => {
    const details = page.getByRole("checkbox", { name: "カードの詳細を表示", exact: true });
    await expect(details).toHaveAccessibleDescription("セッション中に FSRS の難易度と最終評価日を表示します");
  });
  for (const name of ["再生コントロールを表示", "カードの詳細を表示", "スキップ操作を表示"]) {
    await test.step(`When: ${name} is disabled`, () =>
      page.getByRole("checkbox", { name, exact: true }).locator("xpath=parent::label").click());
    await test.step("Then: its current input reflects the change", async () => {
      await expect(page.getByRole("checkbox", { name, exact: true })).not.toBeChecked();
    });
  }
  await test.step("When: back-text swipe overlays are enabled and maximum cards becomes 31", async () => {
    await page.getByRole("checkbox", { name: "裏面のスワイプ操作を表示" }).locator("xpath=parent::label").click();
    const slider = page.getByRole("slider", { name: "最大カード数" });
    await slider.focus();
    await slider.press("Home");
    for (let i = 0; i < 31; i++) await slider.press("ArrowRight");
  });
  await test.step("Then: overlay explanation and localized value are available", async () => {
    await expect(page.getByRole("checkbox", { name: "裏面のスワイプ操作を表示" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "裏面のスワイプ操作を表示" })).toHaveAccessibleDescription(
      "裏面の表示中に左右の学習操作を表示します"
    );
    await expect(page.getByRole("slider", { name: "最大カード数" })).toHaveValue("31");
    await expect(page.getByRole("slider", { name: "最大カード数" })).toHaveAttribute("aria-valuetext", "31枚");
    await expect(page.getByText("31", { exact: true })).toBeVisible();
  });
});
// @case PLAYWRIGHT-SETTINGS-06 settings 6 render normal
test("PLAYWRIGHT-SETTINGS-06 review guidance and version metadata", async ({ page }) => {
  await test.step("Given: Settings with review scheduling enabled", () => open(page, "app", "settings"));
  await test.step("Then: review and interval are explained", async () => {
    await expect(page.getByRole("checkbox", { name: "Respect review schedule" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Respect review schedule" })).toHaveAccessibleDescription(
      "Hide cards until their next review time"
    );
    await expect(page.getByRole("slider", { name: "Autoplay interval" })).toHaveAttribute(
      "aria-valuetext",
      "7 seconds"
    );
  });
  await test.step("When: Advanced is opened", () => page.getByText("Advanced", { exact: true }).click());
  await test.step("Then: build version and commit are available", async () => {
    await expect(page.getByText("1.2.3", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "0123456" })).toHaveAttribute(
      "href",
      "https://github.com/her0e1c1/tango/commit/0123456789abcdef0123456789abcdef01234567"
    );
    await expect(page.getByText("Main branch", { exact: true })).toHaveCount(0);
  });
});
// @case PLAYWRIGHT-SETTINGS-07 settings 7 render normal
// @when Display the settings view.
test("PLAYWRIGHT-SETTINGS-07 headings, labels and explanations remain associated", async ({ page }) => {
  await test.step("Given: Settings", () => open(page, "app", "settings"));
  await test.step("Then: each section owns its heading and hidden icons", async () => {
    for (const name of ["Language", "Appearance", "Study"]) {
      const region = page.getByRole("region", { name, exact: true });
      await expect(region).toHaveAttribute(
        "aria-labelledby",
        (await region.getByRole("heading", { name, exact: true }).getAttribute("id"))!
      );
      expect(
        await region
          .locator("svg")
          .evaluateAll((icons) => icons.every((icon) => icon.closest('[aria-hidden="true"]') !== null))
      ).toBe(true);
    }
    await expect(page.getByRole("checkbox", { name: "Dark mode" })).toHaveAccessibleDescription(
      "Use the darker Calm Focus palette"
    );
  });
});
// @case PLAYWRIGHT-SETTINGS-08 settings 8 render normal
// @when Display the settings view.
test("PLAYWRIGHT-SETTINGS-08 Japanese labels and spoken values", async ({ page }) => {
  await test.step("Given: Japanese Settings", () => open(page, "app", "settings", { locale: "ja" }));
  await test.step("Then: controls have Japanese names and units", async () => {
    await expect(page.getByRole("checkbox", { name: "裏面のスワイプ操作を表示" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "ダークモード" })).toBeVisible();
    await expect(page.getByRole("slider", { name: "最大カード数" })).toHaveAttribute("aria-valuetext", "24枚");
    await expect(page.getByRole("slider", { name: "自動再生の間隔" })).toHaveAttribute("aria-valuetext", "7秒");
  });
});
for (const locale of ["en", "ja"]) {
  // @case PLAYWRIGHT-SETTINGS-09 settings 9 interaction normal
  // @title Explain a zero card limit as all matches
  test(`PLAYWRIGHT-SETTINGS-09 maximum card boundaries ${locale}`, async ({ page }) => {
    await test.step("Given: all matching cards in Settings", () => open(page, "app", "settings-maximum", { locale }));
    const slider = page.getByRole("slider", { name: locale === "ja" ? "最大カード数" : "Maximum cards" });
    const all = locale === "ja" ? "条件に一致するすべてのカード" : "All matching cards";
    await test.step("Then: bounds and all-card guidance are exposed", async () => {
      await expect(slider).toHaveAttribute("min", "0");
      await expect(slider).toHaveAttribute("max", "100");
      await expect(slider).toHaveAccessibleDescription(
        locale === "ja" ? /0 は.*すべてのカード/ : /0 includes all cards matching tags and any active review schedule/
      );
    });
    for (const value of [0, 1, 2, 0]) {
      await test.step(`When: maximum becomes ${value}`, async () => {
        await slider.focus();
        await slider.press("Home");
        for (let i = 0; i < value; i++) await slider.press("ArrowRight");
      });
      await test.step("Then: visible and spoken counts agree", async () => {
        await expect(slider).toHaveAttribute(
          "aria-valuetext",
          value === 0 ? all : locale === "ja" ? `${value}枚` : `${value} card${value === 1 ? "" : "s"}`
        );
        await expect(page.getByText(value === 0 ? all : String(value), { exact: true })).toBeVisible();
      });
    }
  });
  for (const autoplay of [false, true])
    for (const playback of [false, true]) {
      // @case PLAYWRIGHT-SETTINGS-10 settings 10 interaction normal
      // @title Explain autoplay interval boundaries
      // @case PLAYWRIGHT-SETTINGS-16 settings 16 interaction normal
      // @title Preserve other preferences at both keyboard slider limits
      test(`PLAYWRIGHT-SETTINGS-10 PLAYWRIGHT-SETTINGS-16 interval boundaries ${locale} autoplay=${autoplay} playback=${playback}`, async ({
        page,
      }) => {
        const { initialPreferences, initialData } =
          await test.step("Given: independent autoplay and playback settings", async () => {
            await open(page, "app", "settings-interval", {
              locale,
              autoplay: String(autoplay),
              playback: String(playback),
            });
            return {
              initialPreferences: await callScenario<Preferences>(page, "app", "preferencesSnapshot"),
              initialData: await callScenario<string>(page, "app", "dataSnapshot"),
            };
          });
        const slider = page.getByRole("slider", { name: locale === "ja" ? "自動再生の間隔" : "Autoplay interval" });
        await test.step("Then: interval bounds are exposed", async () => {
          await expect(slider).toHaveAttribute("min", "0");
          await expect(slider).toHaveAttribute("max", "60");
        });
        for (const value of [0, 1, 60]) {
          await test.step(`When: interval becomes ${value}`, async () => {
            await slider.focus();
            if (value === 60) await slider.press("End");
            else {
              await slider.press("Home");
              if (value === 1) await slider.press("ArrowRight");
            }
          });
          await test.step("Then: the interval is described without changing the other preferences", async () => {
            const spoken =
              locale === "ja"
                ? value === 0
                  ? "自動送りなし（0秒）"
                  : `${value}秒`
                : value === 0
                  ? "No automatic advance (0 seconds)"
                  : `${value} second${value === 1 ? "" : "s"}`;
            const visible = locale === "ja" ? spoken : value === 0 ? "No automatic advance (0s)" : `${value}s`;
            await expect(slider).toHaveAttribute("aria-valuetext", spoken);
            expect(await callScenario<Preferences>(page, "app", "preferencesSnapshot")).toEqual({
              ...initialPreferences,
              study: { ...initialPreferences.study, cardInterval: value },
            });
            expect(await callScenario<string>(page, "app", "dataSnapshot")).toBe(initialData);
            await expect(page.getByText(visible, { exact: true })).toBeVisible();
            await expect(
              page.getByRole("checkbox", { name: locale === "ja" ? "自動再生で開始" : "Start autoplay" })
            ).toBeChecked({ checked: autoplay });
            await expect(
              page.getByRole("checkbox", {
                name: locale === "ja" ? "再生コントロールを表示" : "Show playback controls",
              })
            ).toBeChecked({ checked: playback });
          });
        }
        await test.step("Then: zero interval explains both hidden controls", async () => {
          await expect(slider).toHaveAccessibleDescription(
            locale === "ja"
              ? /0秒では自動送りを行わず、再生／一時停止ボタンと進捗スライダーを表示しません/
              : /At 0, cards do not advance automatically, and the play\/pause button and progress slider are hidden/
          );
        });
      });
    }
}

const historyTotal = (page: Page, name: "Started" | "Completed") =>
  page
    .getByRole("term")
    .filter({ hasText: new RegExp(`^${name}$`) })
    .locator("..")
    .getByRole("definition");

// @document integration/playwright/study-history Study History Playwright Integration | Check study totals, date ranges, time zones, source warnings and history updates. [AGENTS](./AGENTS.md)
// @case PLAYWRIGHT-STUDY-HISTORY-08 study-history 8 render normal
// @when Display the study history view.
test("PLAYWRIGHT-STUDY-HISTORY-08 30-day graph describes its period, scale and aggregate", async ({ page }) => {
  await test.step("Given: records inside and outside the 30-day period", () => open(page, "app", "history"));
  await test.step("Then: graph, period, scale and ten starts are displayed", async () => {
    await expect(page.getByText("Daily study counts", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "30 days", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("radiogroup", { name: /Starts and completions in the selected period/ })).toBeVisible();
    await expect(page.getByText(/Jun 2, 2026 – Jul 1, 2026/)).toBeVisible();
    await expect(page.getByText(/Scale: 0–/)).toBeAttached();
    await expect(historyTotal(page, "Started")).toHaveText("10");
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-01 study-history 1 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-01 a preset updates its period and aggregate", async ({ page }) => {
  await test.step("Given: the 30-day history", () => open(page, "app", "history"));
  await test.step("When: 7 days is selected", () => page.getByRole("button", { name: "7 days", exact: true }).click());
  await test.step("Then: dates and both aggregates follow the preset", async () => {
    await expect(page.getByRole("button", { name: "7 days", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/Jun 25, 2026 – Jul 1, 2026/)).toBeVisible();
    await expect(historyTotal(page, "Started")).toHaveText("7");
    await expect(historyTotal(page, "Completed")).toHaveText("3");
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-02 study-history 2 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-02 explicit inclusive dates update history", async ({ page }) => {
  await test.step("Given: history period presets", () => open(page, "app", "history"));
  await test.step("When: June 29–30 is applied", async () => {
    await page.getByRole("button", { name: "Custom range" }).click();
    await page.getByLabel("Start date", { exact: true }).fill("2026-06-29");
    await page.getByLabel("End date", { exact: true }).fill("2026-06-30");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
  });
  await test.step("Then: the custom selection contains both dates' records", async () => {
    await expect(page.getByText("Jun 29, 2026 – Jun 30, 2026", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Custom range" })).toHaveAttribute("aria-pressed", "true");
    await expect(historyTotal(page, "Started")).toHaveText("2");
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-09 study-history 9 render normal
// @when Display the study history view.
test("PLAYWRIGHT-STUDY-HISTORY-09 a 90-day chart explains grouped counts", async ({ page }) => {
  await test.step("Given: history across 90 days", () => open(page, "app", "history", { days: "90" }));
  await test.step("Then: seven-day grouping and eleven starts are shown", async () => {
    await expect(page.getByText("Study counts per 7 days", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "90 days", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(historyTotal(page, "Started")).toHaveText("11");
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-23 study-history 10 render normal
// @title Distinguish starts and completions from the chart background
for (const { dark, forced } of [
  { dark: false, forced: false },
  { dark: true, forced: false },
  { dark: false, forced: true },
  { dark: true, forced: true },
])
  test(`PLAYWRIGHT-STUDY-HISTORY-23 both chart series stand out from the page dark=${dark} forced colors=${forced}`, async ({
    page,
  }) => {
    const today = page.getByRole("radiogroup", { name: /Starts and completions/ }).getByTitle(/^Jul 1: /);
    await test.step("Given: today's start and completion in the chosen palette", async () => {
      // The browser picks its light or dark forced palette from the system color scheme, not from the app's theme.
      if (forced) await page.emulateMedia({ forcedColors: "active", colorScheme: dark ? "dark" : "light" });
      await open(page, "app", "history", { dark: String(dark) });
      if (dark) await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
      await expect(today).toHaveAttribute("title", "Jul 1: Started 1 / Completed 1");
    });
    const [started, completed] = await test.step("When: today's Started and Completed bars are measured", () =>
      Promise.all([markContrast(today.locator("span").first()), markContrast(today.locator("span").last())]));
    await test.step("Then: each series reaches 3:1 against the chart background", () => {
      expect(started).toBeGreaterThanOrEqual(3);
      expect(completed).toBeGreaterThanOrEqual(3);
    });
    await test.step("Then: Started stays striped and Completed stays solid", async () => {
      await expect(today.locator("span").first()).toHaveCSS("background-image", /^repeating-linear-gradient/);
      await expect(today.locator("span").last()).toHaveCSS("background-image", "none");
    });
  });
// @case PLAYWRIGHT-STUDY-HISTORY-22 study-history 14 render normal
// @when Display the study history view.
test("PLAYWRIGHT-STUDY-HISTORY-22 an anonymous phone shows the numbers and the warning first", async ({ page }) => {
  await test.step("Given: an anonymous history read from this browser on a 390x844 screen", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "app", "history", { cache: "true" });
  });
  await test.step("Then: the totals, the chart and the storage warning are all on the first screen", async () => {
    await expect(historyTotal(page, "Completed")).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("radiogroup", { name: /Starts and completions/ })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(/Saved only in this browser/)).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(/Cloud history may be incomplete/)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Keep it with an account", exact: true })).toHaveAttribute(
      "href",
      "/account"
    );
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-24 study-history 15 render normal
test("PLAYWRIGHT-STUDY-HISTORY-24 a phone shows both dates and both totals side by side", async ({ page }) => {
  const box = async (target: Locator) => (await target.boundingBox())!;
  await test.step("Given: the study history on a 375x812 screen", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, "app", "history");
  });
  await test.step("When: Custom range is opened", () => page.getByRole("button", { name: "Custom range" }).click());
  await test.step("Then: the dates share a row above a full-width Apply", async () => {
    const start = await box(page.getByLabel("Start date", { exact: true }));
    const end = await box(page.getByLabel("End date", { exact: true }));
    const apply = await box(page.getByRole("button", { name: "Apply", exact: true }));
    expect(end.y).toBe(start.y);
    expect(end.x).toBeGreaterThanOrEqual(start.x + start.width);
    expect(apply.y).toBeGreaterThanOrEqual(start.y + start.height);
    expect(apply.width).toBeCloseTo(end.x + end.width - start.x, 0);
  });
  await test.step("Then: each total shows its label and number on one row", async () => {
    for (const name of ["Started", "Completed"] as const) {
      const label = await box(historyTotal(page, name).locator("..").getByRole("term"));
      const total = await box(historyTotal(page, name));
      expect(total.x).toBeGreaterThanOrEqual(label.x + label.width);
      expect(Math.abs(total.y + total.height / 2 - (label.y + label.height / 2))).toBeLessThanOrEqual(1);
    }
  });
});
test.describe("on a touch phone", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

  // @case PLAYWRIGHT-STUDY-HISTORY-32 study-history 32 interaction normal
  test("PLAYWRIGHT-STUDY-HISTORY-32 a tap or the arrow keys show the dates and counts of a bar", async ({ page }) => {
    const chart = page.getByRole("radiogroup", { name: /Starts and completions/ });
    const readout = (text: string) => page.getByRole("figure").getByText(text, { exact: true });
    await test.step("Given: a 90-day chart grouped by week that shows its newest bar", async () => {
      await open(page, "app", "history", { days: "90" });
      await expect(readout("Jun 26 – Jul 1: Started 6 / Completed 2")).toBeVisible();
    });
    await test.step("When: the bar before it is tapped", () =>
      chart.getByTitle("Jun 19 – Jun 25: Started 4 / Completed 2", { exact: true }).tap());
    await test.step("Then: its date range and both totals replace the newest ones", async () => {
      await expect(readout("Jun 19 – Jun 25: Started 4 / Completed 2")).toBeVisible();
      await expect(readout("Jun 26 – Jul 1: Started 6 / Completed 2")).toHaveCount(0);
    });
    await test.step("When: the left arrow key is pressed on the chosen bar", () =>
      chart.getByRole("radio", { checked: true }).press("ArrowLeft"));
    await test.step("Then: the week before it is chosen and shown", async () => {
      await expect(
        chart.getByRole("radio", { name: "Jun 12 – Jun 18: Started 0 / Completed 0", exact: true })
      ).toBeChecked();
      await expect(readout("Jun 12 – Jun 18: Started 0 / Completed 0")).toBeVisible();
    });
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-03 study-history 3 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-03 expand the first thirty daily rows", async ({ page }) => {
  await test.step("Given: collapsed 90-day history", async () => {
    await open(page, "app", "history", { days: "90" });
    await expect(page.getByRole("table", { name: "Daily counts", includeHidden: true })).not.toBeVisible();
  });
  await test.step("When: daily counts are opened", () =>
    page.getByText("Show daily counts · 90 days", { exact: true }).click());
  await test.step("Then: thirty dates, counts and older navigation are shown", async () => {
    const table = page.getByRole("table", { name: "Daily counts" });
    await expect(table.getByRole("row")).toHaveCount(31);
    await expect(page.getByText("1–30 of 90 days", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Older dates" })).toBeEnabled();
    await expect(table.getByRole("row", { name: "Jul 1, 2026 1 1", exact: true })).toBeVisible();
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-29 study-history 29 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-29 a phone at 200% text can read every total and daily count", async ({ page }) => {
  const table = page.getByRole("table", { name: "Daily counts" });
  const today = table.getByRole("row", { name: "Jul 1, 2026 1 1", exact: true });
  const rightEdge = async (target: Locator) => {
    const box = (await target.boundingBox())!;
    return box.x + box.width;
  };
  await test.step("Given: the history on a 390x844 screen with the text size raised to 200%", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "app", "history");
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
  });
  await test.step("Then: each total fits in its card", async () => {
    for (const name of ["Started", "Completed"] as const) {
      const card = historyTotal(page, name).locator("..");
      await expect(card).toBeVisible();
      expect(await card.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    }
  });
  await test.step("When: daily counts are opened and Tab is pressed", async () => {
    await page.getByText("Show daily counts · 30 days", { exact: true }).click();
    await page.keyboard.press("Tab");
  });
  await test.step("Then: the table can be scrolled with the keyboard", () =>
    expect(page.getByRole("region", { name: "Daily counts", exact: true })).toBeFocused());
  await test.step("When: the table is scrolled to the right", async () => {
    await today.hover();
    await page.mouse.wheel(300, 0);
  });
  await test.step("Then: the heading and the counts of completed sessions are inside the screen", async () => {
    const heading = table.getByRole("columnheader", { name: "Completed", exact: true });
    await expect.poll(() => rightEdge(heading)).toBeLessThanOrEqual(390);
    await expect.poll(() => rightEdge(today.getByRole("cell").last())).toBeLessThanOrEqual(390);
  });
});
// @case PLAYWRIGHT-STUDY-HISTORY-04 study-history 4 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-04 daily paging retains each older date's counts", async ({ page }) => {
  await test.step("Given: the first thirty days are expanded", async () => {
    await open(page, "app", "history", { days: "90" });
    await page.getByText("Show daily counts · 90 days", { exact: true }).click();
  });
  await test.step("When: older dates are selected", () => page.getByRole("button", { name: "Older dates" }).click());
  await test.step("Then: the second page replaces the first and newer navigation is available", async () => {
    const table = page.getByRole("table", { name: "Daily counts" });
    await expect(page.getByText("31–60 of 90 days", { exact: true })).toBeVisible();
    await expect(table.getByRole("row", { name: /Jul 1, 2026/ })).toHaveCount(0);
    await expect(table.getByRole("row", { name: "Jun 1, 2026 0 0", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Newer dates" })).toBeEnabled();
  });
  const older = page.getByRole("button", { name: "Older dates" });
  const newer = page.getByRole("button", { name: "Newer dates" });
  await test.step("When: Enter on Older dates reaches the oldest page", async () => {
    await older.focus();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: Older dates is unavailable but keeps the focus on screen", async () => {
    await expect(page.getByText("61–90 of 90 days", { exact: true })).toBeVisible();
    await expect(older).toBeDisabled();
    await expect(older).toBeFocused();
    await expect(older).toBeInViewport({ ratio: 1 });
  });
  await test.step("When: Shift+Tab and Enter go one page back", async () => {
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
  });
  await test.step("Then: the middle page is shown and Newer dates is available with the focus", async () => {
    await expect(page.getByText("31–60 of 90 days", { exact: true })).toBeVisible();
    await expect(newer).toBeEnabled();
    await expect(newer).toBeFocused();
  });
  await test.step("When: Enter reaches the newest page", () => page.keyboard.press("Enter"));
  await test.step("Then: Newer dates is unavailable but keeps the focus on screen", async () => {
    await expect(page.getByText("1–30 of 90 days", { exact: true })).toBeVisible();
    await expect(newer).toBeDisabled();
    await expect(newer).toBeFocused();
    await expect(newer).toBeInViewport({ ratio: 1 });
  });
});
for (const locale of ["en", "ja"]) {
  const id = locale === "ja" ? "PLAYWRIGHT-STUDY-HISTORY-06" : "PLAYWRIGHT-STUDY-HISTORY-05";
  // @case PLAYWRIGHT-STUDY-HISTORY-05 study-history 5 render normal
  // @when Display the study history view.
  // @case PLAYWRIGHT-STUDY-HISTORY-06 study-history 6 render normal
  // @when Display the study history view.
  test(`${id} session outcomes ${locale}`, async ({ page }) => {
    await test.step("Given: completed, abandoned and unfinished history", () =>
      open(page, "app", "history", { locale }));
    await test.step("Then: outcomes are distinct and deck names are preserved", async () => {
      for (const text of locale === "ja" ? ["完了", "中止", "未完了"] : ["Completed", "Abandoned", "Unfinished"])
        await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
      await expect(page.getByRole("listitem")).toHaveCount(3);
      if (locale === "ja")
        await expect(page.getByRole("heading", { name: "Japanese verbs", exact: true })).toHaveCount(3);
    });
  });
}
// @case PLAYWRIGHT-STUDY-HISTORY-07 study-history 7 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-07 every recent session can be expanded", async ({ page }) => {
  await test.step("Given: ten recent sessions", () => open(page, "app", "history"));
  await test.step("When: all ten are requested", () =>
    page.getByRole("button", { name: "Show all 10 sessions" }).click());
  await test.step("Then: all sessions expose their deck and target-card count", async () => {
    await expect(page.getByRole("listitem")).toHaveCount(10);
    const list = page.getByRole("list", { name: "Recent study sessions" });
    await expect(page.getByRole("button", { name: "Show fewer sessions" })).toHaveAttribute("aria-expanded", "true");
    for (const item of await page.getByRole("listitem").all()) {
      await expect(item.getByRole("heading", { name: "Japanese verbs", exact: true })).toBeVisible();
      await expect(item.getByText("Target cards", { exact: true })).toBeVisible();
    }
    if (await list.count())
      await expect(page.getByRole("button", { name: "Show fewer sessions" })).toHaveAttribute(
        "aria-controls",
        (await list.getAttribute("id"))!
      );
  });
});

// @case PLAYWRIGHT-ACCOUNT-18 account 18 interaction normal
test("PLAYWRIGHT-ACCOUNT-18 pending sign-in uses the language at completion", async ({ page }) => {
  await test.step("Given: pending sign-in in English", async () => {
    await account(page, { mode: "pending" });
    await page.getByRole("button", { name: "Sign in with Google", exact: true }).click();
  });
  await test.step("When: Japanese is selected on Settings before the response", async () => {
    await page.getByRole("button", { name: "Open settings", exact: true }).click();
    await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("ja");
    await expect(page.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
    await finish(page, false);
  });
  await test.step("Then: success uses the current language", async () => {
    await expect(page.getByRole("status", { name: "トースト通知" })).toHaveText("成功: ログインしました。");
    await expect(page.getByText("ログインしました。", { exact: true })).toBeVisible();
  });
});
// @case PLAYWRIGHT-ACCOUNT-22 account 22 interaction normal
test("PLAYWRIGHT-ACCOUNT-22 visible notification retains focus and its original deadline across a language change", async ({
  page,
}) => {
  await test.step("Given: a Japanese success notification with a focused dismiss control", async () => {
    await page.clock.install();
    await account(page, { mode: "pending" });
    await page.getByRole("button", { name: "Sign in with Google", exact: true }).click();
    await page.getByRole("button", { name: "Open settings", exact: true }).click();
    await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("ja");
    await finish(page, false);
    await expect(page.getByRole("status", { name: "トースト通知" })).toHaveText("成功: ログインしました。");
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
    await page.clock.runFor(2000);
    await page.getByRole("button", { name: "通知を閉じる", exact: true }).focus();
  });
  await test.step("When: the visible notification language changes to English", () =>
    page.getByRole("combobox", { name: "言語", exact: true }).selectOption("en"));
  await test.step("Then: its text changes without duplicate, focus loss or renewed lifetime", async () => {
    const status = notify(page);
    await expect(status).toHaveText("Success: Signed in.");
    await expect(page.getByText("Signed in.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Dismiss notification", exact: true })).toBeFocused();
    await page.clock.runFor(2000);
    await expect(status).toBeEmpty();
    await expect(page.getByRole("button", { name: "Dismiss notification", exact: true })).toHaveCount(0);
    await page.clock.resume();
  });
});
for (const viewport of [
  { width: 1100, height: 900 },
  { width: 360, height: 640 },
])
  for (const dark of [false, true]) {
    // @case PLAYWRIGHT-SETTINGS-12 settings 12 interaction normal
    // @title Navigate Advanced by keyboard with and without a commit link
    for (const known of [false, true])
      test(`PLAYWRIGHT-SETTINGS-12 Advanced keyboard focus ${viewport.width}px dark=${dark} commit=${known}`, async ({
        page,
      }) => {
        const saved = await test.step("Given: closed Advanced at the chosen viewport and palette", async () => {
          await page.setViewportSize(viewport);
          await open(page, "app", "settings", { dark: String(dark), ...(!known ? { unknownCommit: "true" } : {}) });
          await expect(page.locator("details")).not.toHaveAttribute("open");
          return page.evaluate(() =>
            Object.fromEntries(
              ["tango-config", "tango-local-decks", "tango-local-cards", "tango-study"].map((key) => [
                key,
                localStorage.getItem(key),
              ])
            )
          );
        });
        const summary = page.locator("summary");
        const interval = page.getByRole("slider", { name: "Autoplay interval", exact: true });
        const ring = async () => {
          await expect(summary).toBeFocused();
          await expect(summary).toBeInViewport();
          const style = await summary.evaluate((element) => {
            const value = getComputedStyle(element);
            return {
              visible: element.matches(":focus-visible"),
              width: Number.parseFloat(value.outlineWidth),
              offset: Number.parseFloat(value.outlineOffset),
            };
          });
          expect(style.visible).toBe(true);
          expect(style.width).toBeGreaterThan(0);
          expect(style.offset + style.width).toBeLessThanOrEqual(0);
        };
        await test.step("When: Tab reaches Advanced from the interval", async () => {
          await interval.focus();
          await page.keyboard.press("Tab");
        });
        await test.step("Then: its closed focus outline is visible", ring);
        await test.step("When: Shift-Tab returns to the interval", () => page.keyboard.press("Shift+Tab"));
        await test.step("Then: the interval is focused", async () => {
          await expect(interval).toBeFocused();
        });
        await test.step("When: Tab and Enter expand Advanced", async () => {
          await page.keyboard.press("Tab");
          await expect(summary).toBeFocused();
          await page.keyboard.press("Enter");
        });
        await test.step("Then: its open focus outline and version are visible", async () => {
          await expect(page.locator("details")).toHaveAttribute("open");
          await ring();
          await expect(page.locator("details").getByText("Version", { exact: true })).toBeVisible();
        });
        await test.step("Then: a full commit link supports keyboard traversal, or unknown is shown without a link", async () => {
          if (!known) {
            await expect(page.locator("details").getByText("unknown", { exact: true })).toBeVisible();
            await expect(page.locator("details").getByRole("link")).toHaveCount(0);
            return;
          }
          const link = page.locator("details").getByRole("link");
          await expect(link).toBeVisible();
          await expect(link).toHaveAttribute("href", /\/commit\/0123456789abcdef0123456789abcdef01234567$/);
          await page.keyboard.press("Tab");
          await expect(link).toBeFocused();
          await page.keyboard.press("Shift+Tab");
          await expect(summary).toBeFocused();
        });
        for (const [key, expands] of [
          ["Enter", false],
          ["Space", true],
          ["Space", false],
          ["Space", true],
        ] as const) {
          await test.step(`When: ${key} toggles the disclosure`, () => page.keyboard.press(key));
          await test.step("Then: focus remains on the disclosure", async () => {
            await expect(summary).toBeFocused();
            if (expands) await expect(page.locator("details")).toHaveAttribute("open");
            else await expect(page.locator("details")).not.toHaveAttribute("open");
          });
        }
        await test.step("Then: the final disclosure is open without preference or data changes", async () => {
          await expect(page.locator("details")).toHaveAttribute("open");
          await expect(page.getByRole("slider", { name: "Autoplay interval" })).toHaveValue("7");
          await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("24");
          await expect(page.getByRole("checkbox", { name: "Dark mode" })).toBeChecked({ checked: dark });
          expect(
            await page.evaluate(() =>
              Object.fromEntries(
                ["tango-config", "tango-local-decks", "tango-local-cards", "tango-study"].map((key) => [
                  key,
                  localStorage.getItem(key),
                ])
              )
            )
          ).toEqual(saved);
        });
      });
  }

// @case PLAYWRIGHT-SETTINGS-18 settings 18 interaction normal
// @title Scroll only the application shell
for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
])
  test(`PLAYWRIGHT-SETTINGS-18 only the application shell scrolls at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    const shell = page.getByRole("region", { name: "Application shell" });
    await test.step("Given: Settings at the chosen viewport with content taller than the viewport", async () => {
      await page.setViewportSize(viewport);
      await open(page, "app", "settings");
      await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
      expect(await shell.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    });
    await test.step("When: the application shell scrolls to its end", () =>
      shell.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      }));
    await test.step("Then: the window has no blank scroll range and the last setting is visible", async () => {
      expect(await page.evaluate(() => document.scrollingElement!.scrollHeight)).toBe(viewport.height);
      await expect(page.getByRole("heading", { level: 2, name: "Advanced" })).toBeInViewport();
    });
  });

for (const key of ["PageDown", "Space", "ArrowDown", "End"]) {
  // @case PLAYWRIGHT-SHARED-66 shared-components 66 interaction normal
  // @title Scroll with the keyboard right after a page opens
  test(`PLAYWRIGHT-SHARED-66 ${key} scrolls right after a page opens or reloads`, async ({ page }) => {
    const shell = page.getByRole("region", { name: "Application shell" });
    const scrollTop = () => shell.evaluate((element) => element.scrollTop);
    await test.step("Given: Settings with content taller than the viewport was just opened", async () => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, "app", "settings");
      await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
      expect(await shell.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
      expect(await scrollTop()).toBe(0);
    });
    await test.step("Then: no focus ring is drawn around the page", () =>
      expect(shell).toHaveCSS("outline-style", "none"));
    await test.step("When: a scrolling key is pressed without clicking or pressing Tab first", () =>
      page.keyboard.press(key));
    await test.step("Then: the page scrolls down", () => expect.poll(scrollTop).toBeGreaterThan(0));
    await test.step("When: the page is reloaded and the same key is pressed", async () => {
      await page.reload();
      await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
      expect(await scrollTop()).toBe(0);
      await page.keyboard.press(key);
    });
    await test.step("Then: the page scrolls down again", () => expect.poll(scrollTop).toBeGreaterThan(0));
  });
}

test.describe("Japanese browser language", () => {
  test.use({ locale: "ja-JP" });
  for (const selected of ["ja", "system"]) {
    // @case PLAYWRIGHT-SETTINGS-14 settings 14 interaction normal
    // @title Apply language selection to the screen and document
    test(`PLAYWRIGHT-SETTINGS-14 ${selected} resolves Japanese and survives a real preference rehydration`, async ({
      page,
    }) => {
      await test.step("Given: explicit English Settings in a Japanese browser", async () => {
        await open(page, "app", "settings-system");
        await expect(page.getByRole("combobox", { name: "Language", exact: true })).toHaveValue("en");
      });
      await test.step("When: the language selection changes", () =>
        page.getByRole("combobox", { name: "Language", exact: true }).selectOption(selected));
      await test.step("Then: Japanese copy retains the selected preference", async () => {
        await expect(page.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
        await expect(page.getByRole("combobox", { name: "言語", exact: true })).toHaveValue(selected);
        await expect(page.locator("html")).toHaveAttribute("lang", "ja");
        await expect
          .poll(() => callScenario<Preferences>(page, "app", "preferencesSnapshot"))
          .toMatchObject({ language: selected });
      });
      await test.step("When: the browser reloads the real persisted preference store", () => page.reload());
      await test.step("Then: Japanese and the selection are restored", async () => {
        await expect(page.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
        await expect(page.getByRole("combobox", { name: "言語", exact: true })).toHaveValue(selected);
        await expect(page.locator("html")).toHaveAttribute("lang", "ja");
      });
      await test.step("When: the Deck list and Add menu are opened", async () => {
        await page.keyboard.press("t");
        await expect(page.getByRole("heading", { level: 1, name: "デッキ", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "追加", exact: true }).click();
      });
      await test.step("Then: deck creation is translated", async () => {
        await expect(page.getByRole("menuitem", { name: "デッキを作成", exact: true })).toBeVisible();
      });
    });
  }
});

// @case PLAYWRIGHT-SETTINGS-19 settings 19 render normal
// @title Distinguish fields, sliders and switches from their surroundings
for (const dark of [false, true])
  test(`PLAYWRIGHT-SETTINGS-19 control edges and the off switch thumb stand out dark=${dark}`, async ({ page }) => {
    const language = page.getByRole("combobox", { name: "Language", exact: true });
    const slider = page.getByRole("slider", { name: "Maximum cards", exact: true });
    const overlays = page.getByRole("checkbox", { name: "Show back text swipe overlays", exact: true });
    await test.step("Given: Settings in the chosen palette with the overlay switch off", async () => {
      await open(page, "app", "settings", { dark: String(dark) });
      if (dark) await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
      await expect(overlays).not.toBeChecked();
    });
    const [select, sliderTrack, track] =
      await test.step("When: the Language select, the Maximum cards slider track and the off switch track are measured", () =>
        Promise.all([
          controlContrast(language),
          controlContrast(slider.locator("xpath=preceding-sibling::span")),
          controlContrast(overlays.locator("xpath=following-sibling::span")),
        ]));
    await test.step("Then: each edge and the thumb reach 3:1 against what is behind them", () => {
      expect(select.edge).toBeGreaterThanOrEqual(3);
      expect(sliderTrack.edge).toBeGreaterThanOrEqual(3);
      expect(track.edge).toBeGreaterThanOrEqual(3);
      expect(track.thumb).toBeGreaterThanOrEqual(3);
    });
  });

for (const linked of [true, false]) {
  // @case PLAYWRIGHT-ACCOUNT-17 account 17 interaction normal
  // @title Show Google linking and sign-out identity changes
  test(`PLAYWRIGHT-ACCOUNT-17 ${linked ? "sign-out creates a new anonymous identity" : "linking Google preserves the anonymous UID"}`, async ({
    page,
  }) => {
    const uid = linked ? "new-anonymous" : "anonymous-user";
    await test.step("Given: Account shows the previous UID and a successful provider is available", async () => {
      await account(page, { linked: String(linked) });
      await expect(page.getByText(linked ? "linked-user" : "anonymous-user", { exact: true })).toBeVisible();
    });
    await test.step("When: the provider succeeds and delivers the resulting identity", async () => {
      await page.getByRole("button", { name: operation(linked), exact: true }).click();
      await callScenario(page, "app", "receiveIdentity", { uid, linked: !linked });
    });
    await test.step("Then: success, the resulting UID, account type and next available action agree", async () => {
      await expect(notify(page)).toContainText(success(linked));
      await expect(page.getByText(uid, { exact: true })).toBeVisible();
      await expect(
        page.getByText(linked ? "Anonymous account" : "Signed in with Google", { exact: true })
      ).toBeVisible();
      await expect(page.getByRole("button", { name: operation(!linked), exact: true })).toBeEnabled();
    });
  });
}
for (const early of [false, true]) {
  // @case PLAYWRIGHT-ACCOUNT-20 account 20 interaction error
  // @title Keep the original error deadline during sign-in retry
  test(`PLAYWRIGHT-ACCOUNT-20 retry succeeds ${early ? "before" : "after"} the sign-in error deadline`, async ({
    page,
  }) => {
    const button = page.getByRole("button", { name: operation(false), exact: true });
    await test.step("Given: a failed sign-in with a four-second notification and a deferred retry", async () => {
      await page.clock.install();
      await account(page, { mode: "delayed-retry" });
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
      await button.click();
      await expect(page.getByText(failure(false), { exact: true })).toBeVisible();
      await page.clock.runFor(2000);
    });
    await test.step("When: sign-in is retried before the original deadline", () => button.click());
    await test.step("Then: the error remains while the second attempt is pending", async () => {
      await expect(button).toBeDisabled();
      await expect(page.getByText(failure(false), { exact: true })).toBeVisible();
    });
    if (!early) {
      await test.step("When: for the late-success variant, the original four seconds elapse before success", () =>
        page.clock.runFor(2050));
      await test.step("Then: for the late-success variant, the error expires while sign-in remains pending", async () => {
        await expect(page.getByRole("alert")).toHaveCount(0);
        await expect(button).toBeDisabled();
      });
    }
    await test.step("When: the deferred success arrives", () => finish(page, false));
    await test.step("Then: only the success notification is shown", async () => {
      await expect(notify(page)).toHaveText("Success: Signed in.");
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
  });
}
// @case PLAYWRIGHT-ACCOUNT-21 account 21 interaction error
test("PLAYWRIGHT-ACCOUNT-21 refused sign-out keeps the linked account editable", async ({ page }) => {
  const button = page.getByRole("button", { name: operation(true), exact: true });
  await test.step("Given: unsynced changes block sign-out for the linked account", () =>
    account(page, { linked: "true", mode: "failure" }));
  await test.step("When: the user tries to sign out", () => button.click());
  await test.step("Then: Account identifies the same user, explains how to sync and allows a retry", async () => {
    await expect(page.getByText("linked-user", { exact: true })).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("Check your connection, let any changes sync, and try again.");
    await expect(button).toBeEnabled();
    await expect(button).not.toHaveAttribute("aria-busy", "true");
  });
});
for (const failed of [false, true]) {
  for (const timing of ["checking", "after", ...(failed ? ["check", "deck", "owner", "retry"] : [])]) {
    for (const home of [true, false]) {
      const id = failed ? "PLAYWRIGHT-CARD-EDIT-13" : "PLAYWRIGHT-CARD-EDIT-11";
      // @document integration/playwright/card-edit Card Edit Playwright Integration | Check editing, preview, keyboard use and delayed save results when leaving the editor. [AGENTS](./AGENTS.md)
      // @case PLAYWRIGHT-CARD-EDIT-11 card-edit 32 interaction normal
      // @title Announce success once after a refused sign-out
      // @case PLAYWRIGHT-CARD-EDIT-13 card-edit 34 interaction error
      // @title Defer card errors until the current owner returns and discard stale failures
      test(`${id} card save ${failed ? "failure" : "success"} during cancelled sign-out (${timing}, ${home ? "Home" : "Account"})`, async ({
        page,
      }) => {
        const error = page.getByText("Unable to save changes. Try again.", { exact: true });
        const successNotice = page.getByText("Updated card “Saved content”.", { exact: true });
        const stale = ["deck", "owner", "retry"].includes(timing);
        await test.step("Given: a pending edit and a sign-out request from Account", async () => {
          await account(page, { mode: "concurrent", save: failed ? "failure" : "success" });
          await callScenario(page, "app", "beginCardSave");
          await page.getByRole("button", { name: operation(true), exact: true }).click();
          if (home) await page.keyboard.press("t");
        });
        await test.step("When: authentication is checked and the save response arrives before or after refusal", async () => {
          await callScenario(page, "app", "checking");
          if (timing !== "after") await callScenario(page, "app", "completeWrite");
          if (stale || timing === "check") await callScenario(page, "app", "interruptSave", timing);
        });
        await test.step("Then: no card notification appears during the check", async () => {
          await expect(page.getByText("Starting Tango…", { exact: true })).toBeVisible();
          await expect(error).toBeHidden();
          await expect(successNotice).toBeHidden();
        });
        await test.step("When: the owner returns, including any later write response or restored deck", async () => {
          await finish(page, true);
          if (timing === "after") await callScenario(page, "app", "completeWrite");
          if (timing === "deck") await callScenario(page, "app", "restoreDeck");
        });
        await test.step("Then: the current page shows the result once unless a different owner, removed deck or newer save invalidated it", async () => {
          await expect(
            page.getByRole("heading", { name: home ? "Decks" : "Account", level: 1, exact: true })
          ).toBeVisible();
          if (timing !== "owner")
            await expect(page.getByText(/^Unable to sign out\. Check your connection/)).toBeVisible();
          await expect(error).toHaveCount(failed && !stale ? 1 : 0);
          await expect(successNotice).toHaveCount(failed ? 0 : 1);
        });
      });
    }
  }
}
