import { createAnonymousDeck, startAnonymousStudy } from "./utils/ui-helpers";
import type { Page } from "@playwright/test";
import {
  collectBrowserErrors,
  documentId,
  expect,
  listDocuments,
  requireDocument,
  setDocument,
  test,
} from "./utils/fixtures";
import { installApplicationCacheForOfflineReload } from "./utils/offline-cache";
import { allowOfflineDiagnostics } from "./utils/offline";
import { readProgress, readSession } from "./utils/study-helpers";

const accountUid = async (page: Page) => {
  const value = await page.getByText("User ID", { exact: true }).locator("xpath=parent::*").locator("dd").textContent();
  if (value == null || value.trim() === "") throw new Error("Account User ID is unavailable");
  return value.trim();
};

const failOnUnavailableGoogleScript = (page: Page) =>
  new Promise<never>((_resolve, reject) => {
    page.on("requestfailed", (request) => {
      if (!request.url().startsWith("https://apis.google.com/js/api.js")) return;
      reject(
        new Error(
          `The Google popup needs https://apis.google.com/js/api.js, which the browser could not load: ${request.failure()?.errorText ?? "unknown error"}`
        )
      );
    });
  });

const openGooglePopup = async (page: Page) => {
  // The emulator's identity flow is self-contained; remote styles and Material Components only decorate it and
  // must not exhaust a test's timeout before the inline form behavior can initialize.
  await Promise.all([
    page.context().route("https://unpkg.com/**", (route) =>
      route.fulfill({
        body: "",
        contentType: route.request().url().endsWith(".js") ? "text/javascript" : "text/css",
      })
    ),
    page
      .context()
      .route("https://fonts.googleapis.com/**", (route) => route.fulfill({ body: "", contentType: "text/css" })),
  ]);
  const [popup] = await Promise.all([
    // The Firebase SDK loads this script before it opens even the emulator's local popup.
    Promise.race([page.waitForEvent("popup"), failOnUnavailableGoogleScript(page)]),
    page.getByRole("button", { name: "Sign in with Google", exact: true }).click(),
  ]);
  await popup.waitForFunction(() => typeof Reflect.get(window, "validateForm") === "function");
  return popup;
};

const completeGooglePopup = async (page: Page, namespace: string, openedPopup?: Page) => {
  const popup = openedPopup ?? (await openGooglePopup(page));
  await popup.getByRole("button", { name: "Add new account" }).click();
  await popup.locator("#email-input").fill(`${namespace}@example.test`);
  await popup.locator("#display-name-input").fill(`E2E ${namespace}`);
  await Promise.all([
    popup.waitForEvent("close"),
    popup.getByRole("button", { name: /Sign in with Google\.com/ }).click(),
  ]);
};

const closeGooglePopup = async (page: Page) => {
  const popup = await openGooglePopup(page);
  await expect(popup.getByRole("button", { name: "Add new account" })).toBeVisible();
  await popup.close();
};

