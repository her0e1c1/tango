import { expect, test } from "./utils/fixtures";
import { createAnonymousDeck } from "./utils/ui-helpers";

// @document e2e/card-view Card View E2E | Check reading both sides of a card and its memory state, including offline access.
// @case CARD-VIEW-06 card-view 1 write normal local-deck-with-cards
test("CARD-VIEW-06 shows FSRS memory after a rating, reload, and offline navigation", async ({
  fixture,
  page,
  context,
}) => {
  const { local } = await test.step("Given: An anonymous deck with unrated cards", async () => {
    await fixture.apply(page);
    const local = await createAnonymousDeck(page);
    const { deck, first: card } = local;

    await page.goto(`/card/${card.id}`);
    await expect(page.getByText("No FSRS memory state yet. It will appear after a rated study answer.")).toBeVisible();
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toHaveCount(0);
    await page.goto(`/deck/${deck.id}/start`);
    return { local };
  });
  const { other, ratedId } = await test.step("When: Start study and rate the current card Good", async () => {
    await page.getByRole("button", { name: "Start 2 cards" }).click();
    const frontText = await page.locator("#frontText").innerText();
    const rated = frontText === local.first.frontText ? local.first : local.second;
    const other = rated === local.first ? local.second : local.first;
    const ratedId = rated.id;
    await page.getByRole("button", { name: "Swipe right: Good" }).click();
    return { other, ratedId };
  });
  await test.step("Then: Study advances to the other card", async () => {
    await expect(page.getByText(other.frontText, { exact: true })).toBeVisible();
  });
  await test.step("When: Open the rated card", async () => {
    await page.goto(`/card/${ratedId}`);
  });
  await test.step("Then: FSRS memory and its timestamp are visible", async () => {
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
    await expect(page.locator("p").filter({ hasText: /As of / })).toBeVisible();
  });
  await test.step("When: Reload the rated card", async () => {
    await page.reload();
  });
  await test.step("Then: FSRS memory survives reload", async () => {
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
  });
  await test.step("When: Go offline and open the unrated card from cache", async () => {
    await context.setOffline(true);
    // Keep the loaded shell and exercise cached navigation without a server response.
    await page.evaluate((id) => {
      window.history.pushState(window.history.state, "", `/card/${encodeURIComponent(id)}`);
      window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
    }, other.id);
  });
  await test.step("Then: The unrated card has no FSRS memory", async () => {
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toHaveCount(0);
  });
  await test.step("When: Return to the rated card offline", async () => {
    await page.goBack();
  });
  await test.step("Then: Cached FSRS memory remains visible", async () => {
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
  });
  await test.step("When: Reconnect the browser", async () => {
    await context.setOffline(false);
  });
  await test.step("Then: The same rated card still displays its memory estimate", async () => {
    await expect(page).toHaveURL(`/card/${ratedId}`);
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
  });
});
