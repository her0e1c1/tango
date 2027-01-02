import type { Locator, Page } from "@playwright/test";
import { expect, test, open, callScenario } from "./fixtures";
import { controlContrast } from "./contrast";

const cardNames = ["Hello", "Second", "Third", "Fourth", "Fifth"];
const start = (page: Page, variant = "list", params: Record<string, string> = {}) =>
  open(page, "browse", variant, params);
const call = (page: Page, name: string, value?: unknown) => callScenario(page, "browse", name, value);
const observations = (page: Page) => call(page, "getObservations");
const filters = (page: Page) => page.getByText("Filters", { exact: true });
const emptyState = (page: Page) => page.getByRole("region", { name: /^No cards/ });
const stateIcon = (page: Page, name: string) =>
  page
    .getByRole("status")
    .filter({ has: page.getByRole("heading", { name }) })
    .locator("svg");
const scrollable = async (target: Locator) =>
  expect(await target.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
async function drag(target: Locator, dx: number, dy = 0, button = 0) {
  await target.evaluate(
    (element, input) => {
      const { dx, dy, button } = input;
      element.dispatchEvent(
        new MouseEvent("mousedown", {
          bubbles: true,
          button,
          buttons: button === 0 ? 1 : button === 1 ? 4 : 2,
          clientX: 200,
          clientY: 200,
        })
      );
      document.dispatchEvent(
        new MouseEvent("mousemove", {
          bubbles: true,
          button,
          buttons: button === 0 ? 1 : button === 1 ? 4 : 2,
          clientX: 200 + dx,
          clientY: 200 + dy,
        })
      );
      document.dispatchEvent(
        new MouseEvent("mouseup", { bubbles: true, button, clientX: 200 + dx, clientY: 200 + dy })
      );
      element.dispatchEvent(new MouseEvent(button === 0 ? "click" : "auxclick", { bubbles: true, button }));
    },
    { dx, dy, button }
  );
}

// @case PLAYWRIGHT-CARD-LIST-01 card-list 1 interaction normal
// @title Name the deck and open card creation directly
test("PLAYWRIGHT-CARD-LIST-01 names the Deck and opens creation in one tap", async ({ page }) => {
  const addCard = page.getByRole("button", { name: "Add card", exact: true });
  await test.step("Given: Deck View of a Deck with five cards is open", () => start(page, "list", { page: "deck" }));
  await test.step("When: the Card List opens", () => call(page, "navigate", "/deck/browse-deck"));
  await test.step("Then: the Deck name heads the page with its count and a direct touch-sized Add card", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true })).toBeVisible();
    await expect(page.getByText("5 cards", { exact: true })).toBeVisible();
    await expect(addCard).toBeVisible();
    expect((await addCard.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  });
  await test.step("When: Add card is chosen", () => addCard.click());
  await test.step("Then: the same Deck's create form opens", async () => {
    await expect(page.getByRole("heading", { name: "Create card" })).toBeVisible();
    await expect(page.getByText("Add a card to Japanese verbs.")).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-54 card-list 2 render normal
test("PLAYWRIGHT-CARD-LIST-54 keeps the Deck name whole and Add card reachable at 200% text", async ({ page }) => {
  const heading = page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true });
  const addCard = page.getByRole("button", { name: "Add card", exact: true });
  await test.step("Given: the real Card List with cards is open on a 390x844 screen", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await expect(heading).toBeVisible();
  });
  await test.step("When: the text size is raised to 200%", () =>
    page.addStyleTag({ content: "html { font-size: 200%; }" }));
  await test.step("Then: the whole name shows with no word split and Add card stays touch-sized on screen", async () => {
    const name = await heading.evaluate((element) => {
      const text = element.firstChild as Text;
      const range = document.createRange();
      const tops = Array.from(text.data, (_, i) => {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        return Math.round(range.getBoundingClientRect().top);
      });
      const splitWords = tops.filter(
        (top, i) => i > 0 && text.data[i] !== " " && text.data[i - 1] !== " " && top !== tops[i - 1]
      ).length;
      return { clipped: element.scrollHeight > element.clientHeight, splitWords };
    });
    expect(name).toEqual({ clipped: false, splitWords: 0 });
    await expect(addCard).toBeInViewport({ ratio: 1 });
    expect((await addCard.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  });
});

// @case PLAYWRIGHT-CARD-LIST-02 card-list 3 render normal
// @case PLAYWRIGHT-CARD-LIST-17 card-list 21 interaction normal
// @title Start creating a card from the empty list
test("PLAYWRIGHT-CARD-LIST-02 PLAYWRIGHT-CARD-LIST-17 explains no cards and opens creation", async ({ page }) => {
  await test.step("Given: the Deck has no cards", () => start(page, "none"));
  await test.step("When: its empty list is rendered", async () => {});
  await test.step("Then: no cards and the available creation action are visible", async () => {
    await expect(page.getByText("0 cards", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No cards yet" })).toBeVisible();
    await expect(emptyState(page).getByRole("button", { name: "Add card", exact: true })).toBeEnabled();
  });
  await test.step("When: creation is requested from the empty state", () =>
    emptyState(page).getByRole("button", { name: "Add card", exact: true }).click());
  await test.step("Then: creation is for the same Deck", async () => {
    await expect(page.getByRole("heading", { name: "Create card" })).toBeVisible();
    await expect(page.getByText("Add a card to Japanese verbs.")).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-03 card-list 4 render normal
// @case PLAYWRIGHT-CARD-LIST-18 card-list 22 interaction normal
// @title Clear filters from an empty result
test("PLAYWRIGHT-CARD-LIST-03 PLAYWRIGHT-CARD-LIST-18 distinguishes and clears zero matches", async ({ page }) => {
  await test.step("Given: an unavailable selected tag matches no cards", () => start(page, "unmatched"));
  await test.step("When: the filtered list renders", async () => {});
  await test.step("Then: filtering has its own empty explanation", async () => {
    await expect(page.getByRole("heading", { name: "No cards match the active filters" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No cards yet" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
  });
  await test.step("When: the filter is cleared", () => page.getByRole("button", { name: "Clear filters" }).click());
  await test.step("Then: all five Deck cards return without selected tags", async () => {
    await expect(page.getByRole("button", { name: "View Hello", exact: true })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(5);
    await expect(page.getByRole("list", { name: "Selected tags" })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-LIST-55 card-list 5 render normal
test("PLAYWRIGHT-CARD-LIST-55 counts the shown cards under the Deck name with a saved filter", async ({ page }) => {
  const count = page.getByText("2 cards", { exact: true });
  const heading = page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true });
  await test.step("Given: a saved shared filter matches two of the Deck's three cards and Deck View is open", () =>
    start(page, "sort-filtered", { page: "deck" }));
  await test.step("When: the Card List opens", () => call(page, "navigate", "/deck/browse-deck"));
  await test.step("Then: the count equals the shown cards and sits under the Deck name", async () => {
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(count).toBeVisible();
    const countBox = (await count.boundingBox())!;
    const headingBox = (await heading.boundingBox())!;
    expect(countBox.y).toBeGreaterThanOrEqual(headingBox.y + headingBox.height);
  });
});

// @case PLAYWRIGHT-CARD-LIST-57 card-list 6 render normal
test("PLAYWRIGHT-CARD-LIST-57 keeps sorting, filtering and adding on one row on a phone", async ({ page }) => {
  const box = async (control: Locator) => (await control.boundingBox())!;
  const sort = page.getByRole("combobox", { name: "並び順", exact: true });
  const filter = page.getByRole("button", { name: /^タグ/ });
  const add = page.getByRole("button", { name: "カードを追加", exact: true });
  await test.step("Given: the Card List is open on a 375x812 screen", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await start(page);
  });
  await test.step("When: the application is shown in Japanese", () => call(page, "changeLanguage", "ja"));
  await test.step("Then: the three touch-sized controls share a row without overlapping", async () => {
    await expect(sort).toBeVisible();
    const [sortBox, filterBox, addBox] = [await box(sort), await box(filter), await box(add)];
    for (const { y, height } of [sortBox, filterBox, addBox]) {
      expect(height).toBeGreaterThanOrEqual(44);
      expect(Math.abs(y + height / 2 - (sortBox.y + sortBox.height / 2))).toBeLessThanOrEqual(1);
    }
    expect(filterBox.x).toBeGreaterThanOrEqual(sortBox.x + sortBox.width);
    expect(addBox.x).toBeGreaterThanOrEqual(filterBox.x + filterBox.width);
    expect(addBox.x + addBox.width).toBeLessThanOrEqual(375);
  });
});

// @case PLAYWRIGHT-CARD-LIST-58 card-list 7 render normal
test("PLAYWRIGHT-CARD-LIST-58 shows up to two lines of a long front", async ({ page }) => {
  const row = page.getByRole("article").first();
  const front = row.getByText(/^Could you walk us through/);
  await test.step("Given: a Card with a front longer than two lines on a 375x812 screen", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
  });
  await test.step("When: the Card List opens", () => start(page, "row-long-front"));
  await test.step("Then: two lines show and the actions stay on screen", async () => {
    await expect(front).toBeVisible();
    const lines = await front.evaluate(
      (element) => element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight)
    );
    expect(Math.round(lines)).toBe(2);
    expect(await front.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    await expect(row.getByRole("button", { name: /^Open actions for/ })).toBeInViewport({ ratio: 1 });
  });
});

// @case PLAYWRIGHT-CARD-LIST-115 card-list 120 interaction normal
test("PLAYWRIGHT-CARD-LIST-115 shortens a long front in the names of its controls", async ({ page }) => {
  const label = "Could you walk us through the proposal and explain how it ch…";
  const full = /^Could you walk us through .* the team we agreed on last month\?$/;
  const trigger = page.getByRole("button", { name: `Open actions for ${label}`, exact: true });
  const preview = page.getByRole("dialog", { name: label, exact: true });
  await test.step("Given: a Card whose front has more than 60 characters is listed", () =>
    start(page, "row-long-front"));
  await test.step("When: its actions menu is opened", () => trigger.click());
  await test.step("Then: the button and the menu are named by the first 60 characters", () =>
    expect(page.getByRole("menu", { name: `Actions for ${label}`, exact: true })).toBeVisible());
  await test.step("When: the menu is closed and the Card is opened on its front", async () => {
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: `View ${label}`, exact: true }).click();
    await preview.getByRole("tab", { name: "Front", exact: true }).click();
  });
  await test.step("Then: the dialog has the short name and the whole front to read", () =>
    expect(preview.getByRole("tabpanel", { name: "Front", exact: true })).toHaveText(full));
});

// @case PLAYWRIGHT-CARD-LIST-04 card-list 8 render normal
test("PLAYWRIGHT-CARD-LIST-04 retains future review cards for browsing", async ({ page }) => {
  await test.step("Given: all five cards are due tomorrow and review intervals are enabled", () =>
    start(page, "future"));
  await test.step("When: the real Card List renders", async () => {});
  await test.step("Then: all five cards remain available", async () => {
    await expect(page.getByRole("button", { name: "View Hello", exact: true })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(5);
  });
});

// @case PLAYWRIGHT-CARD-LIST-05 card-list 9 interaction normal
// @title View the chosen card
test("PLAYWRIGHT-CARD-LIST-05 PLAYWRIGHT-CARD-LIST-07 opens with keyboard and restores the exact opener", async ({
  page,
}) => {
  const opener = page.getByRole("button", { name: "View Second", exact: true });
  const preview = page.getByRole("dialog", { name: "Second", exact: true });
  await test.step("Given: two different answers are available", async () => {
    await start(page);
    await opener.focus();
  });
  await test.step("When: the chosen answer is opened with Enter", () => opener.press("Enter"));
  const answer = preview.getByRole("tabpanel", { name: "Back", exact: true });
  await test.step("Then: its answer owns focus and is isolated", async () => {
    await expect(answer).toBeFocused();
    await expect(answer).toContainText("Second answer");
    await expect(preview.getByText("Hola", { exact: true })).toHaveCount(0);
  });
  await test.step("When: focus is requested on the inert background", async () => {
    await page
      .getByRole("combobox", { name: "Sort order", includeHidden: true })
      .evaluate((element) => (element as HTMLElement).focus());
  });
  await test.step("Then: focus remains on the answer", () => expect(answer).toBeFocused());
  await test.step("When: page shortcuts are pressed while the preview is open", async () => {
    await page.keyboard.press("s");
    await page.keyboard.press("t");
  });
  await test.step("Then: the Card List and preview remain active", async () => {
    await expect(preview).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true, includeHidden: true })
    ).toBeAttached();
  });
  await test.step("When: the independent Close action is activated", () =>
    preview.getByRole("button", { name: "Close card" }).click());
  await test.step("Then: the exact opener regains focus", async () => {
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
  await test.step("When: another card is opened with Space", async () => {
    const next = page.getByRole("button", { name: "View Hello", exact: true });
    await next.focus();
    await next.press("Space");
  });
  await test.step("Then: that named answer opens", () =>
    expect(page.getByRole("dialog", { name: "Hello", exact: true })).toContainText("Hola"));
});

// @case PLAYWRIGHT-CARD-LIST-23 card-list 27 interaction normal
test("PLAYWRIGHT-CARD-LIST-23 preserves opening snapshot, renderer, scroll, focus and entity state", async ({
  page,
}) => {
  let before: unknown;
  let updated: unknown;
  const preview = page.getByRole("dialog", { name: "Hello", exact: true });
  const reader = preview.getByRole("tabpanel", { name: "Back", exact: true });
  await test.step("Given: a long answer and a running session exist", async () => {
    await start(page, "snapshot");
    before = await call(page, "getPreviewState");
  });
  await test.step("When: the answer is opened and scrolled", async () => {
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
    await reader.focus();
    await reader.evaluate((element) => {
      element.scrollTop = 200;
    });
  });
  await test.step("Then: reading is at 200 without changing entity data", async () => {
    await expect.poll(() => reader.evaluate((element) => element.scrollTop)).toBe(200);
    expect(await call(page, "getPreviewState")).toBe(before);
  });
  await test.step("When: incoming store data changes that card's content and renderer tag", () =>
    call(page, "updateCards", "snapshot"));
  await test.step("Then: the row updates while the open answer and focus remain", async () => {
    await expect(page.getByRole("button", { name: "View Updated Hello", includeHidden: true })).toBeAttached();
    await expect(preview).toContainText("Original answer");
    await expect(preview.getByRole("code")).toHaveCount(0);
    await expect.poll(() => reader.evaluate((element) => element.scrollTop)).toBe(200);
    await expect(reader).toBeFocused();
    updated = await call(page, "getPreviewState");
  });
  await test.step("When: the card is closed and reopened", async () => {
    await preview.getByRole("button", { name: "Close card" }).click();
    const opener = page.getByRole("button", { name: "View Updated Hello" });
    await expect(opener).toBeFocused();
    await opener.click();
  });
  await test.step("Then: reopening uses updated code without changing entity data", async () => {
    await expect(page.getByRole("dialog", { name: "Updated Hello" }).getByRole("code")).toContainText(
      "const updated = true;"
    );
    expect(await call(page, "getPreviewState")).toBe(updated);
  });
});

// @case PLAYWRIGHT-CARD-LIST-24 card-list 28 interaction normal
test("PLAYWRIGHT-CARD-LIST-24 restores Sort when the opener disappears", async ({ page }) => {
  await test.step("Given: a connected card opens its answer", async () => {
    await start(page);
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
  });
  const next = page.getByRole("button", { name: "Next card", exact: true });
  await test.step("When: incoming data removes every card while Next has focus", async () => {
    await next.focus();
    await call(page, "updateCards", "empty");
  });
  await test.step("Then: its answer remains readable without the original row", async () => {
    await expect(page.getByRole("button", { name: "View Hello", includeHidden: true })).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Hello", exact: true })).toContainText("Hola");
    await expect(next).toBeDisabled();
    await expect(next).toBeFocused();
  });
  await test.step("When: the retained answer is closed", () =>
    page.getByRole("button", { name: "Close card" }).click());
  await test.step("Then: Sort receives focus in the empty list", async () => {
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Sort order" })).toBeFocused();
    await expect(page.getByRole("heading", { name: "No cards yet" })).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-25 card-list 29 interaction normal
test("PLAYWRIGHT-CARD-LIST-25 keeps one notification inside and after the modal", async ({ page }) => {
  const opener = page.getByRole("button", { name: "View Hello", exact: true });
  const preview = page.getByRole("dialog", { name: "Hello", exact: true });
  await test.step("Given: the Page owns an open answer and one Toast viewport", async () => {
    await start(page);
    await opener.click();
  });
  await test.step("When: a persistent warning arrives", () => call(page, "notify"));
  await test.step("Then: one live region is inside the modal and focus stays on its answer", async () => {
    await expect(preview.getByRole("status")).toBeVisible();
    await expect(preview.getByRole("status")).toContainText("Unable to save changes. Try again.");
    await expect(preview.getByText("Unable to save changes. Try again.", { exact: true })).toBeVisible();
    await expect(page.getByRole("status", { includeHidden: true })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Dismiss notification" })).toHaveCount(0);
    await expect(preview.getByRole("tabpanel", { name: "Back", exact: true })).toBeFocused();
  });
  await test.step("When: the user closes the answer", () =>
    preview.getByRole("button", { name: "Close card" }).click());
  await test.step("Then: the same visible warning returns to the Page with its dismissal action", async () => {
    await expect(page.getByRole("status")).toBeVisible();
    await expect(page.getByRole("status")).toContainText("Unable to save changes. Try again.");
    await expect(page.getByText("Unable to save changes. Try again.", { exact: true })).toBeVisible();
    await expect(page.getByRole("status", { includeHidden: true })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Dismiss notification" })).toBeVisible();
    await expect(opener).toBeFocused();
  });
});

// @case PLAYWRIGHT-CARD-LIST-06 card-list 10 interaction normal
// @case PLAYWRIGHT-CARD-LIST-12 card-list 16 interaction normal
// @title Move focus to a remaining tag after removal
// @case PLAYWRIGHT-CARD-LIST-13 card-list 17 interaction normal
// @title Return focus to Filters when the last tag is removed
test("PLAYWRIGHT-CARD-LIST-06 PLAYWRIGHT-CARD-LIST-12 PLAYWRIGHT-CARD-LIST-13 removes selected chips with stable focus", async ({
  page,
}) => {
  await test.step("Given: A and B both filter the list", async () => {
    await start(page, "selected");
    await page.getByRole("button", { name: "Remove A filter" }).focus();
  });
  await test.step("When: A is removed with Enter", () => page.keyboard.press("Enter"));
  await test.step("Then: B retains focus and four matching rows remain", async () => {
    await expect(page.getByRole("button", { name: "Remove A filter" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Remove B filter" })).toBeFocused();
    await expect(page.getByRole("article")).toHaveCount(4);
    await expect(page.getByRole("button", { name: "View Hello", exact: true })).toHaveCount(0);
  });
  await test.step("When: the final chip is removed", () => page.keyboard.press("Enter"));
  await test.step("Then: Filters owns focus and five rows return", async () => {
    await expect(page.getByRole("list", { name: "Selected tags" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Filters/ })).toBeFocused();
    await expect(page.getByRole("article")).toHaveCount(5);
  });
});

// @case PLAYWRIGHT-CARD-LIST-08 card-list 12 interaction normal
// @title Restore the default sort order
test("PLAYWRIGHT-CARD-LIST-08 PLAYWRIGHT-CARD-LIST-09 PLAYWRIGHT-CARD-LIST-19 sorts and edits the identified row", async ({
  page,
}) => {
  const select = page.getByRole("combobox", { name: "Sort order" });
  await test.step("Given: five ordered cards are in the list", () => start(page));
  await test.step("When: newest is selected", () => select.selectOption("newest"));
  await test.step("Then: Fifth is first", () => expect(page.getByRole("article").first()).toContainText("Fifth"));
  await test.step("When: Standard is restored", () => select.selectOption("standard"));
  await test.step("Then: the original order and selection return", async () => {
    await expect(select).toHaveValue("standard");
    expect(
      await page
        .getByRole("button", { name: /^View / })
        .evaluateAll((elements) => elements.map((element) => element.getAttribute("aria-label")))
    ).toEqual(cardNames.map((name) => `View ${name}`));
  });
  await test.step("When: Second's Edit action is chosen", async () => {
    await page.getByRole("button", { name: "Open actions for Second", exact: true }).click();
    await expect(page.getByRole("menuitem")).toHaveText(["Edit", "Copy answer", "Delete"]);
    await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  });
  await test.step("Then: that editor has Second's front and no menu", async () => {
    await expect(page.getByRole("heading", { name: "Edit card" })).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue("Second");
  });
  await test.step("When: the editor's Back tab is selected", () =>
    page.getByRole("tab", { name: "Back", exact: true }).click());
  await test.step("Then: Second's answer is available", () =>
    expect(page.getByRole("textbox", { name: "Back text" })).toHaveValue("Second answer"));
});

// @case PLAYWRIGHT-CARD-LIST-15 card-list 19 interaction normal
test("PLAYWRIGHT-CARD-LIST-15 closes a removed menu and never reopens it on reinsertion", async ({ page }) => {
  await test.step("Given: the list contains Hello and Second", () => start(page));
  await test.step("When: menus are opened in turn", async () => {
    await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
    await page.getByRole("button", { name: "Open actions for Second", exact: true }).focus();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: only Second's menu remains", async () => {
    await expect(page.getByRole("menu")).toHaveCount(1);
    await expect(page.getByRole("menu", { name: "Actions for Second", exact: true })).toBeVisible();
  });
  await test.step("When: Second disappears", () => call(page, "updateCards", "remove-second"));
  await test.step("Then: the menu and row disappear", async () => {
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "View Second", exact: true })).toHaveCount(0);
  });
  await test.step("When: Second is reinserted", () => call(page, "updateCards", "restore"));
  await test.step("Then: its row returns with no open menu", async () => {
    await expect(page.getByRole("button", { name: "View Second", exact: true })).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-LIST-16 card-list 20 interaction normal
// @title Preserve the target card when rows move
test("PLAYWRIGHT-CARD-LIST-16 keeps menu identity through incoming order changes", async ({ page }) => {
  await test.step("Given: newest order is selected and Hello's menu is open", async () => {
    await start(page);
    await page.getByRole("combobox", { name: "Sort order" }).selectOption("newest");
    await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
  });
  await test.step("When: Hello's creation time changes", () => call(page, "updateCards", "reorder"));
  await test.step("Then: Hello moves to the first row", () =>
    expect(page.getByRole("article").first()).toContainText("Hello"));
  await test.step("When: Edit is activated from the preserved menu", () =>
    page.getByRole("menuitem", { name: "Edit", exact: true }).click());
  await test.step("Then: Hello's editor opens", () =>
    expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue("Hello"));
});

// @case PLAYWRIGHT-CARD-LIST-20 card-list 24 render normal
test("PLAYWRIGHT-CARD-LIST-20 PLAYWRIGHT-CARD-LIST-21 PLAYWRIGHT-CARD-LIST-22 disables operations until deletion finishes", async ({
  page,
}) => {
  const first = page.getByRole("button", { name: "View Hello", exact: true, includeHidden: true });
  const second = page.getByRole("button", { name: "View Second", exact: true, includeHidden: true });
  const trigger = page.getByRole("button", { name: "Open actions for Hello", exact: true, includeHidden: true });
  await test.step("Given: both cards are available", () => start(page, "deletion"));
  await test.step("When: Hello's delete action is requested", async () => {
    await trigger.click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  });
  await test.step("Then: confirmation identifies Hello while both rows remain", async () => {
    await expect(page.getByRole("alertdialog")).toContainText("Hello");
    await expect(first).toBeAttached();
    await expect(second).toBeAttached();
  });
  await test.step("When: deletion is submitted and held pending", () =>
    page.getByRole("alertdialog").getByRole("button", { name: "Delete card", exact: true }).click());
  await test.step("Then: both previews and the menu trigger are disabled without removing rows", async () => {
    await expect(first).toBeDisabled();
    await expect(second).toBeDisabled();
    await expect(trigger).toBeDisabled();
  });
  await test.step("When: activation is attempted on the disabled trigger", () =>
    trigger.evaluate((element) => (element as HTMLButtonElement).click()));
  await test.step("Then: no menu opens and both rows remain", async () => {
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(first).toBeAttached();
    await expect(second).toBeAttached();
  });
  await test.step("When: the external deletion succeeds", () => call(page, "finishDelete"));
  await test.step("Then: confirmation and Hello disappear while Second is enabled", async () => {
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(first).toHaveCount(0);
    await expect(second).toBeEnabled();
  });
});

// @case PLAYWRIGHT-CARD-LIST-53 card-list 82 render normal
// @title Center the deletion confirmation
for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
])
  test(`PLAYWRIGHT-CARD-LIST-53 centers the delete confirmation at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    const dialog = page.getByRole("alertdialog", { name: "Delete card?" });
    await test.step("Given: the Card List at the chosen viewport", async () => {
      await page.setViewportSize(viewport);
      await start(page);
    });
    await test.step("When: Hello's delete action is requested", async () => {
      await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
      await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    });
    await test.step("Then: the confirmation has equal gaps on opposite sides of the viewport", async () => {
      await expect(dialog).toBeVisible();
      const gaps = await dialog.evaluate((element) => {
        const box = element.getBoundingClientRect();
        return {
          left: box.left,
          right: window.innerWidth - box.right,
          top: box.top,
          bottom: window.innerHeight - box.bottom,
        };
      });
      expect(Math.abs(gaps.left - gaps.right)).toBeLessThanOrEqual(1);
      expect(Math.abs(gaps.top - gaps.bottom)).toBeLessThanOrEqual(1);
    });
  });

// @case PLAYWRIGHT-CARD-LIST-93 card-list 110 interaction normal
test("PLAYWRIGHT-CARD-LIST-93 outlines filled buttons and notifications in forced colors", async ({ page }) => {
  const message = page.getByText("Unable to save changes. Try again.", { exact: true });
  const expectOutline = async (target: Locator) =>
    expect((await controlContrast(target)).edge).toBeGreaterThanOrEqual(3);
  await test.step("Given: the browser forces the system's high contrast colors", () =>
    page.emulateMedia({ forcedColors: "active" }));
  await test.step("When: the Card List opens", () => start(page));
  await test.step("Then: Add card has an outline that stands out from the page", () =>
    expectOutline(page.getByRole("button", { name: "Add card", exact: true })));
  await test.step("When: a warning notification arrives", () => call(page, "notify"));
  await test.step("Then: the notification has an outline that stands out from the page", () =>
    expectOutline(message.locator("..")));
  await test.step("When: Hello's delete action is requested", async () => {
    await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  });
  await test.step("Then: Delete card has an outline that stands out from the dialog", () =>
    expectOutline(page.getByRole("alertdialog").getByRole("button", { name: "Delete card", exact: true })));
});

// @case PLAYWRIGHT-CARD-LIST-72 card-list 88 interaction normal
test("PLAYWRIGHT-CARD-LIST-72 announces the number of cards when the tag filter changes it", async ({ page }) => {
  const count = page.locator('[aria-live="polite"]').filter({ hasText: /^\d+ cards?$/ });
  const tag = page.getByRole("checkbox", { name: "A", exact: true });
  const announced =
    await test.step("Given: the count of three cards is a live region and the tag filter is open", async () => {
      await start(page, "tags");
      await filters(page).click();
      await expect(count).toHaveText("3 cards");
      return count.evaluateHandle((element) => {
        const texts: string[] = [];
        new MutationObserver(() => texts.push(element.textContent ?? "")).observe(element, {
          characterData: true,
          childList: true,
          subtree: true,
        });
        return texts;
      });
    });
  await test.step("When: tag A is selected with Space", async () => {
    await tag.focus();
    await page.keyboard.press("Space");
  });
  await test.step("Then: the live region changes to two cards and the selection is still announced", async () => {
    await expect(count).toHaveText("2 cards");
    await expect(page.locator('[aria-live="polite"]').filter({ hasText: /^1 selected$/ })).toBeVisible();
  });
  await test.step("When: tag A is cleared with Space", () => page.keyboard.press("Space"));
  await test.step("Then: the live region changes back to three cards", () => expect(count).toHaveText("3 cards"));
  await test.step("When: the sort order changes", () =>
    page.getByRole("combobox", { name: "Sort order", exact: true }).selectOption("newest"));
  await test.step("Then: the rows move and the count is not announced again", async () => {
    await expect(page.getByRole("article").first()).toContainText("Third");
    expect(await announced.jsonValue()).toEqual(["2 cards", "3 cards"]);
  });
});

for (const [key, destination] of [
  ["s", "Settings"],
  ["t", "Decks"],
] as const) {
  // @case PLAYWRIGHT-CARD-LIST-113 card-list 130 interaction normal
  // @title Leave browser key combinations alone while page shortcuts open Settings and Decks
  test(`PLAYWRIGHT-CARD-LIST-113 only ${key} on its own opens ${destination}`, async ({ page }) => {
    await test.step("Given: a deck's cards are listed", () => start(page));
    await test.step("When: the key is pressed with Ctrl, Meta and Alt", async () => {
      for (const modifier of ["Control", "Meta", "Alt"]) await page.keyboard.press(`${modifier}+${key}`);
    });
    await test.step("Then: the card list stays open", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true })).toBeVisible();
      await expect(page).toHaveURL(/\/deck\/browse-deck$/);
    });
    await test.step("When: the key is pressed on its own", () => page.keyboard.press(key));
    await test.step("Then: its page opens", () =>
      expect(page.getByRole("heading", { level: 1, name: destination, exact: true })).toBeVisible());
  });
}

test("PLAYWRIGHT-DECK-FILTER-01 PLAYWRIGHT-DECK-FILTER-03 PLAYWRIGHT-DECK-FILTER-04 PLAYWRIGHT-DECK-FILTER-05 PLAYWRIGHT-DECK-FILTER-10 PLAYWRIGHT-DECK-FILTER-11 PLAYWRIGHT-CARD-LIST-14 filters real rows, switches Any/All and clears", async ({
  page,
}) => {
  await test.step("Given: three cards have A, B and A+B tags", async () => {
    await start(page, "tags");
    await filters(page).click();
    await expect(page.getByRole("checkbox", { name: "A", exact: true })).toHaveCount(1);
  });
  await test.step("When: A is selected", () =>
    page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click());
  await test.step("Then: exactly two rows and one selected chip remain", async () => {
    await expect(page.getByRole("button", { name: /^Filters/ })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("checkbox", { name: "A", exact: true })).toBeChecked();
    await expect(page.getByRole("button", { name: "Remove A filter" })).toHaveCount(1);
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(page.getByRole("button", { name: "View Second", exact: true })).toHaveCount(0);
  });
  await test.step("When: keyboard focus moves from Any", async () => {
    await page.getByRole("radio", { name: "Any", exact: true }).focus();
    await page.keyboard.press("Tab");
  });
  await test.step("Then: selection and results do not change", async () => {
    await expect(page.getByRole("checkbox", { name: "A", exact: true })).toBeChecked();
    await expect(page.getByRole("article")).toHaveCount(2);
  });
  await test.step("When: B is also selected", () =>
    page.getByRole("checkbox", { name: "B", exact: true }).locator("..").click());
  await test.step("Then: Any includes all three rows", () => expect(page.getByRole("article")).toHaveCount(3));
  await test.step("When: All is selected", () =>
    page.getByRole("radio", { name: "All", exact: true }).locator("..").click());
  await test.step("Then: only Third matches", async () => {
    await expect(page.getByRole("radio", { name: "All", exact: true })).toBeChecked();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "View Third", exact: true })).toBeVisible();
  });
  await test.step("When: Clear is activated with Enter", async () => {
    await page.getByRole("button", { name: "Clear", exact: true }).focus();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: Clear is disabled, Any gets focus and all rows return with no disclosure", async () => {
    await expect(page.getByRole("button", { name: "Clear", exact: true })).toBeDisabled();
    await expect(page.getByRole("radio", { name: "Any", exact: true })).toBeFocused();
    await expect(page.getByRole("list", { name: "Selected tags" })).toHaveCount(0);
    await expect(page.getByRole("article")).toHaveCount(3);
    await expect(page.getByRole("checkbox")).toHaveCount(2);
    await expect(page.getByRole("button", { name: /Show .* more tags/ })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-DECK-FILTER-17 card-list 35 interaction normal
// @title Distinguish the active match mode
for (const dark of [false, true])
  test(`PLAYWRIGHT-DECK-FILTER-17 the selected Any or All match stands out dark=${dark}`, async ({ page }) => {
    const any = page.getByRole("radio", { name: "Any", exact: true });
    const all = page.getByRole("radio", { name: "All", exact: true });
    await test.step("Given: open tag filters in the chosen palette with Any selected", async () => {
      await start(page, "tags", { dark: String(dark) });
      if (dark) await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
      await filters(page).click();
      await expect(any).toBeChecked();
    });
    const segments = () =>
      Promise.all([
        controlContrast(any.locator("xpath=following-sibling::span")),
        controlContrast(all.locator("xpath=following-sibling::span")),
      ]);
    const [anySelected, allUnselected] = await test.step("When: the Any and All segments are measured", segments);
    await test.step("Then: only the selected Any edge stands out from the unselected segment's background", () => {
      expect(anySelected.edge).toBeGreaterThanOrEqual(3);
      expect(allUnselected.edge).toBe(1);
    });
    const [anyUnselected, allSelected] =
      await test.step("When: All is selected and both segments are measured", async () => {
        await all.locator("..").click();
        await expect(all).toBeChecked();
        return segments();
      });
    await test.step("Then: only the selected All edge stands out from the unselected segment's background", () => {
      expect(allSelected.edge).toBeGreaterThanOrEqual(3);
      expect(anyUnselected.edge).toBe(1);
    });
  });

// @case PLAYWRIGHT-DECK-FILTER-18 card-list 89 interaction normal
// @title Separate the focus outline from a selected tag
for (const dark of [false, true])
  test(`PLAYWRIGHT-DECK-FILTER-18 the focus outline is separate from a selected tag dark=${dark}`, async ({ page }) => {
    const tag = page.getByRole("checkbox", { name: "A", exact: true });
    const chip = tag.locator("xpath=following-sibling::span");
    await test.step("Given: open tag filters in the light or dark theme", async () => {
      await start(page, "tags", { dark: String(dark) });
      await filters(page).click();
    });
    await test.step("When: the keyboard selects tag A", async () => {
      await tag.focus();
      await page.keyboard.press("Space");
      await expect(tag).toBeChecked();
    });
    await test.step("Then: a gap separates the tag's fill from an outline that stands out from the background", async () => {
      await expect(tag).toBeFocused();
      await expect(chip).toHaveCSS("outline-offset", "2px");
      await expect.poll(async () => (await controlContrast(chip)).outline).toBeGreaterThanOrEqual(3);
    });
  });

test.describe("on a touch phone", () => {
  // Touch input makes `(pointer: coarse)` match, as it does on a real phone.
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  // @case PLAYWRIGHT-DECK-FILTER-16 card-list 41 render normal
  test("PLAYWRIGHT-DECK-FILTER-16 gives the enabled Clear button and the Any and All choices the touch size", async ({
    page,
  }) => {
    await test.step("Given: the Card List with tagged cards on a 390x844 touch screen", () => start(page, "tags"));
    await test.step("When: the filters open and A is selected", async () => {
      await filters(page).click();
      await page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click();
    });
    await test.step("Then: Clear, Any and All are at least 44px in both directions", async () => {
      const clear = page.getByRole("button", { name: "Clear", exact: true });
      await expect(clear).toBeEnabled();
      for (const target of [
        clear,
        page.getByRole("radio", { name: "Any", exact: true }).locator(".."),
        page.getByRole("radio", { name: "All", exact: true }).locator(".."),
      ]) {
        const box = await target.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
    });
  });
});

test("PLAYWRIGHT-DECK-FILTER-02 PLAYWRIGHT-DECK-FILTER-07 PLAYWRIGHT-DECK-FILTER-15 reveals extra tags with keyboard and preserves state on translation", async ({
  page,
}) => {
  await test.step("Given: twelve candidate tags are collapsed", async () => {
    await start(page, "more");
    await filters(page).click();
    await expect(page.getByRole("checkbox", { name: "tag-09", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Show 4 more tags" }).focus();
  });
  await test.step("When: the disclosure is activated with Enter", () => page.keyboard.press("Enter"));
  await test.step("Then: the first additional tag receives focus", () =>
    expect(page.getByRole("checkbox", { name: "tag-09", exact: true })).toBeFocused());
  await test.step("When: Space selects that tag", () => page.keyboard.press("Space"));
  await test.step("Then: only Tagged 9 remains", async () => {
    await expect(page.getByRole("checkbox", { name: "tag-09", exact: true })).toBeChecked();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "View Tagged 9", exact: true })).toBeVisible();
  });
  await test.step("When: application language changes", () => call(page, "changeLanguage", "ja"));
  await test.step("Then: all tags remain expanded and the selection survives", async () => {
    await expect(page.getByRole("button", { name: "表示するタグを減らす" })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("checkbox", { name: "tag-12", exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "tag-09", exact: true })).toBeChecked();
  });
});

// @case PLAYWRIGHT-DECK-FILTER-08 card-list 38 interaction normal
// @title Move focus before a deselected tag collapses
test("PLAYWRIGHT-DECK-FILTER-08 moves focus before a deselected choice collapses", async ({ page }) => {
  await test.step("Given: the twelfth tag is selected outside the collapsed eight", async () => {
    await start(page, "disappear");
    await filters(page).click();
    await page.getByRole("checkbox", { name: "tag-12", exact: true }).focus();
  });
  await test.step("When: Space deselects it", () => page.keyboard.press("Space"));
  await test.step("Then: it disappears, the first choice gets focus and all rows return", async () => {
    await expect(page.getByRole("checkbox", { name: "tag-12", exact: true })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: "tag-01", exact: true })).toBeFocused();
    await expect(page.getByRole("article")).toHaveCount(12);
  });
});

// @case PLAYWRIGHT-DECK-FILTER-09 card-list 39 interaction normal
// @title Clear the last unavailable tag
test("PLAYWRIGHT-DECK-FILTER-06 PLAYWRIGHT-DECK-FILTER-09 keeps and removes unavailable selected tags", async ({
  page,
}) => {
  await test.step("Given: missing and A are selected", async () => {
    await start(page, "stale-list");
    await filters(page).click();
    await expect(page.getByRole("checkbox").first()).toHaveAccessibleName("missing");
    await expect(page.getByRole("checkbox", { name: "missing", exact: true })).toBeChecked();
  });
  await test.step("When: A and then missing are removed individually", async () => {
    await page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click();
    await page.getByRole("checkbox", { name: "missing", exact: true }).focus();
    await page.keyboard.press("Space");
  });
  await test.step("Then: missing disappears, A gets focus and all five rows return", async () => {
    await expect(page.getByRole("checkbox", { name: "missing", exact: true })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: "A", exact: true })).toBeFocused();
    await expect(page.getByRole("article")).toHaveCount(5);
  });
});

// @case PLAYWRIGHT-DECK-FILTER-12 card-list 43 render normal
// @title Preserve matching mode with no available tags
test("PLAYWRIGHT-DECK-FILTER-12 retains All without candidate tags", async ({ page }) => {
  await test.step("Given: all cards are untagged and All is selected", () => start(page, "no-tags"));
  await test.step("When: Filters is opened", () => filters(page).click());
  await test.step("Then: no-tags copy appears and All and all five rows remain", async () => {
    await expect(page.getByText("No tags available.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "All", exact: true })).toBeChecked();
    await expect(page.getByRole("article")).toHaveCount(5);
  });
});

// @case PLAYWRIGHT-CARD-LIST-11 card-list 15 render normal
test("PLAYWRIGHT-CARD-LIST-11 PLAYWRIGHT-DECK-FILTER-14 preserves full long tag labels on a narrow viewport", async ({
  page,
}) => {
  const tag = "averylongunbrokentag".repeat(12);
  await test.step("Given: a long selected tag on a narrow viewport", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await start(page, "long-list");
    await expect(page.getByRole("button", { name: `Remove ${tag} filter` })).toBeVisible();
  });
  await test.step("When: Filters opens", () => filters(page).click());
  await test.step("Then: the candidate and selected chip retain the full name", async () => {
    await expect(page.getByRole("checkbox", { name: tag, exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: tag, exact: true })).toHaveAccessibleName(tag);
    await expect(page.getByRole("button", { name: `Remove ${tag} filter` })).toContainText(tag);
  });
});

// @case PLAYWRIGHT-DECK-FILTER-13 card-list 44 render normal
// @title Scroll through a large selection of tags
test("PLAYWRIGHT-DECK-FILTER-13 keeps eighty selected tags in bounded scrolling regions", async ({ page }) => {
  const selected = page.getByRole("list", { name: "Selected tags" });
  await test.step("Given: eighty tags are selected on a narrow viewport", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await start(page, "many-list");
    await expect(selected.getByRole("button")).toHaveCount(80);
    await scrollable(selected);
  });
  await test.step("When: the selected tags are scrolled to the end", () =>
    selected.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
      element.dispatchEvent(new Event("scroll"));
    }));
  await test.step("Then: the final selected chip is available", async () => {
    await expect.poll(() => selected.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(selected.getByRole("button", { name: "Remove Selected tag 80 filter" })).toBeVisible();
  });
  await test.step("When: candidate choices open", () => filters(page).click());
  await test.step("Then: all eighty selected choices are in a bounded scrolling region", async () => {
    const choices = page.getByRole("group", { name: "Tag choices" });
    await expect(choices.getByRole("checkbox", { checked: true })).toHaveCount(80);
    await scrollable(choices);
  });
});

test("PLAYWRIGHT-CARD-LIST-10 renders unknown empty state without inventing a reason", async ({ page }) => {
  await test.step("Given: Card List has no confirmed empty reason", () => start(page, "list-component:unknown"));
  await test.step("When: its public presentation renders", async () => {});
  await test.step("Then: structural controls remain without claiming no cards or showing a second shell", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true })).toBeVisible();
    for (const text of ["0 cards", "Filters", "No filters"])
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    await expect(page.getByText("No cards yet", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "tango", exact: true })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-LIST-14 card-list 18 interaction normal
// @title Preserve selection during Tab navigation
test("PLAYWRIGHT-CARD-LIST-12 PLAYWRIGHT-CARD-LIST-13 PLAYWRIGHT-CARD-LIST-14 preserves chip callback and complete keyboard order", async ({
  page,
}) => {
  await test.step("Given: the presentation has one and two selected", async () => {
    await start(page, "list-component:keyboard");
    await page.getByRole("button", { name: "Remove one filter" }).focus();
  });
  await test.step("When: Tab and Shift+Tab traverse the chips", async () => {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Remove two filter" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
  });
  await test.step("Then: one regains focus and no removal was requested", async () => {
    await expect(page.getByRole("button", { name: "Remove one filter" })).toBeFocused();
    expect(await observations(page)).toEqual([]);
  });
  await test.step("When: Enter removes one", () => page.keyboard.press("Enter"));
  await test.step("Then: callback identifies one and two receives focus", async () => {
    expect(await observations(page)).toEqual([{ name: "remove", value: "one" }]);
    await expect(page.getByRole("button", { name: "Remove two filter" })).toBeFocused();
  });
  await test.step("When: Tab leaves the last chip", () => page.keyboard.press("Tab"));
  await test.step("Then: the first Card preview is next", () =>
    expect(page.getByRole("button", { name: "View Hello", exact: true })).toBeFocused());
  await test.step("When: Space removes the last chip", async () => {
    await page.getByRole("button", { name: "Remove two filter" }).focus();
    await page.keyboard.press("Space");
  });
  await test.step("Then: two is reported and the Filters button owns focus", async () => {
    expect(await observations(page)).toEqual([
      { name: "remove", value: "one" },
      { name: "remove", value: "two" },
    ]);
    await expect(page.getByRole("button", { name: /Remove .* filter/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Filters\s*No filters$/ })).toBeFocused();
  });
});

for (const edit of [false, true]) {
  test(`PLAYWRIGHT-CARD-LIST-16 preserves ${edit ? "Edit" : "View"} focus and callback through reverse/remove/reinsert`, async ({
    page,
  }) => {
    let target: Locator;
    await test.step("Given: a row operation owns focus", async () => {
      await start(page, "list-component:rows");
      if (edit) await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
      target = edit
        ? page.getByRole("menuitem", { name: "Edit", exact: true })
        : page.getByRole("button", { name: "View Hello", exact: true });
      await target.focus();
    });
    for (const label of ["Reverse rows", "Toggle Second", "Toggle Second"]) {
      await test.step(`When: ${label} updates other rows without moving focus`, () =>
        page.getByRole("button", { name: label, exact: true }).evaluate((element) => (element as HTMLElement).click()));
      await test.step("Then: the surviving target still owns focus", async () => expect(target!).toBeFocused());
    }
    await test.step("When: Enter activates the preserved target", () => page.keyboard.press("Enter"));
    await test.step("Then: the callback identifies the same Card", async () =>
      expect(await observations(page)).toEqual([{ name: edit ? "edit" : "view", value: "browse-card-0" }]));
  });
}

// @case PLAYWRIGHT-CARD-LIST-09 card-list 13 interaction normal
// @title Edit the correct card through its menu
// @case PLAYWRIGHT-CARD-LIST-21 card-list 25 interaction normal
// @title Request deletion of the selected card
test("PLAYWRIGHT-CARD-LIST-09 PLAYWRIGHT-CARD-LIST-21 preserves public menu callbacks and item ordering", async ({
  page,
}) => {
  await test.step("Given: the real menu presentation has a Binary search target", () => start(page, "menu-component"));
  await test.step("When: its action menu opens", () =>
    page.getByRole("button", { name: "Open actions for Binary search" }).click());
  await test.step("Then: the named group exposes Edit, Copy answer, then Delete", async () => {
    await expect(page.getByRole("group", { name: "Card actions for Binary search" })).toBeVisible();
    await expect(page.getByRole("menu", { name: "Actions for Binary search" })).toBeVisible();
    await expect(page.getByRole("menuitem")).toHaveText(["Edit", "Copy answer", "Delete"]);
  });
  await test.step("When: Edit is selected", () => page.getByRole("menuitem", { name: "Edit", exact: true }).click());
  await test.step("Then: Edit is reported once and the menu closes", async () => {
    expect(await observations(page)).toEqual([{ name: "edit" }]);
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
  await test.step("When: Delete is selected after reopening", async () => {
    await page.getByRole("button", { name: "Open actions for Binary search" }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  });
  await test.step("Then: Delete is reported once", async () =>
    expect(await observations(page)).toEqual([{ name: "edit" }, { name: "delete" }]));
});

// @case PLAYWRIGHT-CARD-LIST-117 card-list 145 interaction normal
test("PLAYWRIGHT-CARD-LIST-117 copies the answer of a row as it was typed", async ({ page, context }) => {
  const trigger = page.getByRole("button", { name: "Open actions for Reading card", exact: true });
  await test.step("Given: a Card with Markdown, code and a formula on its back is listed", async () => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await start(page, "preview-rich");
  });
  await test.step("When: Copy answer is chosen in its menu with the keyboard", async () => {
    await trigger.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  });
  await test.step("Then: success is announced, the menu closes and its button has focus", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Copied the answer." })).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
  await test.step("Then: the clipboard holds the source of the back with its notation and line breaks", async () => {
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toMatch(
      /^Selectable answer text\.\n\n\[Reference\]\(#user-content-fn-1\) and a note\[\^1\]\.\n\n```text\n/
    );
    expect(copied).toContain("\n$$\n\\underbrace{x+");
    expect(copied).toMatch(/Reading paragraph 30\.\n\n\[\^1\]: Footnote answer\.$/);
  });
});

// @case PLAYWRIGHT-CARD-LIST-118 card-list 146 interaction error
test("PLAYWRIGHT-CARD-LIST-118 reports a failed copy and allows another try", async ({ page, context }) => {
  const copy = async () => {
    await page.getByRole("button", { name: "Open actions for Second", exact: true }).click();
    await page.getByRole("menuitem", { name: "Copy answer", exact: true }).click();
  };
  await test.step("Given: the browser offers no clipboard", async () => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await start(page);
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    });
  });
  await test.step("When: Copy answer is chosen for Second", copy);
  await test.step("Then: only the failure is reported on the same list", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to copy the answer. Try again.");
    await expect(page.getByText("Copied the answer.")).toHaveCount(0);
    await expect(page.getByRole("article")).toHaveCount(5);
  });
  await test.step("When: the clipboard is back and Copy answer is chosen again", async () => {
    await page.evaluate(() => Reflect.deleteProperty(navigator, "clipboard"));
    await copy();
  });
  await test.step("Then: success is announced and Second's answer is on the clipboard", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Copied the answer." })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Second answer");
  });
});

// @case PLAYWRIGHT-CARD-LIST-22 card-list 26 render normal
// @title Keep unavailable row menus closed
test("PLAYWRIGHT-CARD-LIST-22 hides a disabled menu even when open is requested", async ({ page }) => {
  await test.step("Given: disabled and open are both supplied to the real menu", () =>
    start(page, "menu-component-disabled"));
  await test.step("When: its presentation renders", async () => {});
  await test.step("Then: the trigger is disabled and there is no menu", async () => {
    await expect(page.getByRole("button", { name: "Open actions for Binary search" })).toBeDisabled();
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-DECK-FILTER-01 card-list 30 interaction normal
// @title Clear all browsing tags
test("PLAYWRIGHT-DECK-FILTER-01 reports the cleared form value", async ({ page }) => {
  await test.step("Given: DeckFilterForm has tag 1 selected", () => start(page, "form-component"));
  await test.step("When: Clear is selected", () => page.getByRole("button", { name: "Clear", exact: true }).click());
  await test.step("Then: an empty selection is reported and tag 1 is unchecked", async () => {
    expect(await observations(page)).toEqual([{ name: "tags", value: [] }]);
    await expect(page.getByRole("checkbox", { name: "tag 1", exact: true })).not.toBeChecked();
  });
});

// @case PLAYWRIGHT-DECK-FILTER-03 card-list 32 interaction normal
// @title Apply tag choices to visible rows
// @case PLAYWRIGHT-DECK-FILTER-05 card-list 34 interaction normal
// @title Switch between Any and All matching
// @case PLAYWRIGHT-DECK-FILTER-10 card-list 40 interaction normal
// @title Move focus before disabling Clear
test("PLAYWRIGHT-DECK-FILTER-03 PLAYWRIGHT-DECK-FILTER-05 PLAYWRIGHT-DECK-FILTER-10 preserves component callbacks for selecting, Any/All and clearing", async ({
  page,
}) => {
  await test.step("Given: two options and Any are selected in the real DeckFilterForm", () =>
    start(page, "filter-component:selection"));
  await test.step("When: one is selected", () =>
    page.getByRole("checkbox", { name: "one", exact: true }).locator("..").click());
  await test.step("Then: the public callback receives one without a combobox", async () => {
    expect(await observations(page)).toEqual([{ name: "tags", value: ["one"] }]);
    await expect(page.getByRole("combobox")).toHaveCount(0);
  });
  for (const [name, value] of [
    ["All", true],
    ["Any", false],
  ] as const) {
    await test.step(`When: ${name} is selected`, () =>
      page.getByRole("radio", { name, exact: true }).locator("..").click());
    await test.step("Then: the matching value is reported and selected", async () => {
      expect(((await observations(page)) as { name: string; value: unknown }[]).at(-1)).toEqual({
        name: "matchAll",
        value,
      });
      await expect(page.getByRole("radio", { name, exact: true })).toBeChecked();
    });
  }
  await test.step("When: Clear is selected", () => page.getByRole("button", { name: "Clear", exact: true }).click());
  await test.step("Then: it is disabled and Any owns focus", async () => {
    await expect(page.getByRole("button", { name: "Clear", exact: true })).toBeDisabled();
    await expect(page.getByRole("radio", { name: "Any", exact: true })).toBeFocused();
  });
});

for (const [option, expected] of [
  ["two", ["one", "two"]],
  ["one", []],
] as const) {
  // @case PLAYWRIGHT-DECK-FILTER-04 card-list 33 interaction normal
  // @title Deduplicate tag names
  test(`PLAYWRIGHT-DECK-FILTER-04 deduplicates existing selections when toggling ${option}`, async ({ page }) => {
    await test.step("Given: selected values contain one twice", async () => {
      await start(page, "filter-component:duplicates");
      await expect(page.getByText("1 selected", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Clear", exact: true })).toBeEnabled();
    });
    await test.step(`When: ${option} is toggled`, () =>
      page.getByRole("checkbox", { name: option, exact: true }).locator("..").click());
    await test.step("Then: the callback contains each selected value once", async () =>
      expect(await observations(page)).toEqual([{ name: "tags", value: expected }]));
  });
}

// @case PLAYWRIGHT-DECK-FILTER-02 card-list 31 interaction normal
// @title Reveal collapsed tag options
// @case PLAYWRIGHT-DECK-FILTER-07 card-list 37 interaction normal
// @title Select expanded tags by keyboard
test("PLAYWRIGHT-DECK-FILTER-02 PLAYWRIGHT-DECK-FILTER-07 traverses every disclosed tag and restores disclosure focus", async ({
  page,
}) => {
  await test.step("Given: twelve component options are collapsed", async () => {
    await start(page, "filter-component:keyboard");
    await page.getByRole("button", { name: "Show 4 more tags" }).focus();
  });
  await test.step("When: Enter reveals them", () => page.keyboard.press("Enter"));
  await test.step("Then: all twelve options are visible and expanded", async () => {
    await expect(page.getByRole("checkbox")).toHaveCount(12);
    await expect(page.getByRole("button", { name: "Show fewer tags" })).toHaveAttribute("aria-expanded", "true");
  });
  for (const tag of ["tag-9", "tag-10", "tag-11", "tag-12"]) {
    await test.step(`Then: ${tag} is the next keyboard target`, () =>
      expect(page.getByRole("checkbox", { name: tag, exact: true })).toBeFocused());
    await test.step("When: Tab continues", () => page.keyboard.press("Tab"));
  }
  await test.step("Then: Show fewer receives focus", () =>
    expect(page.getByRole("button", { name: "Show fewer tags" })).toBeFocused());
  await test.step("When: Space collapses them", () => page.keyboard.press("Space"));
  await test.step("Then: eight remain and disclosure retains focus", async () => {
    await expect(page.getByRole("checkbox")).toHaveCount(8);
    await expect(page.getByRole("button", { name: "Show 4 more tags" })).toBeFocused();
  });
});

for (const [variant, removed, focus] of [
  ["hidden", "tag-12", "tag-1"],
  ["stale", "stale", "Any"],
] as const) {
  test(`PLAYWRIGHT-DECK-FILTER-${variant === "hidden" ? "08" : "09"} restores focus when ${variant} option disappears`, async ({
    page,
  }) => {
    await test.step("Given: the selected component choice will disappear when deselected", async () => {
      await start(page, `filter-component:${variant}`);
      await page.getByRole("checkbox", { name: removed, exact: true }).focus();
    });
    await test.step("When: Space removes it", () => page.keyboard.press("Space"));
    await test.step("Then: an available control owns focus", async () => {
      await expect(page.getByRole("checkbox", { name: removed, exact: true })).toHaveCount(0);
      await expect(
        page.getByRole(variant === "hidden" ? "checkbox" : "radio", { name: focus, exact: true })
      ).toBeFocused();
      if (variant === "stale") await expect(page.getByRole("checkbox")).toHaveCount(0);
    });
  });
}

// @case PLAYWRIGHT-DECK-FILTER-06 card-list 36 interaction normal
// @title Allow removal of a tag no longer offered
test("PLAYWRIGHT-DECK-FILTER-06 keeps unavailable selected choices first and deduplicates the exact candidate order", async ({
  page,
}) => {
  await test.step("Given: duplicate options and duplicate stale selections", () =>
    start(page, "filter-component:unavailable"));
  await test.step("When: collapsed choices render", async () => {});
  await test.step("Then: selected values precede eight unselected values without duplicates", async () =>
    expect(
      await page
        .getByRole("checkbox")
        .evaluateAll((elements) => elements.map((element) => (element as HTMLInputElement).value))
    ).toEqual(["stale", "four", "one", "two", "three", "five", "six", "seven", "eight", "nine"]));
  await test.step("When: twelve is revealed, selected and the list collapsed", async () => {
    await page.getByRole("button", { name: "Show 3 more tags" }).click();
    await page.getByRole("checkbox", { name: "twelve", exact: true }).locator("..").click();
    await page.getByRole("button", { name: "Show fewer tags" }).click();
  });
  await test.step("Then: stale, four and twelve stay first and only two choices remain hidden", async () => {
    expect(
      await page
        .getByRole("checkbox")
        .evaluateAll((elements) => elements.slice(0, 3).map((element) => (element as HTMLInputElement).value))
    ).toEqual(["stale", "four", "twelve"]);
    await expect(page.getByRole("checkbox", { name: "twelve", exact: true })).toBeChecked();
    await expect(page.getByRole("button", { name: "Show 2 more tags" })).toHaveAttribute("aria-expanded", "false");
  });
});

// @case PLAYWRIGHT-DECK-FILTER-11 card-list 42 render normal
// @title Omit expansion for eight or fewer choices
test("PLAYWRIGHT-DECK-FILTER-11 shows exactly eight component choices without disclosure", async ({ page }) => {
  await test.step("Given: eight unselected candidate tags", () => start(page, "filter-component:eight"));
  await test.step("When: the choices render", async () => {});
  await test.step("Then: all eight, No filter and disabled Clear are present", async () => {
    await expect(page.getByRole("checkbox")).toHaveCount(8);
    await expect(page.getByText("No filter", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: /Show/ })).toHaveCount(0);
  });
});

test("PLAYWRIGHT-DECK-FILTER-12 renders empty All without choices or disclosure", async ({ page }) => {
  await test.step("Given: no component candidates and All", () => start(page, "filter-component:empty-all"));
  await test.step("When: choices render", async () => {});
  await test.step("Then: All survives with no checkbox or disclosure", async () => {
    await expect(page.getByText("No tags available.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "All", exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Show/ })).toHaveCount(0);
  });
});

test("PLAYWRIGHT-DECK-FILTER-13 keeps all 120 selected component options in an auto scrolling region", async ({
  page,
}) => {
  await test.step("Given: 120 selected choices", () => start(page, "filter-component:many"));
  await test.step("When: the real DeckFilterForm renders", async () => {});
  await test.step("Then: all selected values and count remain without disclosure in an auto-scroll region", async () => {
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(120);
    await expect(page.getByText("120 selected", { exact: true })).toBeVisible();
    const choices = page.getByRole("group", { name: "Tag choices" });
    expect(await choices.evaluate((element) => getComputedStyle(element).overflowY)).toBe("auto");
    await scrollable(choices);
    await expect(page.getByRole("button", { name: /Show/ })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-DECK-FILTER-14 card-list 45 render normal
// @title Show full long tag names on narrow screens
test("PLAYWRIGHT-DECK-FILTER-14 preserves a full long component choice", async ({ page }) => {
  await test.step("Given: one unbroken long tag", () => start(page, "filter-component:long"));
  await test.step("When: its choice renders", async () => {});
  await test.step("Then: the accessible name contains the entire tag", () =>
    expect(page.getByRole("checkbox", { name: "averylongunbrokentag".repeat(12), exact: true })).toBeAttached());
});

// @case PLAYWRIGHT-DECK-FILTER-15 card-list 46 interaction normal
// @title Preserve expansion across language changes
test("PLAYWRIGHT-DECK-FILTER-15 retains all ten revealed component choices on language change", async ({ page }) => {
  await test.step("Given: ten choices are expanded", async () => {
    await start(page, "filter-component:language");
    await page.getByRole("button", { name: "Show 2 more tags" }).click();
  });
  await test.step("When: language changes to Japanese", () => call(page, "changeLanguage", "ja"));
  await test.step("Then: expansion and every option remain", async () => {
    await expect(page.getByRole("button", { name: "表示するタグを減らす" })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("checkbox", { name: "tag-9", exact: true })).toBeAttached();
    await expect(page.getByRole("checkbox")).toHaveCount(10);
  });
});

// @document integration/playwright/card-view Card View Playwright Integration | Check card details, memory estimates and unavailable cards. [AGENTS](./AGENTS.md)
// @case PLAYWRIGHT-CARD-VIEW-01 card-view 1 interaction normal
// @case PLAYWRIGHT-CARD-VIEW-02 card-view 2 interaction normal
test("PLAYWRIGHT-CARD-VIEW-01 PLAYWRIGHT-CARD-VIEW-02 reads both sides and edits the same card", async ({ page }) => {
  await test.step("Given: one requested card and other unrelated cards", () => start(page, "list", { page: "card" }));
  await test.step("When: the answer and then front are displayed", async () => {
    await expect(page.getByRole("region", { name: "Card answer" })).toContainText("Hola");
    await page.getByRole("button", { name: "Front", exact: true }).click();
  });
  await test.step("Then: only the requested card's front appears", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
    await expect(page.getByText("Other prompt", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Second", { exact: true })).toHaveCount(0);
  });
  await test.step("When: Back then Front are selected", async () => {
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(page.getByRole("region", { name: "Card answer" })).toContainText("Hola");
    await page.getByRole("button", { name: "Front", exact: true }).click();
    await page.getByRole("link", { name: "Edit card" }).click();
  });
  await test.step("Then: the same card's edit form has its front", async () => {
    await expect(page.getByRole("heading", { name: "Edit card" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue("Hello");
  });
  await test.step("When: Back is selected in the editor", () =>
    page.getByRole("tab", { name: "Back", exact: true }).click());
  await test.step("Then: the same answer is available", () =>
    expect(page.getByRole("textbox", { name: "Back text" })).toHaveValue("Hola"));
});

// @case PLAYWRIGHT-CARD-VIEW-03 card-view 3 render error
// @case PLAYWRIGHT-CARD-VIEW-10 card-view 10 interaction error
test("PLAYWRIGHT-CARD-VIEW-03 PLAYWRIGHT-CARD-VIEW-10 explains a missing card and returns home", async ({ page }) => {
  await test.step("Given: the requested card is missing", () => start(page, "list", { page: "card", missing: "1" }));
  await test.step("When: the unavailable route renders", async () => {});
  await test.step("Then: the missing explanation excludes unrelated answers", async () => {
    await expect(page.getByRole("heading", { name: "Card not found" })).toBeVisible();
    await expect(page.getByText("Hola", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Other prompt", { exact: true })).toHaveCount(0);
  });
  await test.step("When: Go home is chosen", () => page.getByRole("button", { name: "Go home" }).click());
  await test.step("Then: the Deck list opens", () =>
    expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible());
});

// @case PLAYWRIGHT-CARD-VIEW-12 card-view 12 interaction normal
test("PLAYWRIGHT-CARD-VIEW-12 flips a short front from the blank area above or below it", async ({ page }) => {
  const front = page.getByRole("button", { name: "Card front", exact: true });
  const answer = page.getByRole("region", { name: "Card answer" });
  const blankPoints = async () => {
    const toggle = (await page.getByRole("button", { name: "Back", exact: true }).boundingBox())!;
    const memory = (await page.getByRole("region", { name: "Memory state" }).boundingBox())!;
    const box = (await front.boundingBox())!;
    const lines = await page.locator("#frontText").evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rects = [...range.getClientRects()].filter((rect) => rect.height > 0);
      return { firstTop: rects[0]!.top, lastBottom: rects.at(-1)!.bottom };
    });
    const x = box.x + box.width / 2;
    return {
      above: { x, y: (toggle.y + toggle.height + lines.firstTop) / 2 },
      below: { x, y: (lines.lastBottom + memory.y) / 2 },
    };
  };

  await test.step("Given: a card with a short front, at 390x844", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, "list", { page: "card" });
    await expect(answer).toContainText("Hola");
  });
  for (const side of ["above", "below"] as const) {
    const point = await test.step("Given: the front is shown", async () => {
      await page.getByRole("button", { name: "Front", exact: true }).click();
      await expect(front).toContainText("Hello");
      await expect(answer).toHaveCount(0);
      return (await blankPoints())[side];
    });
    await test.step(`When: tap the blank area ${side} the front`, () => page.mouse.click(point.x, point.y));
    await test.step("Then: the card flips to its answer", () => expect(answer).toContainText("Hola"));
  }
});

// @case PLAYWRIGHT-CARD-VIEW-27 card-view 27 render normal
test("PLAYWRIGHT-CARD-VIEW-27 keeps the line breaks and indentation of a plain front", async ({ page }) => {
  const shownFront = () =>
    page.getByRole("button", { name: "Card front", exact: true }).evaluate((element: HTMLElement) => element.innerText);
  const threeLines = "What does this print?\nfor i in range(3):\n    print(i)";
  await test.step("Given: a card whose plain front has three lines, the last one indented", () =>
    start(page, "multiline-front", { page: "card" }));
  await test.step("When: the card view shows the front", () =>
    page.getByRole("button", { name: "Front", exact: true }).click());
  await test.step("Then: the front shows three lines with the indentation", () =>
    expect.poll(shownFront).toBe(threeLines));
  await test.step("When: Deck View opens the same card", async () => {
    await call(page, "navigate", "/deck/browse-deck/view");
    await expect(page.getByRole("slider", { name: "Viewing progress" })).toBeVisible();
  });
  await test.step("Then: the front shows the same three lines", () => expect.poll(shownFront).toBe(threeLines));
});

// @case PLAYWRIGHT-CARD-VIEW-13 card-view 13 render normal
test("PLAYWRIGHT-CARD-VIEW-13 marks Markdown list items with a disc and a number", async ({ page }) => {
  const answer = page.getByRole("region", { name: "Card answer" });
  const marker = (item: Locator) => item.evaluate((element) => getComputedStyle(element).listStyleType);

  await test.step("Given: a math Deck card whose answer has an unordered and an ordered list", () =>
    start(page, "lists", { page: "card" }));
  await test.step("When: the card view shows the answer", () => expect(answer).toContainText("apple"));
  await test.step("Then: bullets mark the unordered items and numbers mark the ordered items", async () => {
    expect(await marker(answer.getByRole("listitem").filter({ hasText: "apple" }))).toBe("disc");
    expect(await marker(answer.getByRole("listitem").filter({ hasText: "first" }))).toBe("decimal");
  });
});

// @case PLAYWRIGHT-CARD-VIEW-14 card-view 14 interaction normal
test("PLAYWRIGHT-CARD-VIEW-14 shows a math answer without a blank gap and wheels a wide formula sideways inside the card", async ({
  page,
}) => {
  const answer = page.getByRole("region", { name: "Card answer" });
  const paragraph = answer.getByRole("paragraph").filter({ hasText: "ends here." });
  const left = async () => (await paragraph.boundingBox())!.x;
  let before = 0;
  await test.step("Given: a 390x844 card view shows a math answer that opens with a wide inline formula", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, "wide-math", { page: "card" });
    await expect(paragraph).toBeVisible();
    before = await left();
  });
  await test.step("When: the pointer wheels sideways over the inline formula", async () => {
    const box = (await paragraph.boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + box.height / 2);
    await page.mouse.wheel(300, 0);
  });
  await test.step("Then: the formula scrolls inside the answer, the page stays put, and no blank line leads", async () => {
    await expect.poll(left).toBeLessThan(before);
    const overflow = await page.evaluate(
      () => document.scrollingElement!.scrollWidth - document.scrollingElement!.clientWidth
    );
    expect(overflow).toBe(0);
    const region = (await answer.boundingBox())!;
    const first = (await paragraph.boundingBox())!;
    // At 390px the card insets its content about equally from the top and the left edge; an empty line box
    // above the first block would push the first line about 22px lower.
    expect(Math.abs(first.y - region.y - (before - region.x))).toBeLessThan(10);
  });
});

for (const theme of ["light", "dark"] as const) {
  // @case PLAYWRIGHT-CARD-VIEW-50 card-view 50 interaction normal
  // @title Reach the right end of a long formula on its own line at 320px
  test(`PLAYWRIGHT-CARD-VIEW-50 reaches the right end of a long ${theme} formula on its own line at 320px`, async ({
    page,
  }) => {
    const answer = page.getByRole("region", { name: "Card answer" });
    const before = answer.getByText("Before the formula.", { exact: true });
    const formula = answer.locator(".katex-display");
    const end = formula.locator(".katex-html").getByText("total", { exact: true });
    const pageOverflow = () =>
      page.evaluate(() => document.scrollingElement!.scrollWidth - document.scrollingElement!.clientWidth);
    let left = 0;
    await test.step("Given: a 320x568 screen", () => page.setViewportSize({ width: 320, height: 568 }));
    await test.step("When: the card view shows an answer with a long formula on its own line in the light or dark theme", async () => {
      await start(page, "display-math", { page: "card", dark: String(theme === "dark") });
      await expect(before).toBeVisible();
      await expect(answer).toHaveCSS("color-scheme", theme);
      // A font that arrives after the scroll would widen the formula and move its end away.
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
    });
    await test.step("Then: the formula starts below the text, its right end is out of sight and the page is not wider", async () => {
      const text = (await before.boundingBox())!;
      left = text.x;
      expect((await formula.boundingBox())!.y).toBeGreaterThanOrEqual(text.y + text.height);
      await expect(end).not.toBeInViewport();
      expect(await pageOverflow()).toBe(0);
    });
    await test.step("When: the pointer wheels sideways over the formula", async () => {
      await formula.hover();
      await page.mouse.wheel(3000, 0);
    });
    await test.step("Then: its right end is readable, and neither the text above nor the page has moved sideways", async () => {
      // The browser scrolls by whole pixels, so a fraction of the last letter may stay cut off.
      await expect(end).toBeInViewport({ ratio: 0.9 });
      expect((await before.boundingBox())!.x).toBe(left);
      expect(await pageOverflow()).toBe(0);
      for (const part of [before, end]) expect((await controlContrast(part)).text).toBeGreaterThanOrEqual(4.5);
    });
  });

  // @case PLAYWRIGHT-CARD-VIEW-51 card-view 51 render error
  // @title Keep the text around mistyped formulas
  test(`PLAYWRIGHT-CARD-VIEW-51 keeps the text around mistyped formulas in the ${theme} theme`, async ({ page }) => {
    const answer = page.getByRole("region", { name: "Card answer" });
    const mistyped = answer.locator(".katex-error");
    const paragraphs = answer.getByRole("paragraph");
    await test.step("Given: a card whose answer has an unfinished formula in a sentence, a correct one in the next sentence and an unfinished one on its own line", () =>
      start(page, "mistyped-math", { page: "card", dark: String(theme === "dark") }));
    await test.step("When: the card view shows the answer in the light or dark theme", async () => {
      await expect(answer).toBeVisible();
      await expect(answer).toHaveCSS("color-scheme", theme);
    });
    await test.step("Then: each unfinished formula shows as it was typed, and the correct one is drawn", async () => {
      await expect(mistyped).toHaveText(["\\frac{1}{", "\\sqrt{2"]);
      await expect(answer.locator(".katex")).toHaveCount(1);
      await expect(answer.locator(".katex")).toBeVisible();
    });
    await test.step("Then: every sentence around them is complete and stands out from the background", async () => {
      await expect(paragraphs).toHaveText([
        "The area \\frac{1}{ stays readable.",
        /^A correct .+ follows\.$/,
        "Last line.",
      ]);
      for (const part of [...(await paragraphs.all()), ...(await mistyped.all())]) {
        await expect(part).toBeVisible();
        expect((await controlContrast(part)).text).toBeGreaterThanOrEqual(4.5);
      }
    });
  });
}

// @case PLAYWRIGHT-CARD-VIEW-15 card-view 15 interaction normal
test("PLAYWRIGHT-CARD-VIEW-15 scrolls a long math answer with one wheel tick when its last line has a fraction", async ({
  page,
}) => {
  const answer = page.getByRole("region", { name: "Card answer" });
  const first = answer.getByRole("paragraph").filter({ hasText: "ends here." });
  const top = async () => (await first.boundingBox())!.y;
  let before = 0;
  await test.step("Given: a 390x844 card view shows a long math answer whose last line has an inline fraction", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, "wide-math", { page: "card" });
    await expect(answer.getByRole("paragraph").filter({ hasText: "Last line with" })).toBeAttached();
    before = await top();
  });
  await test.step("When: the pointer wheels down once over the middle of the answer", async () => {
    await page.mouse.move(195, 422);
    await page.mouse.wheel(0, 100);
  });
  await test.step("Then: the answer scrolls by about one wheel step", () => expect.poll(top).toBeLessThan(before - 50));
});

for (const [app, system] of [
  ["light", "dark"],
  ["dark", "light"],
] as const) {
  // @case PLAYWRIGHT-CARD-VIEW-16 card-view 16 render normal
  // @title Draw task list checkboxes in the app's theme
  test(`PLAYWRIGHT-CARD-VIEW-16 draws task list checkboxes in the ${app} app theme on a ${system} system`, async ({
    page,
  }) => {
    await test.step("Given: the system theme differs from the app theme", () =>
      page.emulateMedia({ colorScheme: system }));
    await test.step("When: the card view shows a task list", () =>
      start(page, "lists", { page: "card", dark: String(app === "dark") }));
    await test.step("Then: its checkboxes follow the app theme", async () => {
      const checkboxes = page.getByRole("region", { name: "Card answer" }).getByRole("checkbox");
      await expect(checkboxes).toHaveCount(2);
      for (const checkbox of await checkboxes.all()) await expect(checkbox).toHaveCSS("color-scheme", app);
    });
  });
}

// @case PLAYWRIGHT-CARD-VIEW-47 card-view 47 render normal
test("PLAYWRIGHT-CARD-VIEW-47 enlarges every part of a math answer with the text size", async ({ page }) => {
  const answer = page.getByRole("region", { name: "Card answer" });
  const fontSizes = () =>
    Promise.all(
      [
        answer.getByText("Selectable answer text.", { exact: true }),
        answer.locator("pre code"),
        answer.locator(".katex-display .katex"),
        answer.getByText("Footnote answer.", { exact: false }),
      ].map((part) =>
        part.evaluate((element) => Math.round(Number.parseFloat(getComputedStyle(element).fontSize) * 100) / 100)
      )
    );
  await test.step("Given: the card view shows a math answer with a code block, a formula and a footnote", async () => {
    await start(page, "preview-rich", { page: "card" });
    await expect(answer).toContainText("Selectable answer text.");
    expect(await fontSizes()).toEqual([16, 13.6, 19.36, 12]);
  });
  await test.step("When: the text size is raised to 200%", () =>
    page.addStyleTag({ content: "html { font-size: 200%; }" }));
  await test.step("Then: the text, the code block, the formula and the footnote are all twice as large", async () => {
    expect(await fontSizes()).toEqual([32, 27.2, 38.72, 24]);
  });
});

for (const [kind, variant, text, selected] of [
  ["plain", "plain-backs", "短い答え", "短い"],
  ["code", "wide-code", "print(", "print"],
  ["Markdown", "preview-rich", "Selectable answer text.", "Select"],
] as const) {
  // @case PLAYWRIGHT-CARD-VIEW-49 card-view 49 interaction normal
  // @title Select answer text by dragging without flipping the card
  test(`PLAYWRIGHT-CARD-VIEW-49 selects ${kind} answer text by dragging without flipping the card`, async ({
    page,
  }) => {
    const answer = page.getByRole("region", { name: "Card answer" });
    const front = page.getByRole("button", { name: "Card front", exact: true });
    const line = { x: 0, y: 0 };
    await test.step("Given: the card view shows the plain, code or Markdown answer of the card", async () => {
      await start(page, variant, { page: "card" });
      await expect(answer).toContainText(text);
    });
    await test.step("When: the pointer drags from the start of the first line of the answer", async () => {
      const first = await answer
        .locator("pre, p")
        .first()
        .evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const { x, y, height } = range.getClientRects()[0]!;
          return { x, y: y + height / 2 };
        });
      Object.assign(line, first);
      await page.mouse.move(line.x + 1, line.y);
      await page.mouse.down();
      await page.mouse.move(line.x + 90, line.y, { steps: 10 });
      await page.mouse.up();
    });
    await test.step("Then: that text is selected and the answer stays shown", async () => {
      expect(await page.evaluate(() => window.getSelection()?.toString())).toContain(selected);
      await expect(answer).toContainText(text);
      await expect(front).toHaveCount(0);
    });
    await test.step("When: the same line is clicked beside the selected text", () =>
      page.mouse.click(line.x + 200, line.y));
    await test.step("Then: the card flips to its front", () => expect(front).toBeVisible());
  });
}

// @case PLAYWRIGHT-CARD-VIEW-48 card-view 48 interaction normal
test("PLAYWRIGHT-CARD-VIEW-48 follows a footnote and its backlink to text below the fixed header", async ({ page }) => {
  const answer = page.getByRole("region", { name: "Card answer" });
  const reference = answer.locator("a[data-footnote-ref]");
  const footnote = answer.getByText("Footnote answer.", { exact: false });
  const gapBelowHeader = (target: Locator) =>
    target.evaluate(
      (element) =>
        element.getBoundingClientRect().top - document.querySelector("header")!.getBoundingClientRect().bottom
    );
  await test.step("Given: a 360x640 card view shows a long math answer that ends with a footnote", async () => {
    await page.setViewportSize({ width: 360, height: 640 });
    await start(page, "preview-rich", { page: "card" });
    await expect(footnote).not.toBeInViewport();
  });
  await test.step("When: the footnote reference is clicked", () => reference.click());
  await test.step("Then: the whole footnote shows below the header", async () => {
    await expect(footnote).toBeInViewport({ ratio: 1 });
    expect(await gapBelowHeader(footnote)).toBeGreaterThanOrEqual(0);
  });
  await test.step("When: the link back to the reference is clicked", () =>
    answer.getByRole("link", { name: "Back to reference 1", exact: true }).click());
  await test.step("Then: the reference shows below the header", async () => {
    await expect(reference).toBeInViewport({ ratio: 1 });
    expect(await gapBelowHeader(reference)).toBeGreaterThanOrEqual(0);
  });
  await test.step("When: ordinary answer text is clicked", () =>
    answer.getByText("Selectable answer text.", { exact: true }).click());
  await test.step("Then: the card flips to its front", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Reading card");
    await expect(answer).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-DECK-VIEW-01 deck-view 53 interaction normal
test("PLAYWRIGHT-DECK-VIEW-01 browses only this Deck independently of due dates", async ({ page }) => {
  await test.step("Given: an unstudied card, a future review card and another Deck's card", () =>
    start(page, "order", { page: "deck" }));
  await test.step("When: Hello's front is opened", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
    await page.getByRole("button", { name: "Card front", exact: true }).click();
  });
  await test.step("Then: Hello's answer appears", () =>
    expect(page.getByRole("region", { name: "Card answer" })).toContainText("Hola"));
  await test.step("When: the answer is flipped and Next is selected", async () => {
    await page.getByText("Hola", { exact: true }).click();
    await page.getByRole("button", { name: "Next card", exact: true }).click();
  });
  await test.step("Then: the future card is second of two and excludes the other Deck", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "2 of 2");
    await expect(page.getByText("Other prompt", { exact: true })).toHaveCount(0);
  });
  await test.step("When: Second is flipped", () =>
    page.getByRole("button", { name: "Card front", exact: true }).click());
  await test.step("Then: its own answer appears", () =>
    expect(page.getByRole("region", { name: "Card answer" })).toContainText("Second answer"));
});

// @case PLAYWRIGHT-DECK-VIEW-02 deck-view 54 render normal
test("PLAYWRIGHT-DECK-VIEW-02 explains an empty Deck and returns to Decks", async ({ page }) => {
  await test.step("Given: no cards in the viewed Deck", () => start(page, "deck-empty", { page: "deck" }));
  await test.step("When: Deck View renders", async () => {});
  await test.step("Then: empty copy appears without a card or a loading icon", async () => {
    await expect(page.getByRole("heading", { name: "No cards yet" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toHaveCount(0);
    await expect(stateIcon(page, "No cards yet")).toHaveCSS("animation-name", "none");
  });
  await test.step("When: Back to deck list is chosen", () =>
    page.getByRole("button", { name: "Back to deck list" }).click());
  await test.step("Then: the Deck list opens", () =>
    expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible());
});

// @case PLAYWRIGHT-DECK-VIEW-03 deck-view 55 interaction normal
test("PLAYWRIGHT-DECK-VIEW-03 distinguishes unmatched filters from no cards and clears them", async ({ page }) => {
  await test.step("Given: a Deck has cards but none match missing", () =>
    start(page, "deck-unmatched", { page: "deck" }));
  await test.step("When: Deck View renders", async () => {});
  await test.step("Then: the unmatched explanation and return action appear without a loading icon", async () => {
    await expect(page.getByRole("heading", { name: "No cards match the current filters." })).toBeVisible();
    await expect(page.getByText("No cards yet", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Back to deck list" })).toBeEnabled();
    await expect(stateIcon(page, "No cards match the current filters.")).toHaveCSS("animation-name", "none");
  });
  await test.step("When: Clear filters is chosen", () => page.getByRole("button", { name: "Clear filters" }).click());
  await test.step("Then: viewing starts at the first of all five cards", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "1 of 5");
  });
  await test.step("When: the Card List of the same Deck opens", () => call(page, "navigate", "/deck/browse-deck"));
  await test.step("Then: it shows all five cards without the filter", () =>
    expect(page.getByRole("article")).toHaveCount(5));
});

// @case PLAYWRIGHT-CARD-PLAYER-01 deck-view 1 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-02 deck-view 2 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-09 deck-view 9 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-01 PLAYWRIGHT-CARD-PLAYER-02 PLAYWRIGHT-CARD-PLAYER-09 reads, selects and edge-scrolls a long answer without moving cards", async ({
  page,
}) => {
  const answer = page.getByRole("region", { name: "Card answer" });
  await test.step("Given: a long raw answer is open in reading mode", async () => {
    await start(page, "reading", { page: "deck" });
    await page.getByRole("button", { name: "Card front", exact: true }).click();
    await call(page, "readingMode");
    await scrollable(answer);
  });
  await test.step("When: the answer is scrolled then dragged vertically", async () => {
    await answer.evaluate((element) => {
      element.scrollTop = 100;
      element.dispatchEvent(new Event("scroll"));
    });
    await expect.poll(() => answer.evaluate((element) => element.scrollTop)).toBe(100);
    await drag(answer, 0, 80);
  });
  await test.step("Then: the same answer remains", async () => {
    await expect(answer).toContainText("Paragraph 1:");
    await expect(page.getByText("Second answer", { exact: true })).toHaveCount(0);
  });
  await test.step("When: a text selection is dragged vertically", async () => {
    await answer.evaluate((element) => {
      const text = element.querySelector("pre")!.firstChild!;
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, 12);
      window.getSelection()!.removeAllRanges();
      window.getSelection()!.addRange(range);
    });
    await drag(answer, 0, 40);
  });
  await test.step("Then: the exact selection and answer remain without exiting", async () => {
    expect(await page.evaluate(() => window.getSelection()!.toString())).toBe("Paragraph 1:");
    await expect(answer).toBeVisible();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toHaveCount(0);
  });
  let before = 0;
  await test.step("Given: text selection has been cleared", async () => {
    await page.evaluate(() => window.getSelection()!.removeAllRanges());
    before = await answer.evaluate((element) => element.scrollTop);
  });
  await test.step("When: an edge receives a wheel event", () =>
    page.getByRole("button", { name: "Swipe right", exact: true }).dispatchEvent("wheel", { deltaY: 100 }));
  await test.step("Then: that answer scrolls without advancing", async () => {
    await expect.poll(() => answer.evaluate((element) => element.scrollTop)).toBeGreaterThan(before);
    await expect(answer).toContainText("Paragraph 1:");
    await expect(page.getByText("Second answer", { exact: true })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-PLAYER-03 deck-view 3 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-14 deck-view 14 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-03 PLAYWRIGHT-CARD-PLAYER-14 separates Space playback, taps and swipe keyboard controls", async ({
  page,
}) => {
  await test.step("Given: Hello is on its front", async () => {
    await start(page, "list", { page: "deck" });
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
  });
  await test.step("When: Space starts playback", () => page.keyboard.press("Space"));
  await test.step("Then: playback is pressed while the front remains", async () => {
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
  });
  await test.step("When: the front is tapped", () =>
    page.getByRole("button", { name: "Card front", exact: true }).click());
  await test.step("Then: the answer appears", () =>
    expect(page.getByRole("region", { name: "Card answer" })).toContainText("Hola"));
  await test.step("When: the answer is tapped then b toggles swipe controls", async () => {
    await page.getByText("Hola", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
    await page.keyboard.press("b");
  });
  await test.step("Then: only swipe controls are hidden without moving or pausing", async () => {
    await expect(page.getByRole("button", { name: "Next card", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
    await expect(page.getByRole("slider")).toHaveValue("0");
  });
});

// @case PLAYWRIGHT-CARD-PLAYER-04 deck-view 4 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-06 deck-view 6 render normal
// @case PLAYWRIGHT-CARD-PLAYER-07 deck-view 7 render normal
// @case PLAYWRIGHT-CARD-PLAYER-08 deck-view 8 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-04 PLAYWRIGHT-CARD-PLAYER-06 PLAYWRIGHT-CARD-PLAYER-07 PLAYWRIGHT-CARD-PLAYER-08 keeps answer chrome and edge navigation independent", async ({
  page,
}) => {
  await test.step("Given: Second is displayed with front editing and details", async () => {
    await start(page, "list", { page: "deck" });
    await page.getByRole("button", { name: "Next card", exact: true }).click();
    await expect(page.getByRole("link", { name: "Edit card" })).toBeVisible();
    await expect(page.getByText("Not studied yet", { exact: true })).toBeVisible();
  });
  await test.step("When: Second's answer opens", () =>
    page.getByRole("button", { name: "Card front", exact: true }).click());
  await test.step("Then: answer hides front-only editing and details", async () => {
    await expect(page.getByRole("region", { name: "Card answer" })).toContainText("Second answer");
    await expect(page.getByRole("link", { name: "Edit card" })).toHaveCount(0);
    await expect(page.getByText("Not studied yet", { exact: true })).toHaveCount(0);
  });
  await test.step("When: right edge is activated", () =>
    page.getByRole("button", { name: "Swipe right", exact: true }).click());
  await test.step("Then: Third's front appears", () =>
    expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Third"));
  await test.step("When: Third's answer then its left edge are activated", async () => {
    await page.getByRole("button", { name: "Card front", exact: true }).click();
    await page.getByRole("button", { name: "Swipe left", exact: true }).click();
  });
  await test.step("Then: Second's front returns", () =>
    expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second"));
  await test.step("When: Second's answer content is tapped", async () => {
    await page.getByRole("button", { name: "Card front", exact: true }).click();
    await page.getByText("Second answer", { exact: true }).click();
  });
  await test.step("Then: Second flips without advancing", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
    await expect(page.getByRole("slider")).toHaveValue("1");
  });
  await test.step("When: swipe controls are hidden through viewing settings", async () => {
    await page.getByRole("button", { name: "Open card actions" }).click();
    await page.getByRole("button", { name: "Swipe controls", exact: true }).click();
    await page.getByRole("button", { name: "Close card actions" }).click();
    await page.getByRole("button", { name: "Card front", exact: true }).click();
    await page.getByRole("button", { name: "Swipe right", exact: true }).click();
  });
  await test.step("Then: the allowed answer edge still advances to Third", () =>
    expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Third"));
  await test.step("When: the next answer's left edge is activated", async () => {
    await page.getByRole("button", { name: "Card front", exact: true }).click();
    await page.getByRole("button", { name: "Swipe left", exact: true }).click();
  });
  await test.step("Then: it returns to Second", () =>
    expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second"));
});

// @case PLAYWRIGHT-CARD-PLAYER-05 deck-view 5 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-10 deck-view 10 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-11 deck-view 11 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-15 deck-view 15 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-05 PLAYWRIGHT-CARD-PLAYER-10 PLAYWRIGHT-CARD-PLAYER-11 PLAYWRIGHT-CARD-PLAYER-15 toggles individual viewing settings and restores help", async ({
  page,
}) => {
  const actions = () => page.getByRole("button", { name: "Open card actions" }).click();
  const close = () => page.getByRole("button", { name: "Close card actions" }).click();
  await test.step("Given: the Page is showing Hello", async () => {
    await start(page, "list", { page: "deck" });
    await actions();
  });
  await test.step("When: Edit link is hidden", async () => {
    await page.getByRole("button", { name: "Edit link", exact: true }).click();
    await close();
  });
  await test.step("Then: editing is hidden and content unchanged", async () => {
    await expect(page.getByRole("link", { name: "Edit card" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
  });
  await test.step("When: Edit link is restored", async () => {
    await actions();
    await page.getByRole("button", { name: "Edit link", exact: true }).click();
    await close();
  });
  await test.step("Then: Edit card is visible", () =>
    expect(page.getByRole("link", { name: "Edit card" })).toBeVisible());
  await test.step("When: Card details is hidden", async () => {
    await actions();
    await page.getByRole("button", { name: "Card details", exact: true }).click();
  });
  await test.step("Then: details are absent while playback remains selected", async () => {
    await expect(page.getByText("Not studied yet", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Playback controls", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });
  await test.step("When: Swipe controls is hidden", () =>
    page.getByRole("button", { name: "Swipe controls", exact: true }).click());
  await test.step("Then: playback alone remains", async () => {
    await expect(page.getByRole("button", { name: "Next card", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  });
  await test.step("When: Playback controls is hidden", () =>
    page.getByRole("button", { name: "Playback controls", exact: true }).click());
  await test.step("Then: Play disappears without changing the card", async () => {
    await expect(page.getByRole("button", { name: "Play", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
  });
  await test.step("When: Card details is restored and Help hidden", async () => {
    await page.getByRole("button", { name: "Card details", exact: true }).click();
    await expect(page.getByText("Not studied yet", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Help button", exact: true }).click();
    await close();
  });
  await test.step("Then: the help shortcut is absent", () =>
    expect(page.getByRole("button", { name: "Open viewing help" })).toHaveCount(0));
  await test.step("When: Help is restored and opened", async () => {
    await actions();
    await page.getByRole("button", { name: "Help button", exact: true }).click();
    await close();
    await page.getByRole("button", { name: "Open viewing help" }).click();
  });
  await test.step("Then: the real Viewing controls dialog opens", async () => {
    await expect(page.getByRole("dialog", { name: "Viewing controls" })).toBeVisible();
  });
  await test.step("When: Escape closes the help dialog", () => page.keyboard.press("Escape"));
  await test.step("Then: the dialog disappears and the same card remains visible", async () => {
    await expect(page.getByRole("dialog", { name: "Viewing controls" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
  });
});

for (const { width, height, size } of [
  { width: 390, height: 844, size: 175 },
  { width: 390, height: 844, size: 200 },
  { width: 320, height: 568, size: 150 },
  { width: 320, height: 568, size: 200 },
]) {
  // @case PLAYWRIGHT-CARD-PLAYER-55 deck-view 83 interaction normal
  // @title Keep the toolbar and bottom controls apart with large text
  test(`PLAYWRIGHT-CARD-PLAYER-55 keeps the toolbar and bottom controls apart at ${size}% text on a ${width}x${height} screen`, async ({
    page,
  }) => {
    const toolbar = page.getByTestId("toolbar-shortcuts").locator("..").locator("button, a");
    const controls = toolbar.or(page.getByRole("group", { name: "Swipe actions", exact: true }).getByRole("button"));
    const expectApart = async () => {
      const boxes = await controls.evaluateAll((elements) =>
        elements.map((element) => {
          const { left, right, top, bottom, width } = element.getBoundingClientRect();
          return { left, right, top, bottom, width };
        })
      );
      for (const [index, a] of boxes.entries()) {
        expect(a.width).toBeGreaterThanOrEqual(44);
        expect(a.left).toBeGreaterThanOrEqual(0);
        expect(a.right).toBeLessThanOrEqual(width);
        for (const b of boxes.slice(index + 1))
          expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
      }
    };
    await test.step("Given: the front of a card is open in Deck View with every shortcut shown", async () => {
      await page.setViewportSize({ width, height });
      await start(page, "list", { page: "deck" });
      await expect(controls).toHaveCount(9);
    });
    await test.step("When: the text size is raised", () =>
      page.addStyleTag({ content: `html { font-size: ${size}%; }` }));
    await test.step("Then: the controls stay on screen, at least 44px wide, without overlapping", expectApart);
    await test.step("When: the card actions are opened", () =>
      page.getByRole("button", { name: "Open card actions", exact: true }).click());
    await test.step("Then: the shortcuts, the actions and the bottom buttons do not overlap either", async () => {
      await expect(controls).toHaveCount(12);
      await expectApart();
    });
    await test.step("When: the card actions are closed and Back to deck list is pressed", async () => {
      await page.getByRole("button", { name: "Close card actions", exact: true }).click();
      await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
    });
    await test.step("Then: the Deck list opens", () =>
      expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible());
  });
}

// @case PLAYWRIGHT-CARD-PLAYER-12 deck-view 12 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-13 deck-view 13 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-12 PLAYWRIGHT-CARD-PLAYER-13 preserves reading when its shortcut is hidden", async ({
  page,
}) => {
  const reading = page.getByRole("region", { name: "Card front text" });
  await test.step("Given: Hello has long raw front text", async () => {
    await start(page, "front-reading", { page: "deck" });
    await expect(page.getByRole("button", { name: "View mode", exact: true })).toHaveAttribute("aria-pressed", "false");
  });
  await test.step("When: View mode is enabled", () =>
    page.getByRole("button", { name: "View mode", exact: true }).click());
  await test.step("Then: pressed mode and scrollable focused front appear", async () => {
    await expect(page.getByRole("button", { name: "View mode", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(reading).toBeFocused();
    await scrollable(reading);
  });
  await test.step("When: the mode shortcut is hidden through actions", async () => {
    await page.getByRole("button", { name: "Open card actions" }).click();
    await page.getByRole("button", { name: "View mode", exact: true }).click();
    await page.getByRole("button", { name: "Close card actions" }).click();
  });
  await test.step("Then: reading remains without the shortcut", async () => {
    await expect(page.getByRole("button", { name: "View mode", exact: true })).toHaveCount(0);
    await reading.evaluate((element) => {
      element.scrollTop = 100;
      element.dispatchEvent(new Event("scroll"));
    });
    await expect.poll(() => reading.evaluate((element) => element.scrollTop)).toBe(100);
    await expect(reading).toContainText("Paragraph 1:");
  });
});

// @case PLAYWRIGHT-CARD-PLAYER-16 deck-view 16 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-16 explains unavailable playback without starting it", async ({ page }) => {
  await test.step("Given: the card interval is zero", async () => {
    await start(page, "unavailable", { page: "deck" });
    await page.getByRole("button", { name: "Open card actions" }).click();
  });
  await test.step("When: the unavailable setting is inspected and activated", async () => {
    const toggle = page.getByRole("button", { name: "Playback controls", exact: true });
    await expect(toggle).toHaveAttribute("aria-disabled", "true");
    await expect(toggle).toHaveAccessibleDescription(
      "Playback controls unavailable because the card interval is set to 0"
    );
    await toggle.evaluate((element) => (element as HTMLElement).click());
  });
  await test.step("Then: no playback starts and Hello remains", async () => {
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
  });
});

for (const [variant, swipe, playback] of [
  ["swipe-only", true, false],
  ["playback-only", false, true],
  ["no-bottom", false, false],
] as const) {
  // @case PLAYWRIGHT-CARD-PLAYER-17 deck-view 17 render normal
  // @title Show only the chosen bottom controls
  test(`PLAYWRIGHT-CARD-PLAYER-17 shows only enabled groups: ${variant}`, async ({ page }) => {
    await test.step("Given: the prepared control visibility combination", () => start(page, variant, { page: "deck" }));
    await test.step("When: the Page displays Hello", () =>
      expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello"));
    await test.step("Then: only enabled bottom controls appear", async () => {
      await expect(page.getByRole("button", { name: "Next card", exact: true })).toHaveCount(swipe ? 1 : 0);
      await expect(page.getByRole("button", { name: "Play", exact: true })).toHaveCount(playback ? 1 : 0);
    });
  });
}

// @case PLAYWRIGHT-CARD-PLAYER-19 deck-view 19 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-20 deck-view 20 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-21 deck-view 21 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-19 PLAYWRIGHT-CARD-PLAYER-20 PLAYWRIGHT-CARD-PLAYER-21 accepts one primary drag and rejects middle and secondary drags with hidden buttons", async ({
  page,
}) => {
  await test.step("Given: swipe buttons are hidden and Hello is on the front", async () => {
    await start(page, "gestures", { page: "deck" });
    await expect(page.getByRole("button", { name: "Next card", exact: true })).toHaveCount(0);
  });
  await test.step("When: a primary drag includes its trailing click", () =>
    drag(page.getByRole("button", { name: "Card front", exact: true }), 100));
  await test.step("Then: exactly one next card appears on its front", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
    await expect(page.getByRole("slider")).toHaveValue("1");
    await expect(page.getByRole("region", { name: "Card answer" })).toHaveCount(0);
  });
  for (const button of [1, 2]) {
    await test.step(`When: button ${button} drags`, () =>
      drag(page.getByRole("button", { name: "Card front", exact: true }), 100, 0, button));
    await test.step("Then: the same card and position remain", async () => {
      await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
      await expect(page.getByRole("slider")).toHaveValue("1");
    });
  }
});

// @case PLAYWRIGHT-CARD-PLAYER-18 deck-view 18 interaction normal
// @case PLAYWRIGHT-CARD-PLAYER-22 deck-view 22 interaction normal
test("PLAYWRIGHT-CARD-PLAYER-18 PLAYWRIGHT-CARD-PLAYER-22 ignores vertical rating gestures and suppresses trailing answer clicks", async ({
  page,
}) => {
  await test.step("Given: Hello's browsing answer is open", async () => {
    await start(page, "list", { page: "deck" });
    await page.getByRole("button", { name: "Card front", exact: true }).click();
  });
  for (const dy of [-100, 100]) {
    await test.step(`When: the answer is dragged vertically by ${dy}`, () =>
      drag(page.getByRole("region", { name: "Card answer" }), 0, dy));
    await test.step("Then: the same answer remains without FSRS rating", async () => {
      await expect(page.getByRole("region", { name: "Card answer" })).toContainText("Hola");
      await expect(page.getByText(/FSRS D:/)).toHaveCount(0);
    });
  }
  await test.step("When: a horizontal answer drag includes its trailing click", () =>
    drag(page.getByRole("region", { name: "Card answer" }), 100));
  await test.step("Then: Second's front appears exactly once", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
    await expect(page.getByRole("slider")).toHaveValue("1");
    await expect(page.getByRole("region", { name: "Card answer" })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-PLAYER-23 deck-view 23 render normal
test("PLAYWRIGHT-CARD-PLAYER-23 distinguishes unstudied cards from numeric FSRS difficulty", async ({ page }) => {
  await test.step("Given: an unstudied and a reviewed card", async () => {
    await start(page, "difficulty", { page: "deck" });
    await expect(page.getByText("Not studied yet", { exact: true })).toBeVisible();
    await expect(page.getByText(/FSRS D:/)).toHaveCount(0);
  });
  await test.step("When: the reviewed card is selected", () =>
    page.getByRole("button", { name: "Next card", exact: true }).click());
  await test.step("Then: numeric FSRS replaces unstudied copy on Second", async () => {
    await expect(page.getByText(/FSRS D: \d/)).toBeVisible();
    await expect(page.getByText("Not studied yet", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
  });
});

for (const input of ["Enter", "Space", "pointer"]) {
  // @case PLAYWRIGHT-CARD-LIST-35 card-list 56 interaction normal
  // @title Open the answer preview
  test(`PLAYWRIGHT-CARD-LIST-35 opens a named answer and traps keyboard focus: ${input}`, async ({ page }) => {
    const opener = page.getByRole("button", { name: "View Hello", exact: true });
    const preview = page.getByRole("dialog", { name: "Hello", exact: true });
    await test.step("Given: the opener is reachable in normal Tab order", async () => {
      await start(page);
      for (let stops = 0; stops < 20; stops += 1) {
        if (await opener.evaluate((element) => element === document.activeElement)) break;
        await page.keyboard.press("Tab");
      }
      await expect(opener).toBeFocused();
    });
    await test.step("When: the selected input opens the answer", async () => {
      if (input === "pointer") await opener.click();
      else await page.keyboard.press(input);
    });
    const answer = preview.getByRole("tabpanel", { name: "Back", exact: true });
    await test.step("Then: the named preview owns focus", async () => {
      await expect(answer).toContainText("Hola");
      await expect(answer).toBeFocused();
    });
    await test.step("When: focus is requested on the inert background", () =>
      page
        .getByRole("combobox", { name: "Sort order", includeHidden: true })
        .evaluate((element) => (element as HTMLElement).focus()));
    await test.step("Then: the answer still owns focus", () => expect(answer).toBeFocused());
    for (const [key, target] of [
      ["Tab", preview.getByRole("list", { name: "Tags", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Previous card", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Show front", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Next card", exact: true })],
      ["Tab", preview.getByRole("tab", { name: "Back", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Edit", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Close card" })],
      ["Tab", answer],
      ["Tab", preview.getByRole("list", { name: "Tags", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Previous card", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Show front", exact: true })],
      ["Tab", preview.getByRole("button", { name: "Next card", exact: true })],
      ["Tab", preview.getByRole("tab", { name: "Back", exact: true })],
      ["Shift+Tab", preview.getByRole("button", { name: "Next card", exact: true })],
    ] as const) {
      await test.step(`When: ${key} traverses the modal`, () => page.keyboard.press(key));
      await test.step("Then: focus stays on the next modal control", () => expect(target).toBeFocused());
    }
    await test.step("When: page shortcuts are pressed inside the modal", async () => {
      await page.keyboard.press("s");
      await page.keyboard.press("t");
    });
    await test.step("Then: the same Card List and preview remain", async () => {
      await expect(preview).toBeVisible();
      await expect(page).toHaveURL(/\/deck\/browse-deck$/);
    });
  });
}

// @case PLAYWRIGHT-CARD-LIST-59 card-list 57 interaction normal
test("PLAYWRIGHT-CARD-LIST-59 shows one side at a time from pointer and keyboard", async ({ page }) => {
  const preview = page.getByRole("dialog", { name: "Hello", exact: true });
  const front = preview.getByRole("tab", { name: "Front", exact: true });
  const back = preview.getByRole("tab", { name: "Back", exact: true });
  const panel = preview.getByRole("tabpanel");
  await test.step("Given: a Card is open on its back", async () => {
    await start(page);
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
    await expect(back).toHaveAttribute("aria-selected", "true");
    await expect(panel).toHaveText("Hola");
  });
  await test.step("When: Front is selected with the pointer", () => front.click());
  await test.step("Then: only the front is shown", async () => {
    await expect(front).toHaveAttribute("aria-selected", "true");
    await expect(panel).toHaveCount(1);
    await expect(panel).toHaveText("Hello");
  });
  for (const [key, tab, text] of [
    ["ArrowRight", back, "Hola"],
    ["ArrowLeft", front, "Hello"],
    ["End", back, "Hola"],
    ["Home", front, "Hello"],
  ] as const) {
    await test.step(`When: ${key} is pressed on the selected tab`, () => page.keyboard.press(key));
    await test.step("Then: focus and the shown side move together", async () => {
      await expect(tab).toBeFocused();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(panel).toHaveCount(1);
      await expect(panel).toHaveText(text);
    });
  }
  await test.step("When: the Card is closed and reopened", async () => {
    await preview.getByRole("button", { name: "Close card" }).click();
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
  });
  await test.step("Then: it starts on its back again", () => expect(panel).toHaveText("Hola"));
});

// @case PLAYWRIGHT-CARD-LIST-65 card-list 64 interaction normal
test("PLAYWRIGHT-CARD-LIST-65 scrolls the text and tags together on a landscape phone", async ({ page }) => {
  const preview = page.getByRole("dialog", { name: "Reading card", exact: true });
  const tag = preview.getByRole("list", { name: "Tags", exact: true }).getByRole("listitem");
  const back = preview.getByRole("tab", { name: "Back", exact: true });
  await test.step("Given: a Card with a long back is open at 812x375", async () => {
    await page.setViewportSize({ width: 812, height: 375 });
    await start(page, "preview-rich");
    await page.getByRole("button", { name: "View Reading card", exact: true }).click();
    await expect(tag).not.toBeInViewport();
  });
  await test.step("When: the reader scrolls to its tag", () => tag.scrollIntoViewIfNeeded());
  await test.step("Then: the tag is readable while the header stays in place", async () => {
    await expect(tag).toBeInViewport();
    await expect(tag).toHaveText("reading");
    await expect(back).toBeInViewport();
    await expect(preview.getByRole("button", { name: "Close card" })).toBeInViewport();
  });
  await test.step("When: Front and then Back are selected", async () => {
    await preview.getByRole("tab", { name: "Front", exact: true }).click();
    await back.click();
  });
  await test.step("Then: the back starts at the top", () =>
    expect(preview.getByText("Selectable answer text.", { exact: true })).toBeInViewport());
});

// @case PLAYWRIGHT-CARD-LIST-60 card-list 58 interaction normal
test("PLAYWRIGHT-CARD-LIST-60 edits the shown Card without returning to its row", async ({ page }) => {
  await test.step("Given: Second is open", async () => {
    await start(page);
    await page.getByRole("button", { name: "View Second", exact: true }).click();
  });
  await test.step("When: Edit is selected", () =>
    page
      .getByRole("dialog", { name: "Second", exact: true })
      .getByRole("button", { name: "Edit", exact: true })
      .click());
  await test.step("Then: Second opens in the editor without the preview", async () => {
    await expect(page.getByRole("textbox", { name: "Back text" })).toHaveValue("Second answer");
    await page.getByRole("tab", { name: "Front", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue("Second");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-LIST-116 card-list 135 interaction normal
test("PLAYWRIGHT-CARD-LIST-116 opens the editor on the side that was shown", async ({ page }) => {
  const view = page.getByRole("button", { name: "View Second", exact: true });
  const edit = page.getByRole("dialog").getByRole("button", { name: "Edit", exact: true });
  const editorSide = (name: string) => page.getByRole("tab", { name, exact: true, selected: true });
  await test.step("Given: Second is open on its back", async () => {
    await start(page);
    await view.click();
  });
  await test.step("When: Edit is selected on the back", () => edit.click());
  await test.step("Then: the editor starts on the back", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Edit card" })).toBeVisible();
    await expect(editorSide("Back")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Back text" })).toHaveValue("Second answer");
  });
  await test.step("When: Second is opened again and Edit is selected on the front", async () => {
    await page.goBack();
    await view.click();
    await page.getByRole("button", { name: "Show front", exact: true }).click();
    await edit.click();
  });
  await test.step("Then: the editor starts on the front", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Edit card" })).toBeVisible();
    await expect(editorSide("Front")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue("Second");
  });
  await test.step("When: Edit is selected in the menu of the row", async () => {
    await page.goBack();
    await page.getByRole("button", { name: "Open actions for Second", exact: true }).click();
    await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  });
  await test.step("Then: the editor starts on the front as before", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Edit card" })).toBeVisible();
    await expect(editorSide("Front")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue("Second");
  });
});

// @case PLAYWRIGHT-CARD-LIST-62 card-list 60 interaction normal
test("PLAYWRIGHT-CARD-LIST-62 moves through the displayed order and starts each Card on its front", async ({
  page,
}) => {
  const dialog = (name: string) => page.getByRole("dialog", { name, exact: true });
  const previous = page.getByRole("button", { name: "Previous card", exact: true });
  const next = page.getByRole("button", { name: "Next card", exact: true });
  await test.step("Given: the first Card of the newest order is open on its back", async () => {
    await start(page);
    await page.getByRole("combobox", { name: "Sort order" }).selectOption("newest");
    await page.getByRole("button", { name: "View Fifth", exact: true }).click();
    await expect(dialog("Fifth").getByRole("tabpanel", { name: "Back", exact: true })).toBeVisible();
    await expect(page.getByText("1 / 5", { exact: true })).toBeVisible();
    await expect(previous).toBeDisabled();
  });
  await test.step("When: Next is pressed", () => next.press("Enter"));
  await test.step("Then: the following Card shows its front and Next keeps focus", async () => {
    await expect(dialog("Fourth").getByRole("tabpanel", { name: "Front", exact: true })).toHaveText("Fourth");
    await expect(page.getByText("2 / 5", { exact: true })).toBeVisible();
    await expect(next).toBeFocused();
  });
  await test.step("When: Next reaches the last Card", async () => {
    for (let count = 0; count < 3; count += 1) await next.press("Enter");
  });
  await test.step("Then: Next is unavailable without losing focus", async () => {
    await expect(dialog("Hello")).toBeVisible();
    await expect(page.getByText("5 / 5", { exact: true })).toBeVisible();
    await expect(next).toBeDisabled();
    await expect(next).toBeFocused();
  });
  await test.step("When: the unavailable Next and then Previous are pressed", async () => {
    await next.press("Enter");
    await previous.press("Enter");
  });
  await test.step("Then: only Previous moves", () => expect(dialog("Second")).toBeVisible());
  await test.step("When: the preview is closed", () => page.keyboard.press("Escape"));
  await test.step("Then: focus is on the visible row of the Card shown last", async () => {
    const row = page.getByRole("button", { name: "View Second", exact: true });
    await expect(row).toBeFocused();
    await expect(row).toBeInViewport();
  });
});

// @case PLAYWRIGHT-CARD-LIST-114 card-list 100 interaction normal
test("PLAYWRIGHT-CARD-LIST-114 moves between cards with the arrow keys while the text is focused", async ({ page }) => {
  const panel = page.getByRole("dialog").getByRole("tabpanel");
  const code = panel.locator("pre");
  await test.step("Given: the first of two cards is open and its back is wide code", async () => {
    await start(page, "wide-code");
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
    await expect(panel).toContainText("wide-code-");
    await expect(panel).toBeFocused();
  });
  await test.step("When: the code is focused and ArrowRight is pressed", async () => {
    await code.focus();
    await page.keyboard.press("ArrowRight");
  });
  await test.step("Then: the code scrolls sideways on the same card", async () => {
    await expect.poll(() => code.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    await expect(page.getByText("1 / 2", { exact: true })).toBeVisible();
  });
  await test.step("When: the text is focused and ArrowRight is pressed with Control, Alt, Meta and Shift", async () => {
    await panel.focus();
    for (const modifier of ["Control", "Alt", "Meta", "Shift"]) await page.keyboard.press(`${modifier}+ArrowRight`);
  });
  await test.step("Then: the same card stays open", async () => {
    await expect(panel).toBeFocused();
    await expect(panel).toContainText("wide-code-");
    await expect(page.getByText("1 / 2", { exact: true })).toBeVisible();
  });
  for (const [key, text, position] of [
    ["ArrowRight", "Second", "2 / 2"],
    ["ArrowRight", "Second", "2 / 2"],
    ["ArrowLeft", "Hello", "1 / 2"],
    ["ArrowLeft", "Hello", "1 / 2"],
  ] as const) {
    await test.step(`When: ${key} is pressed on its own`, () => page.keyboard.press(key));
    await test.step(`Then: the front of ${text} is focused at ${position}`, async () => {
      await expect(panel).toHaveText(text);
      await expect(panel).toBeFocused();
      await expect(page.getByText(position, { exact: true })).toBeVisible();
    });
  }
});

for (const [width, height] of [
  [320, 568],
  [375, 812],
] as const) {
  // @case PLAYWRIGHT-CARD-LIST-66 card-list 61 interaction normal
  // @title Switch sides from the bottom of the answer preview
  test(`PLAYWRIGHT-CARD-LIST-66 switches sides from the bottom bar at ${width}x${height}`, async ({ page }) => {
    const preview = page.getByRole("dialog", { name: "Second", exact: true });
    const panel = preview.getByRole("tabpanel");
    const showBack = preview.getByRole("button", { name: "Show back", exact: true });
    const showFront = preview.getByRole("button", { name: "Show front", exact: true });
    await test.step("Given: the reader has moved on to Second", async () => {
      await page.setViewportSize({ width, height });
      await start(page);
      await page.getByRole("button", { name: "View Hello", exact: true }).click();
      await page.getByRole("button", { name: "Next card", exact: true }).click();
      await expect(panel).toHaveText("Second");
    });
    await test.step("When: Show back is pressed", () => showBack.press("Enter"));
    await test.step("Then: only the back is shown and the control keeps focus", async () => {
      await expect(panel).toHaveCount(1);
      await expect(panel).toHaveText("Second answer");
      await expect(preview.getByRole("tab", { name: "Back", exact: true })).toHaveAttribute("aria-selected", "true");
      await expect(showFront).toBeFocused();
    });
    await test.step("When: Show front is pressed", () => showFront.press("Enter"));
    await test.step("Then: only the front is shown again", async () => {
      await expect(panel).toHaveCount(1);
      await expect(panel).toHaveText("Second");
      await expect(showBack).toBeFocused();
    });
    await test.step("Then: the control is large enough and on one line with the arrows", async () => {
      const boxes = await Promise.all(
        [
          preview.getByRole("button", { name: "Previous card", exact: true }),
          showBack,
          preview.getByRole("button", { name: "Next card", exact: true }),
        ].map((control) => control.boundingBox())
      );
      const centers = boxes.map((box) => box!.y + box!.height / 2);
      expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
      for (const box of boxes) expect(box!.height).toBeGreaterThanOrEqual(44);
    });
  });
}

for (const [width, height] of [
  [320, 568],
  [375, 812],
] as const) {
  // @case PLAYWRIGHT-CARD-LIST-67 card-list 62 render normal
  // @title Match the type size of a short answer to its front
  test(`PLAYWRIGHT-CARD-LIST-67 enlarges only a short back at ${width}x${height}`, async ({ page }) => {
    const dialog = (name: string) => page.getByRole("dialog", { name, exact: true });
    const fontSize = (target: Locator) => target.evaluate((element) => getComputedStyle(element).fontSize);
    const short = dialog("Hello").getByRole("tabpanel", { name: "Back", exact: true });
    await test.step("Given: a short back, a back over 60 characters and a back over four lines are listed", async () => {
      await page.setViewportSize({ width, height });
      await start(page, "plain-backs");
    });
    await test.step("When: the Card with the short back is opened", () =>
      page.getByRole("button", { name: "View Hello", exact: true }).click());
    let shortSize = "";
    await test.step("Then: its back needs no scrolling", async () => {
      shortSize = await fontSize(short.getByText(/^短い答え。/));
      expect(await short.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(0);
    });
    for (const name of ["Second", "Third"]) {
      await test.step(`When: the reader moves on to ${name}`, () =>
        page.getByRole("button", { name: "Next card", exact: true }).click());
      await test.step("Then: its front has the size of the short back", async () =>
        expect(await fontSize(dialog(name).getByRole("tabpanel").getByText(name, { exact: true }))).toBe(shortSize));
      await test.step("When: its back is shown", () =>
        page.getByRole("button", { name: "Show back", exact: true }).click());
      await test.step("Then: the long back keeps the body size", () =>
        expect(dialog(name).getByText(/^長い/)).toHaveCSS("font-size", "16px"));
    }
  });
}

// @case PLAYWRIGHT-CARD-LIST-64 card-list 65 interaction normal
test("PLAYWRIGHT-CARD-LIST-64 shows the study state of the opened Card", async ({ page }) => {
  const dialog = (name: string) => page.getByRole("dialog", { name, exact: true });
  const next = page.getByRole("button", { name: "Next card", exact: true });
  await test.step("Given: an unrated Card and a Card rated just now are listed", () => start(page, "difficulty"));
  await test.step("When: the unrated Card is opened", () =>
    page.getByRole("button", { name: "View Hello", exact: true }).click());
  await test.step("Then: it reports no study without an invented estimate", async () => {
    await expect(dialog("Hello").getByText("Not studied yet", { exact: true })).toBeVisible();
    await expect(dialog("Hello").getByText(/Estimated recall/)).toHaveCount(0);
  });
  await test.step("When: the rated Card is shown", () => next.click());
  await test.step("Then: its estimated recall and next review are shown", async () => {
    await expect(dialog("Second").getByText("Estimated recall: 100%", { exact: true })).toBeVisible();
    await expect(dialog("Second").getByText(/^Next review:/)).toContainText("Jul 2, 2026");
    await expect(dialog("Second").getByText(/Review due/)).toHaveCount(0);
    await expect(dialog("Second").getByText("Not studied yet", { exact: true })).toHaveCount(0);
  });
  await test.step("When: the Card is reopened after its review time", async () => {
    await page.getByRole("button", { name: "Close card" }).click();
    await page.clock.setFixedTime(Date.UTC(2026, 6, 11, 12));
    await page.getByRole("button", { name: "View Second", exact: true }).click();
  });
  await test.step("Then: the review is due and the estimate has dropped", async () => {
    await expect(dialog("Second").getByText(/^Next review:/)).toContainText("Review due");
    await expect(dialog("Second").getByText(/^Estimated recall:/)).toBeVisible();
    await expect(dialog("Second").getByText("Estimated recall: 100%", { exact: true })).toHaveCount(0);
  });
});

for (const [width, height] of [
  [320, 568],
  [375, 812],
] as const) {
  // @case PLAYWRIGHT-CARD-LIST-63 card-list 63 render normal
  // @title Show all card tags in the answer preview
  test(`PLAYWRIGHT-CARD-LIST-63 shows every tag on both sides at ${width}x${height}`, async ({ page }) => {
    const preview = page.getByRole("dialog", { name: "Hello", exact: true });
    const list = preview.getByRole("list", { name: "Tags", exact: true });
    const tags = ["A", "Business communication and presentations with international customers", "B", "Review", "Later"];
    await test.step("Given: a Card whose row cannot show all five tags", async () => {
      await page.setViewportSize({ width, height });
      await start(page, "row-long-tags");
    });
    await test.step("When: the Card is opened", () =>
      page.getByRole("button", { name: "View Hello", exact: true }).click());
    for (const side of ["Back", "Front"]) {
      await test.step(`When: ${side} is selected`, () => preview.getByRole("tab", { name: side, exact: true }).click());
      await test.step("Then: every tag is inside the tag area without scrolling", async () => {
        await expect(list.getByRole("listitem")).toHaveText(tags);
        expect(
          await list.evaluate((element) => [
            element.scrollHeight - element.clientHeight,
            element.scrollWidth - element.clientWidth,
          ])
        ).toEqual([0, 0]);
      });
    }
  });
}

for (const [width, height] of [
  [320, 568],
  [375, 812],
] as const) {
  // @case PLAYWRIGHT-CARD-LIST-61 card-list 59 render normal
  // @title Read short cards without scrolling on mobile
  test(`PLAYWRIGHT-CARD-LIST-61 fits a short Card without scrolling at ${width}x${height}`, async ({ page }) => {
    const preview = page.getByRole("dialog", { name: "Hello", exact: true });
    await test.step("Given: a phone-sized Card List", async () => {
      await page.setViewportSize({ width, height });
      await start(page);
    });
    await test.step("When: a Card with a short back is opened", () =>
      page.getByRole("button", { name: "View Hello", exact: true }).click());
    await test.step("Then: the header stays on one line", async () => {
      const boxes = await Promise.all(
        [
          preview.getByRole("tab", { name: "Back", exact: true }),
          preview.getByRole("button", { name: "Edit", exact: true }),
          preview.getByRole("button", { name: "Close card" }),
        ].map((control) => control.boundingBox())
      );
      const centers = boxes.map((box) => box!.y + box!.height / 2);
      expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
      for (const box of boxes) expect(box!.height).toBeGreaterThanOrEqual(44);
    });
    for (const side of ["Back", "Front"]) {
      await test.step(`When: ${side} is selected`, () => preview.getByRole("tab", { name: side, exact: true }).click());
      await test.step("Then: there is nothing to scroll", async () =>
        expect(
          await preview.getByRole("tabpanel").evaluate((element) => element.scrollHeight - element.clientHeight)
        ).toBeLessThanOrEqual(0));
    }
  });
}

for (const input of ["Escape", "Close card"]) {
  // @case PLAYWRIGHT-CARD-LIST-36 card-list 66 interaction normal
  // @title Close the answer preview and return to the list
  test(`PLAYWRIGHT-CARD-LIST-36 closes with ${input} without changing data or list conditions`, async ({ page }) => {
    let before: unknown;
    const opener = page.getByRole("button", { name: "View Hello", exact: true });
    await test.step("Given: an answer is open with its original entity data and list order", async () => {
      await start(page);
      before = await call(page, "getPreviewState");
      await opener.click();
      await expect(page.getByRole("dialog", { name: "Hello", exact: true })).toContainText("Hola");
    });
    await test.step("When: the selected close input is used", async () => {
      if (input === "Escape") await page.keyboard.press("Escape");
      else await page.getByRole("button", { name: input }).click();
    });
    await test.step("Then: focus and the unchanged list return", async () => {
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(opener).toBeFocused();
      await expect(page.getByRole("combobox", { name: "Sort order" })).toHaveValue("standard");
      expect(await call(page, "getPreviewState")).toBe(before);
    });
  });
}

async function richPreview(page: Page) {
  await start(page, "preview-rich");
  await page.getByRole("button", { name: "View Reading card", exact: true }).click();
  const preview = page.getByRole("dialog", { name: "Reading card", exact: true });
  const reader = preview.getByRole("tabpanel", { name: "Back", exact: true });
  await expect(reader).toBeVisible();
  return { preview, reader };
}

// @case PLAYWRIGHT-CARD-LIST-37 card-list 67 interaction normal
test("PLAYWRIGHT-CARD-LIST-37 selects answer text by dragging without dismissing", async ({ page }) => {
  let preview: Locator;
  let reader: Locator;
  await test.step("Given: an answer contains selectable text", async () => {
    ({ preview, reader } = await richPreview(page));
  });
  await test.step("When: the pointer drags across the rendered text", async () => {
    const box = await reader.getByText("Selectable answer text.", { exact: true }).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    });
    await page.mouse.move(box.x + 1, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 10 });
    await page.mouse.up();
  });
  await test.step("Then: answer text is selected within the still-open preview", async () => {
    await expect.poll(() => page.evaluate(() => window.getSelection()?.toString())).toContain("answer");
    await expect(preview).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-38 card-list 68 interaction normal
test("PLAYWRIGHT-CARD-LIST-38 follows reference, footnote and backlink inside the answer", async ({ page }) => {
  let preview: Locator;
  let reader: Locator;
  await test.step("Given: a rich answer contains an in-page reference and footnote", async () => {
    ({ preview, reader } = await richPreview(page));
  });
  await test.step("When: the reference and backlink are followed", async () => {
    await reader.getByRole("link", { name: "Reference", exact: true }).click();
    await expect(reader.getByText("Footnote answer.", { exact: false })).toBeInViewport();
    await reader.getByRole("link", { name: "Back to reference 1", exact: true }).click();
    await reader.locator("a[data-footnote-ref]").click();
    await expect(reader.getByText("Footnote answer.", { exact: false })).toBeInViewport();
    await reader.getByRole("link", { name: "Back to reference 1", exact: true }).click();
  });
  await test.step("Then: the marker is readable in the same preview", async () => {
    await expect(reader.locator("a[data-footnote-ref]")).toBeInViewport();
    await expect(preview).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-103 card-list 140 interaction normal
test("PLAYWRIGHT-CARD-LIST-103 shows a link of an unsupported type as text that keeps the answer open", async ({
  page,
}) => {
  const preview = page.getByRole("dialog", { name: "Hello", exact: true });
  const reader = preview.getByRole("tabpanel", { name: "Back", exact: true });
  const text = reader.getByText("the office", { exact: true });
  await test.step("Given: an open math answer has a phone link, a mail link and a web link", async () => {
    await start(page, "unsupported-link");
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
    await expect(text).toBeVisible();
  });
  await test.step("When: the text of the phone link is pressed", () => text.click());
  await test.step("Then: the answer stays open, and only the mail and web links are links", async () => {
    await expect(reader.getByRole("link")).toHaveText(["mail", "web"]);
    await expect(reader.getByRole("link", { name: "mail", exact: true })).toHaveAttribute(
      "href",
      "mailto:a@example.test"
    );
    await expect(text).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-39 card-list 69 interaction normal
test("PLAYWRIGHT-CARD-LIST-39 scrolls a long answer vertically using PageDown", async ({ page }) => {
  let preview: Locator;
  let reader: Locator;
  let before = 0;
  await test.step("Given: a long answer is open", async () => {
    ({ preview, reader } = await richPreview(page));
    await scrollable(reader);
  });
  await test.step("When: the focused reader receives PageDown", async () => {
    await reader.focus();
    before = await reader.evaluate((element) => element.scrollTop);
    await page.keyboard.press("PageDown");
  });
  await test.step("Then: that reader scrolls and the preview stays open", async () => {
    await expect.poll(() => reader.evaluate((element) => element.scrollTop)).toBeGreaterThan(before);
    await expect(preview).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-83 card-list 150 interaction normal
test("PLAYWRIGHT-CARD-LIST-83 renders a math front as formulas and scrolls a wide one using ArrowRight", async ({
  page,
}) => {
  const preview = page.getByRole("dialog", { name: /^Simplify/ });
  const front = preview.getByRole("tabpanel", { name: "Front", exact: true });
  const wide = front.locator(".katex-display");
  await test.step("Given: a card of a math deck with formulas on its front is open on its back", async () => {
    await start(page, "math-front");
    await page.getByRole("button", { name: /^View Simplify/ }).click();
    await expect(preview.getByRole("tabpanel", { name: "Back", exact: true })).toHaveText("Hola");
  });
  await test.step("When: Front is selected", () => preview.getByRole("tab", { name: "Front", exact: true }).click());
  await test.step("Then: both formulas are drawn without their notation", async () => {
    await expect(front.locator(".katex")).toHaveCount(2);
    await expect(wide).toBeVisible();
    await expect(front).not.toContainText("$");
  });
  await test.step("When: the wide formula is focused and ArrowRight is pressed", async () => {
    await wide.focus();
    await expect(wide).toBeFocused();
    await page.keyboard.press("ArrowRight");
  });
  await test.step("Then: the formula scrolls sideways on the same side of the card", async () => {
    await expect.poll(() => wide.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    await expect(front).toBeVisible();
  });
});

for (const [id, selector] of [
  ["PLAYWRIGHT-CARD-LIST-40", "pre"],
  ["PLAYWRIGHT-CARD-LIST-41", ".katex-display"],
] as const) {
  // @case PLAYWRIGHT-CARD-LIST-40 card-list 70 interaction normal
  // @case PLAYWRIGHT-CARD-LIST-41 card-list 71 interaction normal
  test(`${id} scrolls wide ${selector === "pre" ? "code" : "math"} using ArrowRight`, async ({ page }) => {
    let preview: Locator;
    let target: Locator;
    await test.step("Given: a wide answer renderer is open", async () => {
      const result = await richPreview(page);
      preview = result.preview;
      target = result.reader.locator(selector);
    });
    await test.step("When: the renderer is focused and ArrowRight is pressed", async () => {
      await target.focus();
      await expect(target).toBeFocused();
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: its own horizontal position changes without closing the answer", async () => {
      await expect.poll(() => target.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
      await expect(preview).toBeVisible();
    });
  });
}

// @case PLAYWRIGHT-CARD-LIST-43 card-list 73 interaction error
test("PLAYWRIGHT-CARD-LIST-43 recovers from a missing Deck route", async ({ page }) => {
  await test.step("Given: the requested Deck is absent", () => start(page, "list", { missing: "1" }));
  await test.step("When: its missing route renders", () =>
    expect(page.getByRole("heading", { level: 1, name: "Deck not found" })).toBeVisible());
  await test.step("When: Go home is chosen", () => page.getByRole("button", { name: "Go home" }).click());
  await test.step("Then: the Deck list is reached", async () => {
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Decks", exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-44 card-list 74 interaction normal
test("PLAYWRIGHT-CARD-LIST-44 cancels deletion and restores the exact trigger without changing data", async ({
  page,
}) => {
  let before: unknown;
  const trigger = page.getByRole("button", { name: "Open actions for Hello", exact: true });
  await test.step("Given: Hello's irreversible deletion is being confirmed", async () => {
    await start(page);
    before = await call(page, "getPreviewState");
    await trigger.click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toContainText("Hello");
    await expect(page.getByRole("alertdialog")).toContainText("cannot be undone");
  });
  await test.step("When: Cancel is selected", () =>
    page.getByRole("alertdialog").getByRole("button", { name: "Cancel", exact: true }).click());
  await test.step("Then: focus returns and the original Card remains unchanged", async () => {
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await call(page, "getPreviewState")).toBe(before);
  });
});

for (const filtered of [false, true]) {
  // @case PLAYWRIGHT-CARD-LIST-26 card-list 47 interaction normal
  // @title Sort by most recently added
  // @case PLAYWRIGHT-CARD-LIST-27 card-list 48 interaction normal
  // @title Switch back to the standard order
  // @case PLAYWRIGHT-CARD-LIST-28 card-list 49 interaction normal
  // @title Keep previews and row actions attached to the sorted card
  test(`PLAYWRIGHT-CARD-LIST-26 PLAYWRIGHT-CARD-LIST-27 PLAYWRIGHT-CARD-LIST-28 stable sorting ${filtered ? "with" : "without"} a filter`, async ({
    page,
  }) => {
    let before: unknown;
    const sort = page.getByRole("combobox", { name: "Sort order" });
    const standard = ["oldest question", "newest question", ...(filtered ? [] : ["tied question"])];
    const newest = ["newest question", ...(filtered ? [] : ["tied question"]), "oldest question"];
    const expectOrder = async (names: string[]) => {
      await expect(page.getByRole("button", { name: /^View / })).toHaveCount(names.length);
      for (const [index, name] of names.entries())
        await expect(page.getByRole("button", { name: /^View / }).nth(index)).toHaveAccessibleName(`View ${name}`);
    };
    await test.step("Given: distinct creation times, stable ties and a running session", async () => {
      await start(page, filtered ? "sort-filtered" : "sort");
      await expectOrder(standard);
      before = await call(page, "getPreviewState");
      await sort.focus();
    });
    await test.step("When: newest order is chosen using the keyboard", async () => {
      await sort.press("n");
      await page.keyboard.press("Tab");
    });
    await test.step("Then: creation time sorts with stable ties and the same count", async () => {
      await expect(sort).toHaveValue("newest");
      await expectOrder(newest);
      await expect(page.getByText(`${newest.length} cards`, { exact: true })).toBeVisible();
    });
    await test.step("When: the oldest Card is previewed and closed", async () => {
      await page.getByRole("button", { name: "View oldest question", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "oldest question", exact: true })).toContainText("oldest answer");
      await page.getByRole("button", { name: "Close card" }).click();
    });
    await test.step("Then: sorting and all Entity, preferences and session data remain unchanged", async () => {
      await expect(sort).toHaveValue("newest");
      expect(await call(page, "getPreviewState")).toBe(before);
    });
    await test.step("When: Standard is restored by keyboard", async () => {
      await sort.focus();
      await sort.press("s");
      await page.keyboard.press("Tab");
    });
    await test.step("Then: the standard relative order and data return", async () => {
      await expect(sort).toHaveValue("standard");
      await expectOrder(standard);
      expect(await call(page, "getPreviewState")).toBe(before);
    });
  });
}

// @case PLAYWRIGHT-CARD-LIST-31 card-list 52 interaction normal
// @title Reset sorting on departure or deck change
test("PLAYWRIGHT-CARD-LIST-31 resets sorting after leaving and returning through browser history", async ({ page }) => {
  let before: unknown;
  const sort = page.getByRole("combobox", { name: "Sort order" });
  await test.step("Given: newest order is selected", async () => {
    await start(page, "sort");
    await sort.selectOption("newest");
    before = await call(page, "getPreviewState");
  });
  await test.step("When: tango navigates home and browser Back returns", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await page.goBack();
  });
  await test.step("Then: sorting resets to Standard without changing data", async () => {
    await expect(sort).toHaveValue("standard");
    expect(await call(page, "getPreviewState")).toBe(before);
  });
});

async function expectList(page: Page, names: readonly string[]) {
  await expect(page.getByRole("button", { name: /^View / })).toHaveCount(names.length);
  for (const name of names) await expect(page.getByRole("button", { name: `View ${name}`, exact: true })).toBeVisible();
  await expect(
    page.getByText(`${names.length} ${names.length === 1 ? "card" : "cards"}`, { exact: true })
  ).toBeVisible();
}
async function expectDeckView(page: Page, names: readonly string[]) {
  const seen: string[] = [];
  for (let i = 0; i < names.length; i++) {
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", `${i + 1} of ${names.length}`);
    seen.push(await page.getByRole("button", { name: "Card front", exact: true }).innerText());
    if (i + 1 < names.length) await page.getByRole("button", { name: "Next card", exact: true }).click();
  }
  expect(seen.toSorted()).toEqual([...names].toSorted());
}
const mixedNames = ["due tagged card", "future tagged card", "new tagged card", "excluded study tag card"];
for (const scenario of [
  { tags: ["target"], all: false, names: mixedNames.slice(0, 3) },
  { tags: ["alpha", "beta"], all: true, names: ["new tagged card"] },
  { tags: ["alpha", "beta"], all: false, names: mixedNames.slice(0, 3) },
]) {
  // @case PLAYWRIGHT-DECK-VIEW-05 deck-view 57 interaction normal
  // @title Apply the browsing filter and matching mode
  test(`PLAYWRIGHT-DECK-VIEW-05 applies ${scenario.tags.join("+")} ${scenario.all ? "All" : "Any"} consistently to both browsing pages`, async ({
    page,
  }) => {
    let before: unknown;
    await test.step("Given: due, future, unstudied and study-excluded cards are available", async () => {
      await start(page, "mixed");
      await expectList(page, mixedNames);
      before = await call(page, "getNonFilterState");
    });
    await test.step("When: the scenario tags and matching mode are selected", async () => {
      await filters(page).click();
      for (const tag of scenario.tags)
        await page.getByRole("checkbox", { name: tag, exact: true }).locator("..").click();
      if (scenario.all) await page.getByRole("radio", { name: "All", exact: true }).locator("..").click();
    });
    await test.step("Then: the list contains exactly the matching cards", () => expectList(page, scenario.names));
    await test.step("When: the real router opens Deck View", () => call(page, "navigate", "/deck/browse-deck/view"));
    await test.step("Then: the same cards are viewed without other Entity changes", async () => {
      await expectDeckView(page, scenario.names);
      expect(await call(page, "getNonFilterState")).toBe(before);
    });
  });
}

// @case PLAYWRIGHT-DECK-VIEW-04 deck-view 56 interaction normal
test("PLAYWRIGHT-DECK-VIEW-04 PLAYWRIGHT-DECK-VIEW-10 isolates browsing from study conditions and other Deck filters", async ({
  page,
}) => {
  let before: unknown;
  await test.step("Given: the first Deck has All filters and another has no browsing filter", async () => {
    await start(page, "mixed-all");
    await expectList(page, ["new tagged card"]);
    before = await call(page, "getPreviewState");
  });
  await test.step("When: another Deck's list and filters open", async () => {
    await call(page, "navigate", "/deck/browse-other");
    await expectList(page, ["future only card"]);
    await filters(page).click();
  });
  await test.step("Then: Any with no checked tags is independent", async () => {
    await expect(page.getByRole("radio", { name: "Any", exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
  });
  await test.step("When: that Deck View opens", () => call(page, "navigate", "/deck/browse-other/view"));
  await test.step("Then: its future card remains available without data changes", async () => {
    await expectDeckView(page, ["future only card"]);
    expect(await call(page, "getPreviewState")).toBe(before);
  });
  await test.step("When: the original Deck is revisited", () => call(page, "navigate", "/deck/browse-deck"));
  await test.step("Then: its own All filter still applies", async () => {
    await expectList(page, ["new tagged card"]);
  });
  await test.step("When: the original filters are reopened", () => filters(page).click());
  await test.step("Then: the original All selection remains", async () => {
    await expect(page.getByRole("radio", { name: "All", exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "alpha", exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "beta", exact: true })).toBeChecked();
  });
});

// @case PLAYWRIGHT-DECK-VIEW-07 deck-view 59 interaction normal
test("PLAYWRIGHT-CARD-LIST-49 PLAYWRIGHT-DECK-VIEW-07 clears no-match conditions and restores both browsing pages", async ({
  page,
}) => {
  let before: unknown;
  await test.step("Given: two unavailable tags with All match no cards", async () => {
    await start(page, "mixed-missing");
    before = await call(page, "getNonFilterState");
    await expect(page.getByRole("heading", { name: "No cards match the active filters" })).toBeVisible();
    await expect(page.getByText("0 cards", { exact: true })).toBeVisible();
  });
  await test.step("When: the filters are opened and Clear is selected", async () => {
    await filters(page).click();
    await expect(page.getByRole("checkbox", { name: "missing", exact: true })).toBeChecked();
    await page.getByRole("button", { name: "Clear", exact: true }).click();
  });
  await test.step("Then: Any with no tags displays every Card", async () => {
    await expect(page.getByRole("radio", { name: "Any", exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
    await expectList(page, mixedNames);
  });
  await test.step("When: the cleared Deck View opens", () => call(page, "navigate", "/deck/browse-deck/view"));
  await test.step("Then: all four cards are viewable without unrelated data changes", async () => {
    await expectDeckView(page, mixedNames);
    expect(await call(page, "getNonFilterState")).toBe(before);
  });
});

// @case PLAYWRIGHT-CARD-LIST-50 card-list 80 render normal
// @case PLAYWRIGHT-CARD-LIST-51 card-list 81 interaction normal
test("PLAYWRIGHT-CARD-LIST-50 PLAYWRIGHT-CARD-LIST-51 removes the last tag assignment and individually clears the retained orphan selection", async ({
  page,
}) => {
  await test.step("Given: one of two cards has kept and only another Deck has other-only", async () => {
    await start(page, "orphan");
    await filters(page).click();
    await expect(page.getByRole("checkbox", { name: "shared", exact: true })).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: "other-only", exact: true })).toHaveCount(0);
  });
  await test.step("When: kept is selected and Deck View opened", async () => {
    await page.getByRole("checkbox", { name: "kept", exact: true }).locator("..").click();
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(1);
    await call(page, "navigate", "/deck/browse-deck/view");
  });
  await test.step("Then: exactly one matching card is viewable", () =>
    expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "1 of 1"));
  await test.step("When: the last assignment is removed through the real Card editor and saved", async () => {
    await call(page, "navigate", "/card/browse-card-0/edit");
    await page.getByRole("button", { name: "Edit tags", exact: true }).click();
    await page.getByRole("button", { name: "Remove tag 2", exact: true }).click();
    await page.getByRole("button", { name: "Close tag editor", exact: true }).click();
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(page).toHaveURL(/\/deck\/browse-deck$/);
  });
  await test.step("Then: no matching rows remain but the orphan checkbox remains checked", async () => {
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(0);
  });
  await test.step("When: filters are reopened", () => filters(page).click());
  await test.step("Then: the orphan checkbox remains checked", async () => {
    await expect(page.getByRole("checkbox", { name: "kept", exact: true })).toBeChecked();
  });
  await test.step("When: only that checkbox is toggled off", () =>
    page.getByRole("checkbox", { name: "kept", exact: true }).locator("..").click());
  await test.step("Then: the unused candidate disappears and both cards return", async () => {
    await expect(page.getByRole("checkbox", { name: "kept", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(2);
  });
  await test.step("When: the unfiltered Deck View opens", () => call(page, "navigate", "/deck/browse-deck/view"));
  await test.step("Then: the same two cards begin at one of two", () =>
    expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "1 of 2"));
});

test("PLAYWRIGHT-CARD-LIST-01 PLAYWRIGHT-CARD-LIST-05 PLAYWRIGHT-CARD-LIST-08 PLAYWRIGHT-CARD-LIST-19 reports public row and list callback values", async ({
  page,
}) => {
  await test.step("Given: the real Card List presentation has two identified rows", () =>
    start(page, "list-component:callbacks"));
  await test.step("When: Add card, a preview and a sort change are requested", async () => {
    await page.getByRole("button", { name: "Add card", exact: true }).click();
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
    await page.getByRole("combobox", { name: "Sort order" }).selectOption("newest");
  });
  await test.step("Then: each callback has its exact public value", async () =>
    expect(await observations(page)).toEqual([
      { name: "add" },
      { name: "view", value: "browse-card-0" },
      { name: "sort", value: "newest" },
    ]));
  await test.step("When: Second's row Edit is selected", async () => {
    await page.getByRole("button", { name: "Open actions for Second", exact: true }).click();
    await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  });
  await test.step("Then: the selected row id is reported", async () =>
    expect(((await observations(page)) as unknown[]).at(-1)).toEqual({ name: "edit", value: "browse-card-1" }));
});

// @case PLAYWRIGHT-CARD-LIST-07 card-list 11 interaction normal
// @title Close the enlarged card and restore focus
test("PLAYWRIGHT-CARD-LIST-07 reports one public close callback", async ({ page }) => {
  await test.step("Given: the real list presentation has a preview", () => start(page, "list-component:preview"));
  await test.step("When: its Close card action is selected", () =>
    page.getByRole("button", { name: "Close card" }).click());
  await test.step("Then: Close is reported once and its control disappears", async () => {
    expect(await observations(page)).toEqual([{ name: "close" }]);
    await expect(page.getByRole("button", { name: "Close card" })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-LIST-48 card-list 78 interaction normal
test("PLAYWRIGHT-CARD-LIST-48 navigates once with t and s while preserving Entity and session data", async ({
  page,
}) => {
  let before: unknown;
  await test.step("Given: the list has cards and a running session without an input or dialog", async () => {
    await start(page, "sort");
    before = await call(page, "getPreviewState");
  });
  await test.step("When: t is pressed", () => page.keyboard.press("t"));
  await test.step("Then: the Deck list opens", async () => {
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
  });
  await test.step("When: Back returns to the list and s is pressed", async () => {
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true })).toBeVisible();
    await page.keyboard.press("s");
  });
  await test.step("Then: Settings opens without changing the prepared data", async () => {
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
    expect(await call(page, "getPreviewState")).toBe(before);
  });
});

// @case PLAYWRIGHT-CARD-VIEW-04 card-view 4 interaction normal
// @case PLAYWRIGHT-CARD-VIEW-05 card-view 5 interaction normal
test("PLAYWRIGHT-CARD-VIEW-04 PLAYWRIGHT-CARD-VIEW-05 consumes a changed Card route inside the application shell", async ({
  page,
}) => {
  await test.step("Given: the first Card route is open in the shell", async () => {
    await start(page, "list", { page: "card" });
    await expect(page.getByRole("region", { name: "Card answer" })).toContainText("Hola");
    await expect(page.getByRole("button", { name: "tango", exact: true })).toBeVisible();
  });
  await test.step("When: same-document browser history changes the Card id", () =>
    call(page, "navigate", "/card/browse-card-1"));
  await test.step("Then: the new answer appears in the same shell", async () => {
    await expect(page).toHaveURL(/\/card\/browse-card-1$/);
    await expect(page.getByRole("region", { name: "Card answer" })).toContainText("Second answer");
    await expect(page.getByRole("region", { name: "Card answer" })).not.toContainText("Hola");
    await expect(page.getByRole("button", { name: "tango", exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-49 card-list 79 interaction normal
// @title Review and change filters after zero matches
test("PLAYWRIGHT-CARD-LIST-49 preserves two active All filters that match no cards in both browsing pages", async ({
  page,
}) => {
  let before: unknown;
  await test.step("Given: target and other are both selected with All", async () => {
    await start(page, "mixed-no-match");
    before = await call(page, "getPreviewState");
  });
  await test.step("When: the list and its filters are opened", async () => {
    await expectList(page, []);
    await expect(page.getByRole("heading", { name: "No cards match the active filters" })).toBeVisible();
    await filters(page).click();
  });
  await test.step("Then: both filters remain selected with a usable clear action", async () => {
    await expect(page.getByRole("radio", { name: "All", exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2);
    await expect(page.getByRole("button", { name: "Clear filters" }).first()).toBeEnabled();
  });
  await test.step("When: the same Deck opens in View mode", () => call(page, "navigate", "/deck/browse-deck/view"));
  await test.step("Then: matching zero stays distinct from no cards without changing data", async () => {
    await expect(page.getByRole("heading", { name: "No cards match the current filters." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toHaveCount(0);
    expect(await call(page, "getPreviewState")).toBe(before);
  });
});

for (const filtered of [false, true]) {
  test(`PLAYWRIGHT-CARD-LIST-31 restores Standard on reload and Deck View ignores transient list sorting ${filtered ? "filtered" : "all"}`, async ({
    page,
  }) => {
    const standard = ["oldest question", "newest question", ...(filtered ? [] : ["tied question"])];
    let before: unknown;
    await test.step("Given: newest order in the filtered or unfiltered real list", async () => {
      await start(page, filtered ? "sort-filtered" : "sort");
      before = await call(page, "getPreviewState");
      await page.getByRole("combobox", { name: "Sort order" }).selectOption("newest");
      expect(await call(page, "getPreviewState")).toBe(before);
    });
    await test.step("When: the real application route reloads", () => page.reload());
    await test.step("Then: Standard order returns with the prepared data", async () => {
      await expect(page.getByRole("combobox", { name: "Sort order" })).toHaveValue("standard");
      for (const [i, name] of standard.entries())
        await expect(page.getByRole("button", { name: /^View / }).nth(i)).toHaveAccessibleName(`View ${name}`);
      expect(await call(page, "getPreviewState")).toBe(before);
    });
    await test.step("When: newest is selected and Deck View is opened", async () => {
      await page.getByRole("combobox", { name: "Sort order" }).selectOption("newest");
      await call(page, "navigate", "/deck/browse-deck/view");
    });
    await test.step("Then: View starts with the standard oldest Card without data changes", async () => {
      await expect(page.getByRole("button", { name: "Card front", exact: true })).toHaveText("oldest question");
      expect(await call(page, "getPreviewState")).toBe(before);
    });
  });
}

for (const other of [false, true]) {
  test(`PLAYWRIGHT-DECK-VIEW-10 browses ${other ? "future-only" : "mixed review states"} without study filtering`, async ({
    page,
  }) => {
    let before: unknown;
    const names = other ? ["future only card"] : mixedNames;
    const id = other ? "browse-other" : "browse-deck";
    await test.step("Given: study interval, shuffle and one-card limit are enabled", async () => {
      await start(page, "mixed");
      if (other) await call(page, "navigate", `/deck/${id}`);
      before = await call(page, "getPreviewState");
    });
    await test.step("When: the unfiltered browsing list opens its filter controls", async () => {
      await expectList(page, names);
      await filters(page).click();
    });
    await test.step("Then: Any and zero checked tags apply independently of study", async () => {
      await expect(page.getByRole("radio", { name: "Any", exact: true })).toBeChecked();
      await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
    });
    await test.step("When: Deck View is opened", () => call(page, "navigate", `/deck/${id}/view`));
    await test.step("Then: all of the Deck's cards remain viewable without changing data", async () => {
      await expectDeckView(page, names);
      expect(await call(page, "getPreviewState")).toBe(before);
    });
  });
}

for (const [variant, button] of [
  ["empty-add", "Add card"],
  ["empty-clear", "Clear filters"],
] as const) {
  test(`PLAYWRIGHT-CARD-LIST-${variant === "empty-add" ? "17" : "18"} reports one public ${variant} request`, async ({
    page,
  }) => {
    await test.step("Given: the explicit empty presentation has its matching recovery callback", () =>
      start(page, `list-component:${variant}`));
    await test.step("When: the empty-state recovery action is selected", () =>
      emptyState(page).getByRole("button", { name: button, exact: true }).click());
    await test.step("Then: its callback is called exactly once", async () =>
      expect(await observations(page)).toEqual([{ name: variant }]));
  });
}

// @case PLAYWRIGHT-CARD-LIST-19 card-list 23 interaction normal
// @title Edit the card belonging to the selected row
test("PLAYWRIGHT-CARD-LIST-19 displays both tags and edits the identified row", async ({ page }) => {
  await test.step("Given: Third has A and B tags in the real Card List", async () => {
    await start(page);
    const row = page
      .getByRole("article")
      .filter({ has: page.getByRole("button", { name: "View Third", exact: true }) });
    await expect(row.getByText("Third", { exact: true })).toBeVisible();
    await expect(row.getByRole("group", { name: "Tags: A, B" })).toBeVisible();
    await expect(row.getByText("A", { exact: true })).toBeVisible();
    await expect(row.getByText("B", { exact: true })).toBeVisible();
  });
  await test.step("When: that row's Edit is selected", async () => {
    await page.getByRole("button", { name: "Open actions for Third", exact: true }).click();
    await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  });
  await test.step("Then: the Third Card editor opens", () =>
    expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue("Third"));
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
]) {
  // @case PLAYWRIGHT-CARD-LIST-56 card-list 83 render normal
  // @title Keep tag borders and overflow counts visible on mobile
  test(`PLAYWRIGHT-CARD-LIST-56 keeps long tag badges and the remaining count within a row at ${viewport.width}px`, async ({
    page,
  }) => {
    const tags = ["A", "Business communication and presentations with international customers", "B", "Review", "Later"];
    const row = page
      .getByRole("article")
      .filter({ has: page.getByRole("button", { name: "View Hello", exact: true }) });
    const group = row.getByRole("group", { name: `Tags: ${tags.join(", ")}`, exact: true });

    await test.step("Given: a Card with five tags, including a long name, on a narrow screen", async () => {
      await page.setViewportSize(viewport);
      await start(page, "row-long-tags");
      await expect(row).toBeVisible();
    });
    await test.step("When: the Card's tag summary is displayed", async () => {
      await group.scrollIntoViewIfNeeded();
    });
    await test.step("Then: complete badges and a remaining count fit without clipping, with every name accessible", async () => {
      const badges = [
        group.getByTitle("A", { exact: true }),
        group.getByTitle(tags[1]!, { exact: true }),
        group.getByText("+3", { exact: true }),
      ];
      const bounds = await group.boundingBox();
      for (const badge of badges) {
        await expect(badge).toBeVisible();
        const box = await badge.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(bounds!.x - 1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
      }
      expect(await group.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
      const menu = row.getByRole("button", { name: "Open actions for Hello", exact: true });
      await expect(menu).toBeEnabled();
      await expect(menu).toBeInViewport({ ratio: 1 });
    });
  });
}

// @case PLAYWRIGHT-CARD-LIST-68 card-list 84 interaction normal
test("PLAYWRIGHT-CARD-LIST-68 finds cards by front or answer text within the current list", async ({ page }) => {
  let before: unknown;
  const search = page.getByRole("searchbox", { name: "Search front or back", exact: true });
  const names = () =>
    page
      .getByRole("button", { name: /^View / })
      .evaluateAll((rows) => rows.map((row) => row.getAttribute("aria-label")));
  await test.step("Given: a tag filter shows two of three cards, newest first", async () => {
    await start(page, "sort-filtered");
    before = await call(page, "getPreviewState");
    await page.getByRole("combobox", { name: "Sort order" }).selectOption("newest");
  });
  await test.step("When: a word found only in the answers is searched in capitals", () => search.fill("ANSWER"));
  await test.step("Then: both filtered cards remain, newest first", () =>
    expect.poll(names).toEqual(["View newest question", "View oldest question"]));
  await test.step("When: part of one front is searched with surrounding spaces", () => search.fill("  oldest q "));
  await test.step("Then: only that card is shown and counted", async () => {
    await expect.poll(names).toEqual(["View oldest question"]);
    await expect(page.getByText("1 card", { exact: true })).toBeVisible();
  });
  await test.step("When: a card outside the tag filter is searched", () => search.fill("tied"));
  await test.step("Then: no match is explained while the search and the tag remain", async () => {
    await expect(page.getByRole("heading", { name: "No cards match your search", exact: true })).toBeVisible();
    await expect(page.getByText("0 cards", { exact: true })).toBeVisible();
    await expect(search).toHaveValue("tied");
    await expect(page.getByRole("button", { name: "Remove shared filter" })).toBeVisible();
  });
  await test.step("When: the search is cleared", () =>
    page.getByRole("button", { name: "Clear search", exact: true }).click());
  await test.step("Then: the filtered newest list returns without changing data and the search keeps focus", async () => {
    await expect.poll(names).toEqual(["View newest question", "View oldest question"]);
    await expect(search).toHaveValue("");
    await expect(search).toBeFocused();
    await expect(page.getByRole("button", { name: "Clear search", exact: true })).toHaveCount(0);
    expect(await call(page, "getPreviewState")).toBe(before);
  });
});

// @case PLAYWRIGHT-CARD-LIST-69 card-list 85 interaction normal
test("PLAYWRIGHT-CARD-LIST-69 types shortcut letters and composed text in the search", async ({ page }) => {
  const search = page.getByRole("searchbox", { name: "Search front or back", exact: true });
  await test.step("Given: the search of a Deck with five cards has focus", async () => {
    await start(page);
    await search.focus();
  });
  await test.step("When: t and s are typed", () => page.keyboard.type("ts"));
  await test.step("Then: the letters stay in the search and the list remains open", async () => {
    await expect(search).toHaveValue("ts");
    await expect(page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true })).toBeVisible();
  });
  await test.step("When: the letters are replaced with text committed from an input method", async () => {
    await search.fill("");
    const session = await page.context().newCDPSession(page);
    await session.send("Input.imeSetComposition", { text: "ほ", selectionStart: 1, selectionEnd: 1 });
    await expect(search).toHaveValue("ほ");
    await session.send("Input.insertText", { text: "Hola" });
  });
  await test.step("Then: the committed text appears once and finds the card with that answer", async () => {
    await expect(search).toHaveValue("Hola");
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "View Hello", exact: true })).toBeVisible();
  });
  await test.step("When: Enter is pressed", () => page.keyboard.press("Enter"));
  await test.step("Then: the search loses focus, which closes a phone's keyboard, and its result stays", async () => {
    await expect(search).not.toBeFocused();
    await expect(search).toHaveValue("Hola");
    await expect(page.getByRole("article")).toHaveCount(1);
  });
});

// @case PLAYWRIGHT-CARD-LIST-70 card-list 86 interaction normal
test("PLAYWRIGHT-CARD-LIST-70 keeps the search through the preview and language and resets it on departure", async ({
  page,
}) => {
  const search = page.getByRole("searchbox");
  const next = page.getByRole("button", { name: "Next card", exact: true });
  await test.step("Given: a search leaves two of three cards", async () => {
    await start(page, "sort");
    await search.fill("est question");
    await expect(page.getByRole("article")).toHaveCount(2);
  });
  await test.step("When: the first result opens and the next card is chosen", async () => {
    await page.getByRole("button", { name: "View oldest question", exact: true }).click();
    await expect(page.getByText("1 / 2", { exact: true })).toBeVisible();
    await next.click();
  });
  await test.step("Then: the preview moves only through the results", async () => {
    await expect(page.getByRole("dialog", { name: "newest question", exact: true })).toBeVisible();
    await expect(page.getByText("2 / 2", { exact: true })).toBeVisible();
    await expect(next).toBeDisabled();
  });
  await test.step("When: the preview closes and the language changes", async () => {
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await call(page, "changeLanguage", "ja");
  });
  await test.step("Then: the same search and results remain", async () => {
    await expect(page.getByRole("searchbox", { name: "表面・裏面の文字で検索", exact: true })).toHaveValue(
      "est question"
    );
    await expect(page.getByRole("article")).toHaveCount(2);
  });
  await test.step("When: the Deck list opens and browser Back returns", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(search).toHaveCount(0);
    await page.goBack();
  });
  await test.step("Then: the search is empty and every card is shown", async () => {
    await expect(search).toHaveValue("");
    await expect(page.getByRole("article")).toHaveCount(3);
  });
});

// @case PLAYWRIGHT-CARD-LIST-71 card-list 87 interaction normal
test("PLAYWRIGHT-CARD-LIST-71 names footnotes and backlinks in the language of the screen", async ({ page }) => {
  let preview: Locator;
  await test.step("Given: an answer with a footnote is open in English", async () => {
    ({ preview } = await richPreview(page));
    await expect(preview.getByRole("heading", { name: "Footnotes", exact: true })).toHaveCount(1);
    await expect(preview.getByRole("link", { name: "Back to reference 1", exact: true })).toHaveCount(1);
  });
  await test.step("When: the language changes to Japanese", () => call(page, "changeLanguage", "ja"));
  await test.step("Then: the footnote heading and backlink have Japanese names", async () => {
    await expect(preview.getByRole("heading", { name: "脚注", exact: true })).toHaveCount(1);
    await expect(preview.getByRole("link", { name: "参照 1 に戻る", exact: true })).toHaveCount(1);
    await expect(preview.getByRole("link", { name: "Back to reference 1", exact: true })).toHaveCount(0);
  });
});