// @document e2e/account Account E2E | Check Google linking, cancellation, sign-out and account isolation while keeping the correct decks and study progress.
// @case ACCOUNT-08 account 5 batch normal study-session-start-local
test("ACCOUNT-08 retains anonymous learning results after Google linking and synchronization", async ({
  baseURL,
  browser,
  fixture,
  page,
  namespace,
}) => {
  const { local, rated, uid } =
    await test.step("Given: An anonymous account has answered one Card and can see its saved memory", async () => {
      await fixture.apply(page, { auth: false });
      const local = await createAnonymousDeck(page);
      const front = await startAnonymousStudy(page, local.deck.id);
      const rated = front === local.first.frontText ? local.first : local.second;
      const next = rated === local.first ? local.second : local.first;
      await page.getByRole("button", { name: "Swipe right: Good" }).click();
      await expect(page.getByText(next.frontText, { exact: true })).toBeVisible();
      await page.goto(`/card/${rated.id}`);
      await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
      await page.goto("/account");
      const uid = await accountUid(page);
      return { local, rated, uid };
    });
  await test.step("When: Link a new Google account and reload", async () => {
    await completeGooglePopup(page, namespace.uid);
    await expect(page.getByText("Signed in with Google", { exact: true })).toBeVisible();
    await page.reload();
  });
  await test.step("Then: The same account keeps its learning result and syncs it once", async () => {
    expect(await accountUid(page)).toBe(uid);
    await expect.poll(() => readProgress(rated.id)).toEqual({ reps: 1 });
    await expect
      .poll(
        async () =>
          (await listDocuments("studyAnswer")).filter(
            ({ fields }) => fields.uid?.stringValue === uid && fields.cardId?.stringValue === rated.id
          ).length
      )
      .toBe(1);
    await page.goto(`/card/${rated.id}`);
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
  });
  const verification = await test.step("When: Open the linked account in an independent browser", async () => {
    const otherContext = await browser.newContext();
    const errors = collectBrowserErrors(otherContext, baseURL);
    const otherPage = await otherContext.newPage();
    await fixture.remapUsers({ "user-1": uid }).seedPage(otherPage, { auth: { linked: true } });
    await otherPage.goto(`/card/${rated.id}`);
    return { context: otherContext, page: otherPage, errors };
  });
  try {
    await test.step("Then: The synchronized Card and its memory are available to the linked identity", async () => {
      await expect(
        verification.page.getByRole("region", { name: "Card answer" }).getByText(rated.backText, { exact: true })
      ).toBeVisible();
      await expect(verification.page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
      expect((await requireDocument("card", rated.id)).fields.deckId?.stringValue).toBe(local.deck.id);
      await verification.errors.assert();
    });
  } finally {
    await verification.context.close();
  }
});

// @case ACCOUNT-10 account 6 batch normal study-session-start-local
test("ACCOUNT-10 shows only the existing Google account's data when anonymous linking switches identity", async ({
  browserErrors,
  fixture,
  page,
  namespace,
}) => {
  const { local, existingUid, remoteDeck, email } =
    await test.step("Given: An anonymous browser and a different existing Google account own distinct Decks", async () => {
      const email = `${namespace.uid}@example.test`;
      const response = await page.request.post(
        "http://auth.app.test:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=e2e-api-key",
        {
          data: {
            requestUri: "http://app.test:4173",
            returnSecureToken: true,
            postBody: new URLSearchParams({
              providerId: "google.com",
              id_token: JSON.stringify({
                sub: namespace.id("google-subject"),
                email,
                email_verified: true,
                name: "Existing Google user",
              }),
            }).toString(),
          },
        }
      );
      expect(response.ok()).toBe(true);
      const existing = (await response.json()) as { localId: string };
      const existingUid = existing.localId;
      const remoteDeck = { id: namespace.id("existing-deck"), name: "Existing account deck" };
      await setDocument("deck", remoteDeck.id, {
        uid: existingUid,
        name: remoteDeck.name,
        isPublic: false,
        studyFilter: { selectedTags: [], tagAndFilter: false },
        category: "",
        convertToBr: false,
        deletedAt: null,
        createdAt: 0,
        updatedAt: new Date(),
      });
      await setDocument("card", namespace.id("existing-card"), {
        uid: existingUid,
        deckId: remoteDeck.id,
        frontText: "Existing account Card",
        backText: "Existing account answer",
        tags: [],
        uniqueKey: "existing-card",
        fsrs: null,
        deletedAt: null,
        createdAt: 0,
        updatedAt: new Date(),
      });
      await fixture.apply(page, { auth: false });
      const local = await createAnonymousDeck(page);
      await page.goto("/account");
      expect(await accountUid(page)).not.toBe(existingUid);
      browserErrors.allow(/console error: Failed to load resource: .*400.*accounts:signInWithIdp/iu);
      return { local, existingUid, remoteDeck, email };
    });
  await test.step("When: Choose the existing Google identity in the sign-in popup", async () => {
    const popup = await openGooglePopup(page);
    await Promise.all([
      popup.waitForEvent("close"),
      popup.locator(".js-reuse-account").filter({ hasText: email }).click(),
    ]);
  });
  await test.step("Then: The existing identity owns the displayed data and anonymous data is not transferred", async () => {
    await expect(page.getByText("Signed in with Google", { exact: true })).toBeVisible();
    expect(await accountUid(page)).toBe(existingUid);
    await page.goto("/");
    await expect(page.getByRole("button", { name: `Open cards in ${remoteDeck.name}`, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: `Open cards in ${local.deck.name}`, exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: `Open cards in ${remoteDeck.name}`, exact: true }).click();
    await expect(page.getByRole("button", { name: "View Existing account Card", exact: true })).toBeVisible();
    await page.goto(`/deck/${local.deck.id}`);
    await expect(page.getByRole("heading", { name: "Deck not found", exact: true })).toBeVisible();
    expect(
      (await listDocuments("deck"))
        .filter(({ fields }) => fields.uid?.stringValue === existingUid)
        .map(({ fields }) => fields.name?.stringValue)
    ).toEqual([remoteDeck.name]);
  });
});

// @case ACCOUNT-11 account 7 batch normal study-session-start-local
test("ACCOUNT-11 keeps anonymous Cards available after cancelling Google sign-in", async ({ fixture, page }) => {
  const local =
    await test.step("Given: An anonymous account owns a Deck and Cards before starting Google sign-in", async () => {
      await fixture.apply(page, { auth: false });
      const local = await createAnonymousDeck(page);
      await page.goto("/account");
      return local;
    });
  await test.step("When: Cancel Google sign-in by closing its popup", async () => {
    await closeGooglePopup(page);
  });
  await test.step("Then: Sign-in becomes available without an error and the anonymous Cards survive reload", async () => {
    await expect(page.getByRole("button", { name: "Sign in with Google", exact: true })).toBeEnabled({
      timeout: 12_000,
    });
    await expect(page.getByRole("alert")).toHaveCount(0, { timeout: 1_000 });
    await expect(page.getByText("Anonymous account", { exact: true })).toBeVisible();
    await page.goto(`/deck/${local.deck.id}`);
    await page.reload();
    for (const card of local.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}`, exact: true })).toBeVisible();
  });
});

// @case ACCOUNT-12 account 13 batch error study-session-start-local
test("ACCOUNT-12 keeps anonymous Cards available when Google sign-in fails", async ({
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const local =
    await test.step("Given: An anonymous account owns Cards and Google sign-in cannot reach the network", async () => {
      await fixture.apply(page, { auth: false });
      const local = await createAnonymousDeck(page);
      await page.goto("/account");
      browserErrors.allow(/console error: Failed to load resource: net::ERR_INTERNET_DISCONNECTED/u);
      await context.setOffline(true);
      return local;
    });
  await test.step("When: Attempt Google sign-in", async () => {
    await page.getByRole("button", { name: "Sign in with Google", exact: true }).click();
  });
  await test.step("Then: The failure keeps the anonymous identity and every Card usable", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to sign in.");
    await expect(page.getByRole("button", { name: "Sign in with Google", exact: true })).toBeEnabled();
    await expect(page.getByText("Anonymous account", { exact: true })).toBeVisible();
    await context.setOffline(false);
    await page.goto(`/deck/${local.deck.id}`);
    await page.reload();
    for (const card of local.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}`, exact: true })).toBeVisible();
  });
});

