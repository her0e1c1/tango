import type { Page } from "@playwright/test";
import { test, expect, open, callScenario } from "./fixtures";

const reload = (page: Page) => page.getByRole("button", { name: "Reload", exact: true });
const clear = (page: Page) => page.getByRole("button", { name: "Clear local data and reload" });
// The test server sends the application as hundreds of modules. Like `open`, wait for them without an assertion's time limit.
const waitForApplication = (page: Page, message = "Preparing your decks and study progress.") =>
  page.getByText(message).waitFor();

function expectStartupError(errors: string[], reason: string) {
  // React logs the caught render error and its component stack together.
  expect(errors).toEqual([expect.stringContaining(reason)]);
  errors.shift();
}

async function prepareLocalDataReset(page: Page, failLoading = false) {
  const loading = Promise.withResolvers<void>();
  await open(page, "recovery", "storage");
  await expect(page.getByRole("alert")).toContainText("signs you out, resets settings");
  await expect(page.getByRole("alert")).toContainText("unsynced changes. Anonymous data cannot be recovered");
  await page.addInitScript(() => {
    const deletion = Promise.withResolvers<IDBDatabaseInfo[]>();
    indexedDB.databases = () => deletion.promise;
    window.addEventListener("finish-reset", (event) => {
      if ((event as CustomEvent<boolean>).detail) deletion.reject(new Error("Deletion blocked"));
      else deletion.resolve([]);
    });
  });
  await page.route("**/firebase.ts*", async (route) => {
    await loading.promise;
    if (failLoading) {
      await route.fulfill({ contentType: "text/javascript", body: 'throw new Error("Boot after reset failed")' });
    } else {
      await route.continue();
    }
  });
  return loading;
}

async function clearLocalData(page: Page) {
  await Promise.all([page.waitForEvent("load"), clear(page).click()]);
}

async function expectStartupPending(page: Page) {
  await expect(page.getByRole("status")).toHaveText("Starting Tango…");
  await expect(page.getByRole("button")).toHaveCount(0);
}

for (const locale of ["en-US", "ja-JP"]) {
  // @case PLAYWRIGHT-APPLICATION-05 application 5 render error
  // @title Show startup recovery in English before saved language is available
  // @case PLAYWRIGHT-APPLICATION-03 application 3 interaction error
  // @title Explain manual cleanup and data loss after startup failure
  test(`PLAYWRIGHT-APPLICATION-05 PLAYWRIGHT-APPLICATION-03 startup failures offer English recovery before preferences load in ${locale}`, async ({
    page,
    browserErrors,
  }) => {
    await test.step("Given: application loading fails before saved preferences are available", async () => {
      await page.addInitScript((language) => {
        Object.defineProperty(navigator, "language", { value: language });
        if (!sessionStorage.getItem("seeded")) {
          sessionStorage.setItem("seeded", "yes");
          localStorage.setItem("untouched", "data");
        }
      }, locale);
      await page.route("**/firebase.ts*", (route) =>
        route.fulfill({ contentType: "text/javascript", body: 'throw new Error("Startup unavailable")' })
      );
    });
    await test.step("When: the application starts", () => page.goto("/?startup"));
    for (const attempt of ["initial", "retry"]) {
      if (attempt === "retry") {
        await test.step("When: on the retry attempt, reload is selected", async () => {
          await Promise.all([page.waitForEvent("load"), reload(page).click()]);
        });
      }
      await test.step("Then: the initial and retry failures explain manual deletion and data loss in English without changing saved data", async () => {
        const alert = page.getByRole("alert");
        await expect(alert).toContainText("Something went wrong");
        await expect(alert).toContainText("delete Tango's site data in your browser's site settings");
        await expect(alert).toContainText("Anonymous data cannot be recovered");
        await expect(alert).toContainText("Startup unavailable");
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
        await expect(clear(page)).toHaveCount(0);
        await expect(reload(page)).toBeVisible();
        expect(await page.evaluate(() => localStorage.getItem("untouched"))).toBe("data");
        expectStartupError(browserErrors, "Startup unavailable");
      });
    }
  });
}