// @case ACCOUNT-15 account 14 batch error google-study-session-middle
test("ACCOUNT-15 refuses sign-out while an offline answer is pending and advises synchronization", async ({
  baseURL,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const { deck, session } =
    await test.step("Given: A linked account has an unsynchronized answer and opens Account", async () => {
      await fixture.apply(page);
      const deck = fixture.deck();
      const session = fixture.session();
      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByText(fixture.card("card-2").frontText, { exact: true })).toBeVisible();
      const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
      await page.reload();
      await expect(page.getByText(fixture.card("card-2").frontText, { exact: true })).toBeVisible();
      await stopServingWorker();
      allowOfflineDiagnostics(browserErrors);
      await context.setOffline(true);
      await page.getByRole("button", { name: "Swipe right: Good" }).click();
      await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeDisabled();
      await page.getByRole("button", { name: "Back to deck list" }).click();
      await page.getByRole("button", { name: "Open account", exact: true }).click();
      await expect(page.getByText("Signed in with Google", { exact: true })).toBeVisible();
      return { deck, session };
    });
  await test.step("When: Sign out before the pending answer has synchronized", async () => {
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
  });
  await test.step("Then: The current Google identity remains available with synchronization guidance", async () => {
    await expect(
      page.getByText("Unable to sign out. If changes are pending, reconnect and let them sync before trying again.", {
        exact: true,
      })
    ).toBeVisible();
    await expect(page.getByText("Signed in with Google", { exact: true })).toBeVisible();
    expect(await accountUid(page)).toBe(fixture.user().uid);
    await context.setOffline(false);
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.currentIndex)
      .toBe(session.currentIndex + 1);
  });
});

// @case ACCOUNT-16 account 9 batch normal google-study-session-middle
test("ACCOUNT-16 hides the old account's data throughout a delayed sign-out transition", async ({ fixture, page }) => {
  const deck = await test.step("Given: A synchronized Google account can view its Deck and Cards", async () => {
    await fixture.apply(page);
    const deck = fixture.deck();
    await page.goto(`/deck/${deck.id}`);
    await expect(
      page.getByRole("button", { name: `View ${fixture.card("card-2").frontText}`, exact: true })
    ).toBeVisible();
    await page.getByRole("button", { name: "Open account", exact: true }).click();
    await page.evaluate(() => window.__tangoE2ESdk.deferNetworkStop());
    return deck;
  });
  try {
    await test.step("When: Start sign-out while its network preparation is delayed", async () => {
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await page.waitForFunction(() => window.__tangoE2ESdk.networkStopPending());
    });
    await test.step("Then: The transition offers no old account data as the next identity", async () => {
      await expect(page.getByRole("button", { name: "Sign out", exact: true })).toHaveCount(0);
      await expect(page.getByText(deck.name, { exact: true })).toHaveCount(0);
      await expect(page.getByText(fixture.card("card-2").frontText, { exact: true })).toHaveCount(0);
    });
    await test.step("When: Let sign-out finish and open the new account's deck list", async () => {
      await page.evaluate(() => window.__tangoE2ESdk.releaseNetworkStop());
      await expect(page.getByText("Anonymous account", { exact: true })).toBeVisible();
      expect(await accountUid(page)).not.toBe(fixture.user().uid);
      await page.getByRole("button", { name: "tango", exact: true }).click();
    });
    await test.step("Then: The new account cannot view or resume the old Deck", async () => {
      await expect(page.getByText(deck.name, { exact: true })).toHaveCount(0);
      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByRole("heading", { name: "Study session unavailable.", exact: true })).toBeVisible();
    });
  } finally {
    await page.evaluate(() => window.__tangoE2ESdk.releaseNetworkStop());
  }
});

// @case ACCOUNT-17 account 15 batch error google-study-session-middle
// | Interruption | Expected behavior |
// | --- | --- |
// | Later authentication callback rejects sign-out | Show retry guidance, retain the Google UID and synchronize another edit |
// | Network shutdown fails | Keep the original account usable for reading, editing and synchronization |
// | A new identity arrives before failure | Keep the anonymous UID and hide the former account's deck |
// | The authentication lifecycle ends before failure | Keep recovery visible without showing the previous account |
test("ACCOUNT-17 recovers interrupted account changes and ignores stale failures after identity changes or cleanup", async ({
  baseURL,
  browser,
  fixture,
}) => {
  // Four sign-out scenarios each open a fresh context, so the case needs more than the default per-test budget.
  test.slow();
  for (const interruption of ["later auth callback", "network stop", "new identity", "lifecycle cleanup"] as const) {
    const client =
      await test.step(`Given: A synchronized Google account can read data before ${interruption}`, async () => {
        const context = await browser.newContext();
        const errors = collectBrowserErrors(context, baseURL);
        const page = await context.newPage();
        await fixture.apply(page);
        await page.goto(`/deck/${fixture.deck().id}`);
        await expect(
          page.getByRole("button", { name: `View ${fixture.card("card-2").frontText}`, exact: true })
        ).toBeVisible();
        await page.getByRole("button", { name: "Open account", exact: true }).click();
        if (interruption === "later auth callback") {
          await page.evaluate(() => window.__tangoE2ESdk.refuseNextAuthChange());
        } else {
          await page.evaluate(() => window.__tangoE2ESdk.deferNetworkStop());
        }
        return { page, context, errors };
      });
    try {
      await test.step(`When: Interrupt sign-out through ${interruption}`, async () => {
        await client.page.getByRole("button", { name: "Sign out", exact: true }).click();
        if (interruption !== "later auth callback") {
          await client.page.waitForFunction(() => window.__tangoE2ESdk.networkStopPending());
          if (interruption === "new identity") {
            await client.page.evaluate(() => window.__tangoE2ESdk.startAnonymousIdentity());
            await expect(client.page.getByText("Anonymous account", { exact: true })).toBeVisible();
          }
          if (interruption === "lifecycle cleanup") {
            await client.page.evaluate(() =>
              window.dispatchEvent(
                new ErrorEvent("error", { error: new Error("E2E stopped authentication lifecycle") })
              )
            );
            await expect(client.page.getByRole("button", { name: "Reload", exact: true })).toBeVisible();
          }
          await client.page.evaluate(() => window.__tangoE2ESdk.failNetworkStop());
        }
      });
      await test.step(`Then: After ${interruption}, only the current account or recovery screen remains available`, async () => {
        if (interruption === "new identity") {
          await expect(client.page.getByText("Anonymous account", { exact: true })).toBeVisible();
          expect(await accountUid(client.page)).not.toBe(fixture.user().uid);
          await client.page.getByRole("button", { name: "tango", exact: true }).click();
          await expect(client.page.getByText(fixture.deck().name, { exact: true })).toHaveCount(0);
        } else if (interruption === "lifecycle cleanup") {
          await expect(client.page.getByRole("button", { name: "Reload", exact: true })).toBeVisible();
          await expect(client.page.getByText("Signed in with Google", { exact: true })).toHaveCount(0);
          await expect(client.page.getByText(fixture.user().uid, { exact: true })).toHaveCount(0);
        } else {
          await expect(
            client.page.getByText(
              "Unable to sign out. If changes are pending, reconnect and let them sync before trying again.",
              { exact: true }
            )
          ).toBeVisible();
          expect(await accountUid(client.page)).toBe(fixture.user().uid);
          const card = fixture.card("card-2");
          await client.page.getByRole("button", { name: "tango", exact: true }).click();
          await client.page.getByRole("button", { name: `Open cards in ${fixture.deck().name}`, exact: true }).click();
          await client.page.getByRole("button", { name: `Open actions for ${card.frontText}` }).click();
          await client.page.getByRole("menuitem", { name: "Edit", exact: true }).click();
          const changed = `${card.frontText} after interrupted sign-out`;
          await client.page.getByRole("textbox", { name: "Front text" }).fill(changed);
          await client.page.getByRole("button", { name: "Save changes", exact: true }).click();
          await expect(client.page.getByRole("button", { name: `View ${changed}`, exact: true })).toBeVisible();
          await expect
            .poll(async () => (await requireDocument("card", card.id)).fields.frontText?.stringValue)
            .toBe(changed);
        }
        await client.errors.assert();
      });
    } finally {
      await client.context.close();
    }
  }
});