for (const locale of ["en-US", "ja-JP"]) {
  // @case PLAYWRIGHT-APPLICATION-11 application 11 interaction error
  // @title Explain how to start when the browser blocks site data
  test(`PLAYWRIGHT-APPLICATION-11 blocked site data asks to allow saving in ${locale}`, async ({
    page,
    browserErrors,
  }) => {
    const japanese = locale === "ja-JP";
    const startingMessage = japanese
      ? "デッキと学習の進捗を準備しています。"
      : "Preparing your decks and study progress.";
    await test.step("Given: the browser does not allow this site to save data", () =>
      page.addInitScript((language) => {
        Object.defineProperty(navigator, "language", { value: language });
        // The window name survives a reload without storage, so the test can lift the block later.
        if (window.name === "site data allowed") return;
        for (const storage of ["localStorage", "sessionStorage"]) {
          Object.defineProperty(window, storage, {
            get: () => {
              throw new DOMException("Access is denied for this document.", "SecurityError");
            },
          });
        }
      }, locale));
    await test.step("When: the application starts", () => page.goto("/?startup"));
    await test.step("Then: recovery asks to allow saving and reload in the browser's language, without suggesting deletion or showing the browser's message", async () => {
      const alert = page.getByRole("alert");
      await expect(alert).toContainText(
        japanese ? "このブラウザにデータを保存できません" : "Tango can't save data in this browser"
      );
      await expect(alert).toContainText(
        japanese
          ? "ブラウザのサイト設定でデータの保存を許可してから、再読み込みしてください。"
          : "Allow this site to save data in your browser's site settings, then reload."
      );
      await expect(alert).not.toContainText(/delete|削除|Access is denied/);
      await expect(page.locator("html")).toHaveAttribute("lang", japanese ? "ja" : "en");
      await expect(page.getByRole("button")).toHaveCount(1);
      expectStartupError(browserErrors, "The above error occurred");
    });
    await test.step("When: saving is allowed and reload is selected", async () => {
      await page.evaluate(() => {
        window.name = "site data allowed";
      });
      await Promise.all([
        page.waitForEvent("load"),
        page.getByRole("button", { name: japanese ? "再読み込み" : "Reload", exact: true }).click(),
      ]);
      await waitForApplication(page, startingMessage);
    });
    await test.step("Then: the application starts as usual", async () => {
      await expect(page.getByText(startingMessage)).toBeVisible();
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
  });
}

for (const locale of ["ja", "en"]) {
  // @case PLAYWRIGHT-APPLICATION-73 application 72 interaction error
  // @title Ask to free up space when the browser storage is full at startup
  test(`PLAYWRIGHT-APPLICATION-73 a full browser storage at startup asks to free up space in ${locale}`, async ({
    page,
  }) => {
    const japanese = locale === "ja";
    const starting = page.getByText(
      japanese ? "デッキと学習の進捗を準備しています。" : "Preparing your decks and study progress."
    );
    await test.step("Given: the Account route is waiting for the saved data", async () => {
      await open(page, "recovery", "waiting", { locale });
      await expect(starting).toBeVisible();
    });
    await test.step("When: the browser has no space left to save the cards", () =>
      callScenario(page, "recovery", "storageFull"));
    await test.step("Then: one localized explanation names the browser storage and how to continue, and both recovery actions are offered", async () => {
      const alert = page.getByRole("alert");
      await expect(alert).toContainText(japanese ? "Tango を起動できません" : "Unable to start Tango");
      await expect(alert).toContainText(
        japanese
          ? "ブラウザの保存領域が足りません。端末の空き容量を増やしてから再読み込みすると、保存済みのデータで再開できます。"
          : "Your browser is out of storage space. Free up space on this device, then reload to continue with your saved data."
      );
      await expect(alert).not.toContainText(
        japanese
          ? "認証または保存データを初期化できませんでした"
          : "Authentication or saved data could not be initialized"
      );
      await expect(
        page.getByRole("button", {
          name: japanese ? "ローカルデータを削除して再読み込み" : "Clear local data and reload",
          exact: true,
        })
      ).toBeEnabled();
    });
    await test.step("When: space is freed and reload is selected", async () => {
      await Promise.all([
        page.waitForEvent("load"),
        page.getByRole("button", { name: japanese ? "再読み込み" : "Reload", exact: true }).click(),
      ]);
      // Like `waitForApplication`, wait for the whole application without an assertion's time limit.
      await starting.waitFor();
    });
    await test.step("Then: the Account route starts again without clearing data", async () => {
      await expect(page).toHaveURL(/\/account$/);
      await expect(starting).toBeVisible();
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(await page.evaluate(() => sessionStorage.getItem("tango-clear-local-data"))).toBeNull();
    });
  });
}

// @case PLAYWRIGHT-APPLICATION-04 application 4 interaction error
test("PLAYWRIGHT-APPLICATION-04 local data reset and startup: ready", async ({ page }) => {
  const loading =
    await test.step("Given: storage initialization failed and recovery warns about losing unsynced and anonymous data", () =>
      prepareLocalDataReset(page));
  await test.step("When: clear local data is selected", () => clearLocalData(page));
  await test.step("Then: only the startup status is available during deletion", () => expectStartupPending(page));
  await test.step("When: the deletion response arrives", () =>
    page.evaluate((fail) => window.dispatchEvent(new CustomEvent("finish-reset", { detail: fail })), false));
  await test.step("Then: the startup status remains while the application loads", async () => {
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("tango-clear-local-data"))).toBeNull();
    await expectStartupPending(page);
  });
  await test.step("When: application loading completes", async () => {
    loading.resolve();
    await waitForApplication(page);
  });
  await test.step("Then: successful application loading restores Account after authentication", async () => {
    await expect(page.getByText("Preparing your decks and study progress.")).toBeVisible();
    await callScenario(page, "app", "authenticate");
    await expect(page.getByRole("heading", { name: "Account", exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-APPLICATION-07 application 7 interaction error
test("PLAYWRIGHT-APPLICATION-07 local data reset and startup: deletion failure", async ({ page, browserErrors }) => {
  await test.step("Given: storage initialization failed and recovery warns about losing unsynced and anonymous data", () =>
    prepareLocalDataReset(page));
  await test.step("When: clear local data is selected", () => clearLocalData(page));
  await test.step("Then: only the startup status is available during deletion", () => expectStartupPending(page));
  await test.step("When: the deletion response arrives", () =>
    page.evaluate((fail) => window.dispatchEvent(new CustomEvent("finish-reset", { detail: fail })), true));
  await test.step("Then: closing other tabs and retrying is offered without starting the application", async () => {
    await expect(page.getByRole("alert")).toContainText("Close other Tango tabs or windows and try again");
    await expect(clear(page)).toBeEnabled();
    expectStartupError(browserErrors, "Deletion blocked");
  });
});

// @case PLAYWRIGHT-APPLICATION-08 application 8 interaction error
test("PLAYWRIGHT-APPLICATION-08 local data reset and startup: loading failure", async ({ page, browserErrors }) => {
  const loading =
    await test.step("Given: storage initialization failed and recovery warns about losing unsynced and anonymous data", () =>
      prepareLocalDataReset(page, true));
  await test.step("When: clear local data is selected", () => clearLocalData(page));
  await test.step("Then: only the startup status is available during deletion", () => expectStartupPending(page));
  await test.step("When: the deletion response arrives", () =>
    page.evaluate((fail) => window.dispatchEvent(new CustomEvent("finish-reset", { detail: fail })), false));
  await test.step("Then: the startup status remains while the application loads", async () => {
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("tango-clear-local-data"))).toBeNull();
    await expectStartupPending(page);
  });
  await test.step("When: application loading completes", async () => {
    loading.resolve();
  });
  await test.step("Then: failed application loading returns to recovery with its original reason", async () => {
    await expect(page.getByRole("alert")).toContainText("Boot after reset failed");
    await expect(reload(page)).toBeVisible();
    expectStartupError(browserErrors, "Boot after reset failed");
  });
});

for (const locale of ["ja", "en"]) {
  // @case PLAYWRIGHT-APPLICATION-09 application 9 interaction error
  // @title Describe initial authentication failure in the current language
  test(`PLAYWRIGHT-APPLICATION-09 initial authentication failure uses the selected language ${locale}`, async ({
    page,
  }) => {
    await test.step("Given: the Account route is waiting for its first identity", async () => {
      await open(page, "recovery", "waiting", { locale });
      await expect(
        page.getByText(
          locale === "ja" ? "デッキと学習の進捗を準備しています。" : "Preparing your decks and study progress."
        )
      ).toBeVisible();
    });
    await test.step("When: anonymous sign-in fails", () => callScenario(page, "recovery", "authError"));
    await test.step("Then: one localized explanation and the original reason appear before Account loads", async () => {
      const alert = page.getByRole("alert");
      await expect(alert).toContainText(locale === "ja" ? "Tango を起動できません" : "Unable to start Tango");
      await expect(alert).toContainText(
        locale === "ja"
          ? "認証または保存データを初期化できませんでした"
          : "Authentication or saved data could not be initialized"
      );
      await expect(alert).toContainText("Identity refused");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    });
    await test.step("When: on the retry attempt, reload is selected", async () => {
      await Promise.all([
        page.waitForEvent("load"),
        page.getByRole("button", { name: locale === "ja" ? "再読み込み" : "Reload", exact: true }).click(),
      ]);
    });
    await test.step("Then: the Account route restarts without duplicate recovery controls", async () => {
      await expect(page).toHaveURL(/\/account$/);
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
  });
}
for (const locale of ["ja", "en"]) {
  // @case PLAYWRIGHT-APPLICATION-72 application 12 interaction error
  // @title Ask to check the connection when startup cannot reach the server
  test(`PLAYWRIGHT-APPLICATION-72 a failed connection at startup asks to check it in ${locale}`, async ({ page }) => {
    const japanese = locale === "ja";
    const starting = page.getByText(
      japanese ? "デッキと学習の進捗を準備しています。" : "Preparing your decks and study progress."
    );
    await test.step("Given: the Account route is waiting for its first identity", async () => {
      await open(page, "recovery", "waiting", { locale });
      await expect(starting).toBeVisible();
    });
    await test.step("When: anonymous sign-in cannot reach the server", () =>
      callScenario(page, "recovery", "networkError"));
    await test.step("Then: one localized explanation asks to check the connection and reload, without suggesting deletion or showing the original error", async () => {
      const alert = page.getByRole("alert");
      await expect(alert).toContainText(japanese ? "Tango を起動できません" : "Unable to start Tango");
      await expect(alert).toContainText(
        japanese
          ? "サーバーに接続できませんでした。インターネット接続を確認してから、再読み込みしてください。"
          : "Tango couldn't connect to the server. Check your internet connection, then reload."
      );
      await expect(alert).not.toContainText(/delete|削除|Firebase/);
      await expect(page.getByRole("button")).toHaveCount(1);
    });
    await test.step("When: the connection returns and reload is selected", async () => {
      await Promise.all([
        page.waitForEvent("load"),
        page.getByRole("button", { name: japanese ? "再読み込み" : "Reload", exact: true }).click(),
      ]);
      // Like `waitForApplication`, wait for the whole application without an assertion's time limit.
      await starting.waitFor();
    });
    await test.step("Then: the Account route starts again", async () => {
      await expect(page).toHaveURL(/\/account$/);
      await expect(starting).toBeVisible();
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
  });
}
for (const reason of ["render", "route", "authentication"]) {
  // @case PLAYWRIGHT-APPLICATION-01 application 1 interaction error
  // @title Report the original error in the current language
  test(`PLAYWRIGHT-APPLICATION-01 Japanese recovery after a ${reason} failure`, async ({ page, browserErrors }) => {
    await test.step("Given: Settings is open in Japanese", async () => {
      await open(page, "recovery", "settings", { locale: "ja" });
      await expect(page.getByRole("heading", { name: "設定", exact: true })).toBeVisible();
    });
    await test.step("When: a temporary failure interrupts the page", () =>
      callScenario(page, "recovery", "interrupt", reason));
    await test.step("Then: the Japanese recovery screen retains the reason and offers only Reload", async () => {
      const alert = page.getByRole("alert");
      await expect(alert).toContainText("再読み込み");
      await expect(alert).toContainText("Identity refused");
      await expect(page.locator("html")).toHaveAttribute("lang", "ja");
      await expect(page.getByRole("button")).toHaveCount(1);
      if (reason === "render") expectStartupError(browserErrors, "Identity refused");
    });
    await test.step("When: the user reloads", async () => {
      await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "再読み込み" }).click()]);
    });
    await test.step("Then: the same URL and saved settings are retained", async () => {
      await expect(page).toHaveURL(reason === "route" ? /\/failure$/ : /\/settings$/);
      if (reason === "route") await expect(page.getByRole("alert")).toContainText("Identity refused");
      else await expect(page.getByRole("heading", { name: "設定", exact: true })).toBeVisible();
    });
  });
}

test("PLAYWRIGHT-APPLICATION-06 a handled sign-in failure stays on Account", async ({ page }) => {
  await test.step("Given: Account can report a sign-in error", () => open(page, "recovery", "account"));
  await test.step("When: sign-in is declined", () => page.getByRole("button", { name: "Sign in with Google" }).click());
  await test.step("Then: local feedback and a retry remain available", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to sign in.");
    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
    await expect(reload(page)).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-APPLICATION-10 application 10 interaction error
test("PLAYWRIGHT-APPLICATION-10 the reason on the recovery screen can be selected for copying", async ({ page }) => {
  const selection = () => page.evaluate(() => String(getSelection()));
  const reason = page.getByRole("alert").getByText("Identity refused");
  await test.step("Given: an authentication failure interrupted Settings", async () => {
    await open(page, "recovery", "settings");
    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
    await callScenario(page, "recovery", "interrupt", "authentication");
    await expect(reason).toBeVisible();
  });
  await test.step("When: the explanation is triple-clicked", () => reason.click({ clickCount: 3 }));
  await test.step("Then: the selection holds the reason", async () => {
    await expect.poll(selection).toContain("Identity refused");
  });
  await test.step("When: the selection is cleared and everything is selected", async () => {
    await page.evaluate(() => getSelection()?.removeAllRanges());
    await page.keyboard.press("ControlOrMeta+a");
  });
  await test.step("Then: the selection holds the reason again", async () => {
    await expect.poll(selection).toContain("Identity refused");
  });
});