// @case ACCOUNT-01 account 1 batch normal study-session-start-local
test("ACCOUNT-01 Google linking retains the anonymous UID and announces the linked identity", async ({
  fixture,
  page,
  namespace,
}) => {
  const anonymousUid = await test.step("Given: An anonymous account can link to Google", async () => {
    await fixture.apply(page, { auth: false });
    await page.goto("/account");
    await expect(page.getByText("Anonymous account")).toBeVisible();
    return accountUid(page);
  });

  await test.step("When: Link Google to the anonymous account", async () => {
    await completeGooglePopup(page, namespace.uid);
  });

  await test.step("Then: Announce the linked account with the same UID", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Signed in." })).toBeVisible();
    await expect(page.getByText("Signed in with Google")).toBeVisible();
    await expect(page.getByText(anonymousUid, { exact: true })).toBeVisible();
  });
});

// @case ACCOUNT-18 account 10 write normal empty
test("ACCOUNT-18 Closing the Google popup ends sign-in silently and a retry succeeds", async ({
  fixture,
  page,
  namespace,
}) => {
  await test.step("Given: An anonymous account opens the Account page", async () => {
    await fixture.apply(page, { auth: false });
    await page.goto("/account");
    await expect(page.getByText("Anonymous account")).toBeVisible();
  });

  await test.step("When: Close the Google popup without signing in", async () => {
    await closeGooglePopup(page);
  });

  await test.step("Then: End sign-in without an error", async () => {
    // Firebase polls for user-closed popups with a randomized delay of up to ten seconds.
    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeEnabled({ timeout: 12_000 });
    // Toasts close after 4 s, before the default 5 s timeout, so the absence check must give up sooner to catch one.
    await expect(page.getByRole("alert")).toHaveCount(0, { timeout: 1_000 });
  });

  await test.step("When: Retry Google sign-in successfully", async () => {
    await completeGooglePopup(page, namespace.uid);
  });

  await test.step("Then: Announce success and the linked account", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Signed in." })).toBeVisible();
    await expect(page.getByText("Signed in with Google")).toBeVisible();
  });
});

// @case ACCOUNT-02 account 12 write error empty
test("ACCOUNT-02 A failed Google sign-in can be retried successfully", async ({
  browserErrors,
  context,
  fixture,
  page,
  namespace,
}) => {
  await test.step("Given: A failed Google sign-in leaves sign-in available", async () => {
    browserErrors.allow(/console error: Failed to load resource: net::ERR_INTERNET_DISCONNECTED/u);
    await fixture.apply(page, { auth: false });
    await page.goto("/account");
    await expect(page.getByText("Anonymous account")).toBeVisible();
    await context.setOffline(true);
    await page.getByRole("button", { name: "Sign in with Google", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Unable to sign in.");
    await context.setOffline(false);
    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
  });

  await test.step("When: Retry Google sign-in successfully", async () => {
    await completeGooglePopup(page, namespace.uid);
  });

  await test.step("Then: Replace the failure with success and the linked account", async () => {
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "Signed in." })).toBeVisible();
    await expect(page.getByText("Signed in with Google")).toBeVisible();
  });
});

// @case ACCOUNT-03 account 2 batch normal google-study-session-middle
test("ACCOUNT-03 Sign-out announces a new anonymous identity", async ({ fixture, page }) => {
  const originalUid = await test.step("Given: A linked account can sign out", async () => {
    const { uid } = fixture.user();
    await fixture.apply(page);
    await page.goto("/account");
    await expect(page.getByText("Signed in with Google")).toBeVisible();
    const originalUid = await accountUid(page);
    expect(originalUid).toBe(uid);
    return originalUid;
  });

  await test.step("When: Sign out of the Google account", async () => {
    await page.getByRole("button", { name: "Sign out" }).click();
  });

  await test.step("Then: Announce sign-out and display a different anonymous UID", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Signed out." })).toBeVisible();
    await expect(page.getByText("Anonymous account")).toBeVisible();
    const nextUid = await accountUid(page);
    expect(nextUid).not.toBe(originalUid);
  });
});

// @case ACCOUNT-04 account 11 read error empty
test("ACCOUNT-04 Authentication initialization recovers after Reload", async ({ browserErrors, fixture, page }) => {
  await test.step("Given: Authentication initialization has failed and offers Reload", async () => {
    browserErrors.allow(/console error: .*E2E_AUTH_BOOTSTRAP_FAILURE/u);
    browserErrors.allow(
      /console error: Failed to load resource: .*\[http:\/\/auth\.app\.test:9099\/identitytoolkit\.googleapis\.com\/v1\/accounts:signUp/iu
    );
    await fixture.apply(page, { auth: { failSignUpOnce: true } });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Unable to start Tango" })).toBeVisible();
    await expect(page.getByText(/Authentication or saved data could not be initialized\./u)).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("auth/e2e-auth-bootstrap-failure");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  await test.step("When: Reload after the failure", async () => {
    await page.getByRole("button", { name: "Reload", exact: true }).click();
  });

  await test.step("Then: Recover to one Deck list without stale authentication UI or notifications", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Decks" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Reload", exact: true })).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("status")).toBeEmpty();
  });
});

// @case ACCOUNT-06 account 3 batch normal study-session-start-local
test("ACCOUNT-06 Google linking preserves Decks and Cards after reload and synchronization", async ({
  fixture,
  page,
  namespace,
}) => {
  const { local, anonymousUid } =
    await test.step("Given: Decks and Cards exist only in this anonymous browser", async () => {
      await fixture.apply(page, { auth: false });
      const local = await createAnonymousDeck(page);
      await page.goto("/account");
      const anonymousUid = await accountUid(page);
      for (const collection of ["deck", "card"] as const) {
        expect(
          (await listDocuments(collection)).filter(({ fields }) => fields.uid?.stringValue === anonymousUid)
        ).toEqual([]);
      }
      return { local, anonymousUid };
    });

  await test.step("When: Link Google to the anonymous account", async () => {
    await completeGooglePopup(page, namespace.uid);
    await expect(page.getByText("Signed in with Google")).toBeVisible();
  });

  await test.step("Then: Retain the Deck and Card contents after reload and synchronize them", async () => {
    const { deck } = local;
    await page.reload();
    await page.goto("/");
    await expect(page.getByText(deck.name, { exact: true })).toBeVisible();
    await page.goto(`/deck/${deck.id}`);
    await expect(page.getByText(local.first.frontText, { exact: true })).toBeVisible();
    await expect
      .poll(async () =>
        (await listDocuments("deck"))
          .filter(({ fields }) => fields.uid?.stringValue === anonymousUid)
          .map((document) => ({ id: documentId(document), name: document.fields.name?.stringValue }))
      )
      .toEqual([{ id: deck.id, name: deck.name }]);
    await expect
      .poll(async () =>
        (await listDocuments("card"))
          .filter(({ fields }) => fields.uid?.stringValue === anonymousUid)
          .map((document) => ({
            id: documentId(document),
            deckId: document.fields.deckId?.stringValue,
            frontText: document.fields.frontText?.stringValue,
            backText: document.fields.backText?.stringValue,
          }))
          .sort((left, right) => left.id.localeCompare(right.id))
      )
      .toEqual(
        local.cards
          .map(({ id, frontText, backText }) => ({ id, deckId: deck.id, frontText, backText }))
          .sort((left, right) => left.id.localeCompare(right.id))
      );
  });
});

// @case ACCOUNT-07 account 4 batch normal study-session-start-local
test("ACCOUNT-07 Google linking preserves the current study card and resume position", async ({
  fixture,
  page,
  namespace,
}) => {
  const { local, card, anonymousUid } =
    await test.step("Given: An anonymous study session has a known current card", async () => {
      await fixture.apply(page, { auth: false });
      const local = await createAnonymousDeck(page);
      const studyFront = await startAnonymousStudy(page, local.deck.id);
      const card = studyFront === local.first.frontText ? local.first : local.second;
      await page.goto("/account");
      await expect(page.getByText("Anonymous account")).toBeVisible();
      const anonymousUid = await accountUid(page);
      for (const collection of ["deck", "card", "studySession", "studyAnswer"] as const) {
        expect(
          (await listDocuments(collection)).filter(({ fields }) => fields.uid?.stringValue === anonymousUid)
        ).toEqual([]);
      }
      return { local, card, anonymousUid };
    });

  await test.step("When: Link Google to the anonymous account", async () => {
    await completeGooglePopup(page, namespace.uid);
    await expect(page.getByText("Signed in with Google")).toBeVisible();
  });

  await test.step("Then: Resume the same card and position after reload and synchronization", async () => {
    const { deck } = local;
    await page.reload();
    await page.goto("/");
    await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("0");
    await page.goto(`/deck/${deck.id}/study`);
    await expect(page.getByText(card.frontText, { exact: true })).toBeVisible();
    await expect
      .poll(async () =>
        (await listDocuments("studySession"))
          .filter(({ fields }) => fields.uid?.stringValue === anonymousUid && fields.deckId?.stringValue === deck.id)
          .map(({ fields }) => ({
            index: Number(fields.currentIndex?.integerValue),
            cards: fields.cardOrderIds?.arrayValue?.values?.map((value) => value.stringValue),
          }))
      )
      .toEqual([{ index: 0, cards: [card.id, card === local.first ? local.second.id : local.first.id] }]);
  });
});

// @case ACCOUNT-14 account 8 batch normal google-study-session-middle
test("ACCOUNT-14 Sign-out isolates the previous account's Decks, Cards, and study session", async ({
  fixture,
  page,
}) => {
  const deck = fixture.deck();
  const card = fixture.card("card-2");
  await test.step("Given: The linked account can view its Cards and continue studying", async () => {
    await fixture.apply(page);
    await page.goto("/");
    await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
    await page.getByRole("button", { name: `Open cards in ${deck.name}` }).click();
    await expect(page.getByText(card.frontText, { exact: true })).toBeVisible();
    await page.goto("/account");
    await expect(page.getByText("Signed in with Google")).toBeVisible();
    expect(await accountUid(page)).toBe(fixture.user().uid);
  });

  await test.step("When: Sign out into a new anonymous account", async () => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByText("Anonymous account")).toBeVisible();
  });

  await test.step("Then: Deny access to the previous account's data, including after reload", async () => {
    await page.goto("/");
    await expect(page.getByText(deck.name, { exact: true })).toHaveCount(0);
    await page.goto(`/deck/${deck.id}`);
    await expect(page.getByRole("heading", { level: 1, name: "Deck not found" })).toBeVisible();
    await expect(page.getByText(card.frontText, { exact: true })).toHaveCount(0);
    await page.goto(`/deck/${deck.id}/study`);
    await expect(page.getByRole("heading", { level: 1, name: "Study session unavailable." })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Study session unavailable." })).toBeVisible();
  });
});
