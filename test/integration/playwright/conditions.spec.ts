import type { Locator, Page } from "@playwright/test";
import type { Deck } from "@/entities/deck/model/types";
import type { Card } from "@/entities/card/model/types";
import type { StudySession } from "@/entities/study-session/model/types";
import type { StudyAnswerInput } from "@/entities/study-answer/model/types";
import type { E2EConfigOverrides } from "../../e2e/utils/fixtures";
import { loadNamedFixtureSource, namespaceFixture } from "../../e2e/utils/yaml-fixture";
import { test, expect, callScenario, readEvents } from "./fixtures";

type Snapshot = {
  cards: Card[];
  sessions: Record<string, Omit<StudySession, "remote">>;
  preferences: unknown;
  decks: Deck[];
};
const snapshot = (page: Page) => callScenario<Snapshot>(page, "conditions", "snapshot");
const readCard = async (page: Page, id: string) => (await snapshot(page)).cards.find((card) => card.id === id);
const readProgress = async (page: Page, id: string) => ({ reps: (await readCard(page, id))?.fsrs?.reps ?? 0 });
const readSession = async (page: Page, _uid: string, deckId: string) => (await snapshot(page)).sessions[deckId];
const readAnswers = async (page: Page, sessionId: string) =>
  (await readEvents(page))
    .filter((event) => event.name === "writeStudyAnswer")
    .map((event) => event.args[0] as StudyAnswerInput)
    .filter((answer) => answer.sessionId === sessionId);
const ratings = async (page: Page, sessionId: string) =>
  (await readAnswers(page, sessionId)).map(({ cardId, rating }) => ({ cardId, rating }));

async function goto(page: Page, path: string) {
  await page.goto(path);
  await page.locator("#root > *").first().waitFor();
}

async function reload(page: Page) {
  await page.reload();
  await page.locator("#root > *").first().waitFor();
}

function createFixture(name: string, anonymous = false) {
  const value = namespaceFixture(loadNamedFixtureSource(name), { uid: "conditions-user", id: (name) => name });
  if (anonymous) {
    value.state.auth.users = [{ uid: "conditions-user", provider: "anonymous" }];
    value.state.remote.cards = value.state.remote.cards.slice(0, 2);
    for (const session of Object.values(value.state.remote.studySessions))
      session.cardOrderIds = session.cardOrderIds.slice(0, 2);
  }
  function required<T>(values: ReadonlyMap<string, T>, id?: string): T {
    const item = id === undefined ? values.values().next().value : values.get(id);
    if (item === undefined) throw new Error(`Missing fixture value: ${id}`);
    return item;
  }
  return {
    ...value,
    deck: (id?: string) => required(value.decks, id),
    card: (id?: string) => required(value.cards, id),
    session: (id?: string) => required(value.sessions, id),
    user: (id?: string) => required(value.users, id),
    apply: async (
      page: Page,
      options: { preferences?: E2EConfigOverrides; invalidCardIds?: string[]; recovery?: boolean } = {}
    ) => {
      const defaults = value.state.browser.preferences;
      const overrides = options.preferences;
      const state = {
        ...value.state,
        invalidCardIds: options.invalidCardIds ?? [],
        browser: {
          preferences: {
            ...defaults,
            ...overrides,
            appearance: { ...defaults.appearance, ...overrides?.appearance },
            study: { ...defaults.study, ...overrides?.study },
            controls: { ...defaults.controls, ...overrides?.controls },
          },
        },
      };
      await page.addInitScript(
        ({ state, recovery }) => {
          sessionStorage.setItem("tango-integration-seed", JSON.stringify(state));
          sessionStorage.setItem(
            "tango-integration-scenario",
            `scenario=conditions&variant=${recovery ? "global-recovery" : "seed"}`
          );
        },
        { state, recovery: options.recovery ?? false }
      );
    },
  };
}

const readHeldData = async (page: Page, _fixture: ReturnType<typeof createFixture>) => {
  const state = await snapshot(page);
  return {
    learning: {
      sessions: state.sessions,
      answers: (await readEvents(page)).filter((event) => event.name === "writeStudyAnswer"),
    },
    preferences: await page.evaluate(() => JSON.parse(localStorage.getItem("tango-config") ?? "{}")),
    decks: state.decks,
    cards: state.cards,
  };
};
const bottomOf = (box: { y: number; height: number }) => box.y + box.height;

const boundingBoxIfPresent = async (locator: Locator) =>
  (await locator.count()) > 0 ? locator.first().boundingBox() : null;

const dockOf = (page: Page) => page.getByRole("group", { name: /^(Swipe actions|スワイプ操作)$/ }).locator("..");

const visibleCardArea = async (page: Page, surface: Locator) => {
  const box = await surface.boundingBox();
  if (box === null) throw new Error("Expected a visible touch surface");
  const caption = await boundingBoxIfPresent(page.locator("[data-study-card-overlay]"));
  const dock = await boundingBoxIfPresent(dockOf(page));
  const top = Math.max(box.y, caption === null ? 0 : bottomOf(caption));
  const bottom = Math.min(bottomOf(box), dock?.y ?? Infinity, page.viewportSize()?.height ?? Infinity);
  return { x: box.x, width: box.width, y: top, height: bottom - top };
};

const touchGesture = async (page: Page, surface: Locator, direction?: "left" | "right" | "up" | "down") => {
  const bounds = await visibleCardArea(page, surface);
  const start = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height * (direction === "down" ? 0.3 : 0.7) };
  const dx = direction === "left" ? -bounds.width * 0.35 : direction === "right" ? bounds.width * 0.35 : 0;
  const dy = direction === "up" ? -bounds.height * 0.45 : direction === "down" ? bounds.height * 0.45 : 0;
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ id: 0, ...start }] });
  if (direction !== undefined) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ id: 0, x: start.x + dx, y: start.y + dy }],
    });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
};

// Holds every matching study write until the returned release runs, so the dock shows its saving state.
const holdStudyWrites = async (page: Page, name: "writeStudyAnswer" | "setStudySessionIndex") => {
  await page.evaluate(async (writeName) => {
    const path = "/io.ts";
    const { io } = (await import(path)) as { io: Record<typeof name, (...args: unknown[]) => Promise<unknown>> };
    const write = io[writeName];
    io[writeName] = (...args) =>
      new Promise((resolve, reject) => {
        Reflect.set(window, "releaseStudyWrite", () => write(...args).then(resolve, reject));
      });
  }, name);
  return () => page.evaluate(() => (Reflect.get(window, "releaseStudyWrite") as () => void)());
};

const frontLines = (page: Page) =>
  page.locator("#frontText").evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const lines = [...range.getClientRects()].filter((rect) => rect.height > 0);
    return { firstTop: lines[0]?.top ?? Number.NaN, lastBottom: lines.at(-1)?.bottom ?? Number.NaN };
  });

test.describe("study-controls conditions", () => {
  const swipeFrontUp = async (page: Page, frontText: string, button: "left" | "middle" | "right" = "left") => {
    const box = await page.getByRole("button", { name: frontText, exact: true }).boundingBox();
    if (box == null) throw new Error("Study card front is not visible");
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + box.height * 0.5);
    await page.mouse.down({ button });
    await page.mouse.move(x, box.y + box.height * 0.2, { steps: 5 });
    await page.mouse.up({ button });
  };

  // @document integration/playwright/study-session Study Session Playwright Integration | Check reading and grading cards, control visibility, shortcuts and progress while saving. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-STUDY-SESSION-05 study-session 15 interaction normal
  // @title Advance once on an upward primary drag
  test("PLAYWRIGHT-STUDY-SESSION-05 advances a remote session on a primary upward mouse drag without flipping", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start-drag", false);

    const { deck, currentCard, nextCard } =
      await test.step("Given: An unanswered remote study card with a following card", async () => {
        const deck = fixture.deck();
        const currentCard = fixture.card("card-1");
        const nextCard = fixture.card("card-2");
        await fixture.apply(page);
        return { deck, currentCard, nextCard };
      });
    await test.step("When: Open study and drag the card upward with the primary mouse button", async () => {
      await goto(page, `/deck/${deck.id}/study`);
      await swipeFrontUp(page, currentCard.frontText);
    });
    await test.step("Then: Rated progress saves and the next card front appears", async () => {
      await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
      await expect(page.getByText(nextCard.backText, { exact: true })).toBeHidden();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 1 });
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-06 study-session 16 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-06 ignores non-primary mouse drags", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, session, currentCard } =
      await test.step("Given: A remote study session with unchanged current progress", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);
        return { deck, session, currentCard };
      });
    await test.step("When: Open study and drag with the secondary and middle mouse buttons", async () => {
      await goto(page, `/deck/${deck.id}/study`);
      await swipeFrontUp(page, currentCard.frontText, "right");
      await swipeFrontUp(page, currentCard.frontText, "middle");
    });
    await test.step("Then: Non-primary drags leave the current card and session unchanged", async () => {
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-05 saves local-only progress and advances on a primary upward mouse drag", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start", true);

    const { deck, currentCard, nextCard } =
      await test.step("Given: An anonymous study session with two local cards", async () => {
        await fixture.apply(page);
        const local = {
          deck: fixture.deck(),
          first: fixture.card("card-1"),
          second: fixture.card("card-2"),
          cards: fixture.state.remote.cards,
        };
        const { deck } = local;
        const frontText = local.first.frontText;
        const currentCard = frontText === local.first.frontText ? local.first : local.second;
        const nextCard = currentCard === local.first ? local.second : local.first;
        return { deck, currentCard, nextCard };
      });
    await test.step("When: Open study and drag the current card upward", async () => {
      await goto(page, `/deck/${deck.id}/study`);
      await swipeFrontUp(page, currentCard.frontText);
    });
    await test.step("Then: The next local card front appears at the saved position", async () => {
      await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
      await expect(page.getByText(nextCard.backText, { exact: true })).toBeHidden();
      await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("1");
    });
    await test.step("When: Open the rated local card", async () => {
      await page.evaluate((id) => {
        window.history.pushState(window.history.state, "", `/card/${encodeURIComponent(id)}`);
        window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
      }, currentCard.id);
    });
    await test.step("Then: Its FSRS memory records the rating", async () => {
      await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-07 study-session 17 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-07 shows configured Study controls without changing the active session", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-help", false);

    const { deck, session, currentCard, progressBeforeHelp } =
      await test.step("Given: An active session with configured controls and hidden swipe buttons", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        const progressBeforeHelp = await readProgress(page, currentCard.id);
        await expect(page.getByRole("button", { name: "Open study help" })).toBeVisible();
        return { deck, session, currentCard, progressBeforeHelp };
      });
    await test.step("When: Open Study Help", async () => {
      await page.getByRole("button", { name: "Open study help" }).click();
    });
    const { dialog, close } =
      await test.step("Then: Help describes the configured actions and initially focuses Close", async () => {
        const dialog = page.getByRole("dialog", { name: "Study controls" });
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText("Arrow Up / Swipe UpEnd the current session and return to the deck list");
        await expect(dialog).toContainText("Arrow Down / Swipe DownNo action");
        await expect(dialog).toContainText("Arrow Left / Swipe LeftHard — answer and continue");
        await expect(dialog).toContainText("Arrow Right / Swipe RightEasy — answer and continue");
        await expect(dialog).toContainText("Enter / Select CardFlip or reveal the current card");
        await expect(dialog).toContainText("Space / Play or Pause buttonPlay or pause autoplay");
        await expect(dialog).toContainText("B / Swipe controls buttonShow the currently hidden swipe buttons");
        await expect(dialog).toContainText("Playback controls buttonShow the currently hidden playback controls");
        await expect(dialog).toContainText("Card details buttonShow or hide FSRS difficulty and last review");
        await expect(dialog).toContainText("Back to deck list buttonExit without ending the current study session");

        const close = dialog.getByRole("button", { name: "Close help" });
        await expect(close).toBeFocused();
        return { dialog, close };
      });
    await test.step("When: Tab inside the help dialog", async () => {
      await page.keyboard.press("Tab");
    });
    await test.step("Then: Focus stays within the dialog", async () => {
      await expect(close).toBeFocused();
    });
    await test.step("When: Try study shortcuts while help is open", async () => {
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("b");
    });
    await test.step("Then: Help blocks shortcuts without changing progress or position", async () => {
      await expect(dialog).toContainText("B / Swipe controls buttonShow the currently hidden swipe buttons");
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual(progressBeforeHelp);
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
    await test.step("When: Close help with Escape", async () => {
      await page.keyboard.press("Escape");
    });
    await test.step("Then: Focus returns to Help and swipe buttons stay hidden", async () => {
      await expect(dialog).not.toBeVisible();
      await expect(page.getByRole("button", { name: "Open study help" })).toBeFocused();
      await expect(page.getByRole("button", { name: /^Swipe left/ })).toHaveCount(0);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-12 study-session 22 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-12 toggles and persists the Study Help button", async ({ page }) => {
    const fixture = createFixture("study-session-help", false);

    const { actions } =
      await test.step("Given: Study Help and card actions are visible without overlapping", async () => {
        const deck = fixture.deck();
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        const help = page.getByRole("button", { name: "Open study help" });
        const actions = page.getByRole("button", { name: "Open card actions" });
        await expect(help).toBeVisible();
        await expect(actions).toBeVisible();
        const helpBounds = await help.boundingBox();
        const actionsBounds = await actions.boundingBox();
        expect(helpBounds).not.toBeNull();
        expect(actionsBounds).not.toBeNull();
        if (helpBounds === null || actionsBounds === null) throw new Error("Missing toolbar bounds");
        expect(helpBounds.x + helpBounds.width).toBeLessThanOrEqual(actionsBounds.x);
        return { actions };
      });
    await test.step("When: Hide the Help button through card actions", async () => {
      await actions.click();
      await page.getByRole("button", { name: "Help button" }).click();
    });
    await test.step("Then: The Help button is removed", async () => {
      await expect(page.getByRole("button", { name: "Open study help" })).toHaveCount(0);
    });
    await test.step("When: Reload study", async () => {
      await reload(page);
    });
    await test.step("Then: Help stays hidden", async () => {
      await expect(page.getByRole("button", { name: "Open study help" })).toHaveCount(0);
    });
    await test.step("When: Reopen card actions", async () => {
      await page.getByRole("button", { name: "Open card actions" }).click();
    });
    await test.step("Then: The Help toggle restores its disabled state", async () => {
      await expect(page.getByRole("button", { name: "Help button" })).toHaveAttribute("aria-pressed", "false");
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-61 study-session 77 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-61 hides and restores the Back button through card actions", async ({ page }) => {
    const fixture = createFixture("study-session-help", false);
    const back = page.getByRole("button", { name: "Back to deck list", exact: true });
    const backToggle = page.getByRole("button", { name: "Back button", exact: true });

    const { initialBounds } = await test.step("Given: Study shows the Back button at the top left", async () => {
      await fixture.apply(page);
      await goto(page, `/deck/${fixture.deck().id}/study`);
      await expect(back).toBeVisible();
      const initialBounds = await back.boundingBox();
      if (initialBounds === null) throw new Error("Missing Back bounds");
      expect(initialBounds.x).toBeLessThan((page.viewportSize()?.width ?? 0) / 2);
      return { initialBounds };
    });
    await test.step("When: Hide the Back button through card actions and close them", async () => {
      await page.getByRole("button", { name: "Open card actions" }).click();
      await expect(backToggle).toHaveAttribute("aria-pressed", "true");
      expect(await backToggle.boundingBox()).toEqual(initialBounds);
      await backToggle.click();
      await expect(backToggle).toHaveAttribute("aria-pressed", "false");
      await page.getByRole("button", { name: "Close card actions" }).click();
    });
    await test.step("Then: The Back button is removed while the card actions remain", async () => {
      await expect(back).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Open card actions" })).toBeVisible();
    });
    await test.step("When: Show the Back button again through card actions and close them", async () => {
      await page.getByRole("button", { name: "Open card actions" }).click();
      await backToggle.click();
      await page.getByRole("button", { name: "Close card actions" }).click();
    });
    await test.step("Then: The Back button returns at the top left", async () => {
      await expect(back).toBeVisible();
      expect(await back.boundingBox()).toEqual(initialBounds);
    });
    await test.step("When: Choose the Back button", async () => {
      await back.click();
    });
    await test.step("Then: The deck list opens", async () => {
      await expect(page).toHaveURL(/\/$/);
    });
  });

  const enterViewMode = async (page: Page) => {
    await page.getByRole("button", { name: "View mode", exact: true }).click();
  };

  const readViewMode = (page: Page) =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences?.controls?.viewMode
    );

  const touchScroll = async (page: Page, surface: Locator) => {
    const box = await surface.boundingBox();
    if (box === null) throw new Error("Missing reading surface");
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    const x = box.x + box.width / 2;
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ id: 0, x, y: box.y + box.height * 0.8 }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ id: 0, x, y: box.y + box.height * 0.2 }],
    });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await session.detach();
  };

  const readLongFront = async (page: Page) => {
    const surface = page.getByRole("region", { name: "Card front text" });
    await expect(surface).toBeVisible();
    const box = await surface.boundingBox();
    if (box === null) throw new Error("Missing reading surface");
    await surface.hover();
    await page.mouse.wheel(0, box.height);
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await surface.focus();
    for (const key of ["ArrowDown", "Space", "PageDown"]) {
      await surface.press("Home");
      await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
      await surface.press(key);
      await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    }
    await surface.press("Home");
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
    await touchScroll(page, surface);
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    for (const key of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Space", "PageDown", "PageUp"]) {
      await surface.focus();
      await page.keyboard.press(key);
    }
    for (const [dx, dy] of [
      [-80, 0],
      [80, 0],
      [0, -60],
      [0, 60],
    ]) {
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + (dx ?? 0), y + (dy ?? 0), { steps: 5 });
      await page.mouse.up();
      await expect(surface).toBeVisible();
    }
    await page.evaluate(() => window.getSelection()?.removeAllRanges());
    await surface.focus();
    await surface.press("End");
    await expect
      .poll(() => surface.evaluate((element) => element.scrollTop + element.clientHeight >= element.scrollHeight - 1))
      .toBe(true);
    await expect.poll(() => readViewMode(page)).toBe(true);
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await surface.press("Home");
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
  };

  const verifyStudyViewModeControls = async (page: Page, uid: string, deckId: string) => {
    expect((await readSession(page, uid, deckId))?.currentIndex).toBe(0);
    const viewModeButton = page.getByRole("button", { name: "View mode", exact: true });
    await page.getByRole("button", { name: "Open card actions" }).click();
    await viewModeButton.click();
    await expect(viewModeButton).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => readViewMode(page)).toBe(true);
    await page.getByRole("button", { name: "Close card actions" }).click();
    await expect(viewModeButton).toHaveCount(0);
    await reload(page);
    await expect(page.getByRole("button", { name: "Open card actions" })).toBeVisible();
    await expect(viewModeButton).toHaveCount(0);
    await goto(page, `/deck/${deckId}/view`);
    await expect(page.getByRole("button", { name: "Open card actions" })).toBeVisible();
    await expect(viewModeButton).toHaveCount(0);
    await page.getByRole("button", { name: "Open card actions" }).click();
    await viewModeButton.click();
    await page.getByRole("button", { name: "Close card actions" }).click();
    await expect(viewModeButton).toHaveAttribute("title", "Exit view mode");
    await goto(page, `/deck/${deckId}/study`);
    await expect(viewModeButton).toBeVisible();

    await page.getByRole("button", { name: "Open study help" }).click();
    await expect(page.getByRole("dialog")).toContainText("Exit view mode and keep the front visible");
    await expect(page.getByRole("dialog")).toContainText("Space scrolls the front text");
    expect((await readSession(page, uid, deckId))?.currentIndex).toBe(0);
  };

  test.describe("View mode", () => {
    const scenario = { route: "study" };
    // @case PLAYWRIGHT-STUDY-SESSION-08 study-session 18 interaction normal
    test("PLAYWRIGHT-STUDY-SESSION-08 scrolls the entire front without gesture actions or accidental exit", async ({
      page,
    }) => {
      const fixture = createFixture("study-back-text-long", false);

      const { deck, card, before } =
        await test.step("Given: A long study card front open in reading mode on a narrow viewport", async () => {
          const deck = fixture.deck();
          const card = fixture.card("card-1");

          await page.setViewportSize({ width: 320, height: 568 });
          await fixture.apply(page);
          await goto(page, `/deck/${deck.id}/${scenario.route}`);
          const before = await readProgress(page, card.id);
          await enterViewMode(page);
          return { deck, card, before };
        });
      await test.step("When: Scroll, select and drag through the entire readable front", async () => {
        await readLongFront(page);
      });
      await test.step("Then: Reading preserves the route, card content and saved progress", async () => {
        await expect(page).toHaveURL(`/deck/${deck.id}/${scenario.route}`);
        await expect(page.getByRole("region", { name: "Card front text" })).toContainText(card.frontText);
        expect(await readProgress(page, card.id)).toEqual(before);
      });
      await test.step("When: Toggle reading controls, switch between Study and View, and open Help", async () => {
        await verifyStudyViewModeControls(page, fixture.user().uid, deck.id);
      });
      await test.step("Then: Help describes reading shortcuts and the current card retains its progress", async () => {
        await expect(page.getByRole("dialog")).toContainText("Space scrolls the front text");
        expect(await readProgress(page, card.id)).toEqual(before);
      });
    });
  });

  test.describe("Front outside view mode", () => {
    const longFrontViewports = [
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ];
    for (const route of ["view", "study"] as const) {
      const id = route === "view" ? "PLAYWRIGHT-DECK-VIEW-26" : "PLAYWRIGHT-STUDY-SESSION-56";
      for (const viewport of longFrontViewports) {
        // @case PLAYWRIGHT-DECK-VIEW-26 deck-view 78 interaction normal
        // @title Read a long front from start to finish
        test(`${id} reads a long front from its first line to its last at ${viewport.width}x${viewport.height}`, async ({
          page,
        }) => {
          const fixture = createFixture("study-back-text-long", false);
          const deck = fixture.deck();
          const card = fixture.card("card-1");
          const backButton = page.getByRole("button", { name: "Back to deck list" });

          await test.step("Given: A card front taller than the screen, with view mode off and card details and controls on", async () => {
            await page.setViewportSize(viewport);
            await fixture.apply(page);
          });
          await test.step("When: Open the front", async () => {
            await goto(page, `/deck/${deck.id}/${route}`);
          });
          await test.step("Then: The front opens outside view mode with its first line below the toolbar and card details", async () => {
            await expect(page.locator("#frontText")).toHaveText(card.frontText);
            await expect(page.getByRole("button", { name: "View mode", exact: true })).toHaveAttribute(
              "aria-pressed",
              "false"
            );
            await expect(page.locator("[data-study-card-overlay]")).toBeVisible();
            await expect(dockOf(page)).toBeVisible();
            const ceiling = Math.max(
              bottomOf((await backButton.boundingBox())!),
              bottomOf((await page.locator("[data-study-card-overlay]").boundingBox())!)
            );
            expect((await frontLines(page)).firstTop).toBeGreaterThanOrEqual(ceiling);
          });
          await test.step("When: Scroll the front to its end with the wheel", async () => {
            await page.mouse.move(viewport.width / 2, viewport.height / 2);
            await page.mouse.wheel(0, 100_000);
          });
          await test.step("Then: The last line shows above the controls", async () => {
            const dockTop = (await dockOf(page).boundingBox())!.y;
            await expect.poll(async () => (await frontLines(page)).lastBottom).toBeLessThanOrEqual(dockTop);
            expect((await frontLines(page)).lastBottom).toBeGreaterThan(bottomOf((await backButton.boundingBox())!));
          });
        });
      }

      // @case PLAYWRIGHT-CARD-PLAYER-51 deck-view 51 interaction normal
      // @title Reveal an answer from either margin of a short front
      test(`PLAYWRIGHT-CARD-PLAYER-51 flips a short front from the blank card area in ${route}`, async ({ page }) => {
        const fixture = createFixture("study-session-start", false);
        const deck = fixture.deck();
        const card = fixture.card("card-1");
        const answer = page.getByRole("region", { name: route === "view" ? "Card answer" : "Study answer" });
        const openFront = async () => {
          await goto(page, `/deck/${deck.id}/${route}`);
          await expect(page.locator("#frontText")).toHaveText(card.frontText);
          await expect(page.locator("[data-study-card-overlay]")).toBeVisible();
          await expect(dockOf(page)).toBeVisible();
        };
        const blankPoints = async () => {
          const lines = await frontLines(page);
          const area = await visibleCardArea(page, page.locator("#root"));
          const x = area.x + area.width / 2;
          return {
            above: { x, y: (area.y + lines.firstTop) / 2 },
            below: { x, y: (lines.lastBottom + bottomOf(area)) / 2 },
          };
        };

        await test.step("Given: A deck whose first card front is short, at 390x844", async () => {
          await page.setViewportSize({ width: 390, height: 844 });
          await fixture.apply(page);
        });
        for (const side of ["above", "below"] as const) {
          const point = await test.step("Given: The front is open outside view mode", async () => {
            await openFront();
            await expect(answer).toHaveCount(0);
            return (await blankPoints())[side];
          });
          await test.step(`When: Tap the blank card area ${side} the front`, async () => {
            await page.mouse.click(point.x, point.y);
          });
          await test.step("Then: The card flips to its answer", async () => {
            await expect(answer).toBeVisible();
          });
        }
      });

      // @case PLAYWRIGHT-CARD-PLAYER-54 deck-view 82 interaction normal
      // @title Follow a footnote on the front without revealing the answer
      test(`PLAYWRIGHT-CARD-PLAYER-54 keeps a front open when its footnote links are followed in ${route}`, async ({
        page,
      }) => {
        const fixture = createFixture("study-session-start", false);
        const first = fixture.card("card-1");
        const front = page.locator("#frontText");
        const answer = page.getByRole("region", { name: route === "view" ? "Card answer" : "Study answer" });
        const reference = front.locator("a[data-footnote-ref]");
        const footnote = front.getByText("This is proof text at the end.");
        const backLink = front.getByRole("link", { name: "Back to reference 1", exact: true });
        await test.step("Given: The first card's math front with a footnote is open outside view mode", async () => {
          fixture.state.remote.cards = fixture.state.remote.cards.map((card) =>
            card.id === first.id
              ? {
                  ...card,
                  frontText:
                    "Read this theorem.[^proof]\n\nA short detail.\n\n[^proof]: This is proof text at the end.",
                  tags: ["math"],
                }
              : card
          );
          await fixture.apply(page);
          await goto(page, `/deck/${fixture.deck().id}/${route}`);
          await expect(footnote).toBeVisible();
        });
        for (const [input, follow] of [
          ["a click", (link: Locator) => link.click()],
          ["Enter", (link: Locator) => link.press("Enter")],
        ] as const) {
          await test.step(`When: Follow the footnote reference with ${input}`, () => follow(reference));
          await test.step("Then: The address points to the footnote on the same front", async () => {
            await expect(page).toHaveURL(/#user-content-fn-proof$/);
            await expect(footnote).toBeInViewport();
            await expect(answer).toHaveCount(0);
          });
          await test.step(`When: Follow the link back to the reference with ${input}`, () => follow(backLink));
          await test.step("Then: The address points to the reference on the same front", async () => {
            await expect(page).toHaveURL(/#user-content-fnref-proof$/);
            await expect(reference).toBeInViewport();
            await expect(answer).toHaveCount(0);
          });
        }
        await test.step("When: Click the ordinary text of the front", () =>
          front.getByText("A short detail.", { exact: true }).click());
        await test.step("Then: The answer of the same card appears without a rating", async () => {
          await expect(answer).toContainText(first.backText);
          expect(await readAnswers(page, fixture.session().sessionId)).toEqual([]);
        });
      });
    }

    for (const viewport of longFrontViewports) {
      // @case PLAYWRIGHT-STUDY-SESSION-56 study-session 72 interaction normal
      // @title Read a long front without advancing on scroll
      test(`PLAYWRIGHT-STUDY-SESSION-56 scrolls a long front with touch without rating it at ${viewport.width}x${viewport.height}`, async ({
        page,
      }) => {
        const fixture = createFixture("study-back-text-long", false);
        const deck = fixture.deck();
        const card = fixture.card("card-1");

        const before = await test.step("Given: The long front is open outside view mode", async () => {
          await page.setViewportSize(viewport);
          await fixture.apply(page);
          await goto(page, `/deck/${deck.id}/study`);
          await expect(page.locator("#frontText")).toHaveText(card.frontText);
          await expect(page.getByRole("button", { name: "View mode", exact: true })).toHaveAttribute(
            "aria-pressed",
            "false"
          );
          await expect.poll(async () => (await frontLines(page)).firstTop).toBeGreaterThan(0);
          return readProgress(page, card.id);
        });
        await test.step("When: Drag the front upward with touch", async () => {
          await touchGesture(page, page.locator("#frontText"), "up");
        });
        await test.step("Then: The front scrolls without rating, moving, or flipping the card", async () => {
          await expect.poll(async () => (await frontLines(page)).firstTop).toBeLessThan(0);
          await expect(page.locator("#frontText")).toHaveText(card.frontText);
          await expect(page.getByRole("region", { name: "Study answer" })).toHaveCount(0);
          expect((await readSession(page, fixture.user().uid, deck.id))?.currentIndex).toBe(0);
          expect(await readProgress(page, card.id)).toEqual(before);
        });
      });
    }

    // @case PLAYWRIGHT-STUDY-SESSION-57 study-session 73 interaction normal
    test("PLAYWRIGHT-STUDY-SESSION-57 rates a one-line front with up and down touch swipes at 844x390", async ({
      page,
    }) => {
      const fixture = createFixture("study-session-start", false);
      const deck = fixture.deck();
      const sessionId = fixture.session().sessionId;
      const front = page.locator("#frontText");
      const rated = () => ratings(page, sessionId);

      await test.step("Given: A one-line front in Study at 844x390 with the default controls", async () => {
        await page.setViewportSize({ width: 844, height: 390 });
        await fixture.apply(page);
        await goto(page, `/deck/${deck.id}/study`);
        await expect(front).toHaveText(fixture.card("card-1").frontText);
        await expect(page.getByRole("button", { name: "View mode", exact: true })).toHaveAttribute(
          "aria-pressed",
          "false"
        );
        await expect(page.locator("[data-study-card-overlay]")).toBeVisible();
        await expect(page.getByRole("button", { name: "Swipe up: Easy", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeVisible();
      });
      await test.step("When: Swipe the front up with touch", async () => {
        await touchGesture(page, front, "up");
      });
      await test.step("Then: The card is rated Easy and the next front appears", async () => {
        await expect(front).toHaveText(fixture.card("card-2").frontText);
        await expect.poll(rated).toEqual([{ cardId: fixture.card("card-1").id, rating: "easy" }]);
      });
      await test.step("When: Swipe the next front down with touch", async () => {
        await touchGesture(page, front, "down");
      });
      await test.step("Then: That card is rated Hard and the third front appears", async () => {
        await expect(front).toHaveText(fixture.card("card-3").frontText);
        await expect.poll(rated).toEqual([
          { cardId: fixture.card("card-1").id, rating: "easy" },
          { cardId: fixture.card("card-2").id, rating: "hard" },
        ]);
      });
    });

    // @case PLAYWRIGHT-STUDY-SESSION-67 study-session 83 interaction normal
    test("PLAYWRIGHT-STUDY-SESSION-67 cancels a touch swipe that returns to its start", async ({ page }) => {
      const fixture = createFixture("study-session-start", false);
      const deck = fixture.deck();
      const card = fixture.card("card-1");
      const sessionId = fixture.session().sessionId;
      const front = page.locator("#frontText");
      const answer = page.getByRole("region", { name: "Study answer" });
      const swipeRightAndReturn = async (releaseX: number) => {
        const area = await visibleCardArea(page, front);
        const start = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
        const session = await page.context().newCDPSession(page);
        await session.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
        await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ id: 0, ...start }] });
        for (const dx of [60, 120, 60, releaseX]) {
          await session.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ id: 0, x: start.x + dx, y: start.y }],
          });
        }
        await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await session.detach();
      };

      const before =
        await test.step("Given: The first front in Study at 390x844 with the default rating directions", async () => {
          await page.setViewportSize({ width: 390, height: 844 });
          await fixture.apply(page);
          await goto(page, `/deck/${deck.id}/study`);
          await expect(front).toHaveText(card.frontText);
          return readProgress(page, card.id);
        });
      for (const { releaseX, place } of [
        { releaseX: -3, place: "3px left of its start" },
        { releaseX: 3, place: "3px right of its start" },
        { releaseX: 0, place: "exactly at its start" },
      ]) {
        await test.step(`When: Swipe the front 120px right with touch, return, and release ${place}`, async () => {
          await swipeRightAndReturn(releaseX);
        });
        await test.step("Then: The same front stays without a rating, a move, or a flip", async () => {
          await expect(front).toHaveText(card.frontText);
          await expect(answer).toHaveCount(0);
          expect(await readAnswers(page, sessionId)).toEqual([]);
          expect((await readSession(page, fixture.user().uid, deck.id))?.currentIndex).toBe(0);
          expect(await readProgress(page, card.id)).toEqual(before);
        });
      }
      await test.step("When: Swipe the front right with touch and release away from its start", async () => {
        await touchGesture(page, front, "right");
      });
      await test.step("Then: The card is rated Good once and the next front appears", async () => {
        await expect(front).toHaveText(fixture.card("card-2").frontText);
        await expect
          .poll(async () => (await readAnswers(page, sessionId)).map(({ cardId, rating }) => ({ cardId, rating })))
          .toEqual([{ cardId: card.id, rating: "good" }]);
      });
    });

    // @case PLAYWRIGHT-STUDY-SESSION-76 study-session 92 interaction normal
    test("PLAYWRIGHT-STUDY-SESSION-76 cancels a touch swipe that a second finger joins", async ({ page }) => {
      const fixture = createFixture("study-session-start", false);
      const deck = fixture.deck();
      const card = fixture.card("card-1");
      const sessionId = fixture.session().sessionId;
      const front = page.locator("#frontText");
      const answer = page.getByRole("region", { name: "Study answer" });
      // One CDP session drives every touch: a later session can still see a finger this one lifted.
      const session = await page.context().newCDPSession(page);
      const touch = async (
        type: "touchStart" | "touchMove" | "touchEnd",
        touchPoints: { id: number; x: number; y: number }[]
      ) => {
        await session.send("Input.dispatchTouchEvent", { type, touchPoints });
      };

      const before =
        await test.step("Given: The first front in Study at 390x844 with the default rating directions", async () => {
          await page.setViewportSize({ width: 390, height: 844 });
          await fixture.apply(page);
          await goto(page, `/deck/${deck.id}/study`);
          await expect(front).toHaveText(card.frontText);
          await session.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 2 });
          return readProgress(page, card.id);
        });
      await test.step("When: Move one finger 65px right on the front, add a second finger, spread them, and lift the first finger first", async () => {
        const area = await visibleCardArea(page, front);
        const first = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
        const moved = { x: first.x + 65, y: first.y };
        const second = { x: moved.x, y: moved.y + 80 };
        await touch("touchStart", [{ id: 0, ...first }]);
        await touch("touchMove", [{ id: 0, ...moved }]);
        await touch("touchStart", [
          { id: 0, ...moved },
          { id: 1, ...second },
        ]);
        await touch("touchMove", [
          { id: 0, x: moved.x, y: moved.y - 40 },
          { id: 1, x: second.x, y: second.y + 40 },
        ]);
        // CDP lifts every finger missing from the next event, so this lifts only the first one.
        await touch("touchMove", [{ id: 1, x: second.x, y: second.y + 40 }]);
        await touch("touchEnd", []);
      });
      await test.step("Then: The same front stays without a rating, a move, or a flip", async () => {
        await expect(front).toHaveText(card.frontText);
        await expect(answer).toHaveCount(0);
        expect(await readAnswers(page, sessionId)).toEqual([]);
        expect((await readSession(page, fixture.user().uid, deck.id))?.currentIndex).toBe(0);
        expect(await readProgress(page, card.id)).toEqual(before);
      });
      await test.step("When: Swipe the front right with one finger", async () => {
        const area = await visibleCardArea(page, front);
        const start = { x: area.x + area.width / 2, y: area.y + area.height * 0.7 };
        await touch("touchStart", [{ id: 0, ...start }]);
        await touch("touchMove", [{ id: 0, x: start.x + area.width * 0.35, y: start.y }]);
        await touch("touchEnd", []);
      });
      await test.step("Then: The card is rated Good once and the next front appears", async () => {
        await expect(front).toHaveText(fixture.card("card-2").frontText);
        await expect
          .poll(async () => (await readAnswers(page, sessionId)).map(({ cardId, rating }) => ({ cardId, rating })))
          .toEqual([{ cardId: card.id, rating: "good" }]);
      });
    });

    // @case PLAYWRIGHT-STUDY-SESSION-58 study-session 74 interaction normal
    test("PLAYWRIGHT-STUDY-SESSION-58 keeps long Japanese captions, saving, and every control in one row at 568x320", async ({
      page,
    }) => {
      const fixture = createFixture("study-session-start", false);
      const deck = fixture.deck();
      const sessionId = fixture.session().sessionId;
      const front = page.locator("#frontText");
      const dock = dockOf(page);
      const swipeNames = [
        "左へスワイプ: スキップ",
        "上へスワイプ: Easy",
        "下へスワイプ: 何もしない",
        "右へスワイプ: 学習を終了",
      ];

      const release =
        await test.step("Given: Study in Japanese at 568x320 with three long swipe captions and answer saving on hold", async () => {
          await page.setViewportSize({ width: 568, height: 320 });
          await fixture.apply(page, {
            preferences: {
              language: "ja",
              controls: { cardSwipeLeft: "GoToNextCard", cardSwipeRight: "GoBack", cardSwipeDown: "DoNothing" },
            },
          });
          await goto(page, `/deck/${deck.id}/study`);
          await expect(front).toHaveText(fixture.card("card-1").frontText);
          return holdStudyWrites(page, "writeStudyAnswer");
        });
      await test.step("When: Swipe the front up with touch", async () => {
        await touchGesture(page, front, "up");
      });
      await test.step("Then: While the answer saves, every control stays in the row with its full name", async () => {
        await expect(dock.getByRole("status")).toHaveText("保存中…");
        for (const name of swipeNames) await expect(dock.getByRole("button", { name, exact: true })).toBeVisible();
        const viewport = page.viewportSize()!;
        const dockBox = (await dock.boundingBox())!;
        const controls = [...(await dock.getByRole("button").all()), dock.getByRole("slider")];
        expect(controls).toHaveLength(7);
        for (const control of controls) {
          const box = (await control.boundingBox())!;
          expect(box.width).toBeGreaterThanOrEqual(44);
          expect(box.height).toBeGreaterThanOrEqual(44);
          expect(box.x).toBeGreaterThanOrEqual(Math.max(0, dockBox.x));
          expect(box.x + box.width).toBeLessThanOrEqual(Math.min(viewport.width, dockBox.x + dockBox.width));
          expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
        }
        expect((await dock.getByRole("slider").boundingBox())!.width).toBeGreaterThanOrEqual(64);
      });
      await test.step("When: The held answer finishes saving", async () => {
        await release();
      });
      await test.step("Then: The card is rated Easy and the next front appears", async () => {
        await expect(front).toHaveText(fixture.card("card-2").frontText);
        await expect
          .poll(async () => (await readAnswers(page, sessionId)).map(({ cardId, rating }) => ({ cardId, rating })))
          .toEqual([{ cardId: fixture.card("card-1").id, rating: "easy" }]);
      });
    });
  });

  test.describe("View mode", () => {
    const scenario = { route: "study", answer: "Study answer" };
    // @case PLAYWRIGHT-STUDY-SESSION-13 study-session 23 interaction normal
    test("PLAYWRIGHT-STUDY-SESSION-13 exits view mode with a tap or Enter before flipping the card", async ({
      page,
    }) => {
      const fixture = createFixture("study-session-start", false);

      const { card } = await test.step("Given: A study card front open in reading mode", async () => {
        const deck = fixture.deck();
        const card = fixture.card("card-1");
        await fixture.apply(page);
        await goto(page, `/deck/${deck.id}/${scenario.route}`);
        await enterViewMode(page);
        return { card };
      });
      await test.step("When: Tap the readable card front", async () => {
        await page.getByRole("region", { name: "Card front text" }).getByText(card.frontText, { exact: true }).click();
      });
      await test.step("Then: Reading mode exits without revealing the answer", async () => {
        await expect.poll(() => readViewMode(page)).toBe(false);
        await expect(page.getByRole("region", { name: scenario.answer })).toHaveCount(0);
      });
      await test.step("When: Reenter reading mode and hold Enter through repeated keydown", async () => {
        await enterViewMode(page);
        await page.getByRole("region", { name: "Card front text" }).focus();
        await page.keyboard.down("Enter");
        await page.keyboard.down("Enter");
        await page.keyboard.up("Enter");
      });
      await test.step("Then: Enter exits reading mode without accidentally flipping the card", async () => {
        await expect.poll(() => readViewMode(page)).toBe(false);
        await expect(page.getByRole("region", { name: scenario.answer })).toHaveCount(0);
      });
      await test.step("When: Press Enter again outside reading mode", async () => {
        await page.keyboard.press("Enter");
      });
      await test.step("Then: The study answer appears", async () => {
        await expect(page.getByRole("region", { name: scenario.answer })).toContainText(card.backText);
      });
      await test.step("When: Click the revealed study answer", async () => {
        await page.getByRole("region", { name: scenario.answer }).getByText(card.backText, { exact: true }).click();
      });
      await test.step("Then: The answer closes", async () => {
        await expect(page.getByRole("region", { name: scenario.answer })).toHaveCount(0);
      });
    });
  });

  test.describe("View mode", () => {
    const scenario = { route: "study", next: "Swipe right: Good" };
    // @case PLAYWRIGHT-STUDY-SESSION-14 study-session 24 interaction normal
    test("PLAYWRIGHT-STUDY-SESSION-14 keeps button actions and autoplay available in view mode", async ({ page }) => {
      const fixture = createFixture("study-session-start", false);

      const { first, before } =
        await test.step("Given: Study uses reading mode and a positive autoplay interval", async () => {
          const deck = fixture.deck();
          const first = fixture.card("card-1");
          await fixture.apply(page, { preferences: { study: { cardInterval: 1 }, controls: { viewMode: true } } });
          await goto(page, `/deck/${deck.id}/${scenario.route}`);
          const before = await readProgress(page, first.id);
          return { first, before };
        });
      await test.step("When: Rate the current readable card with the configured button", async () => {
        await page.getByRole("button", { name: scenario.next, exact: true }).click();
      });
      const { surface } = await test.step("Then: The next readable card starts at its top", async () => {
        const surface = page.getByRole("region", { name: "Card front text" });
        await expect(surface).toContainText(fixture.card("card-2").frontText);
        await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
        return { surface };
      });
      await test.step("When: Start autoplay while reading", async () => {
        await page.getByRole("button", { name: "Play", exact: true }).click();
      });
      await test.step("Then: Autoplay advances to the following card", async () => {
        await expect(surface).toContainText(fixture.card("card-3").frontText);
      });
      await test.step("When: Pause autoplay", async () => {
        await page.getByRole("button", { name: "Pause", exact: true }).click();
      });
      await test.step("Then: Reading mode remains active with only the expected progress change", async () => {
        await expect.poll(() => readViewMode(page)).toBe(true);
        await expect
          .poll(() => readProgress(page, first.id))
          .toEqual(scenario.route === "view" ? before : { ...before, reps: 1 });
      });
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-15 study-session 25 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-15 shares and persists view mode across Study and Deck viewing", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck } = await test.step("Given: An ordinary study card with reading mode disabled", async () => {
      const deck = fixture.deck();
      await fixture.apply(page);
      await goto(page, `/deck/${deck.id}/study`);
      await expect(page.getByRole("region", { name: "Card front text" })).toHaveCount(0);
      return { deck };
    });
    await test.step("When: Enable reading mode and reload Study", async () => {
      await enterViewMode(page);
      await reload(page);
    });
    await test.step("Then: Reading mode is restored", async () => {
      await expect(page.getByRole("region", { name: "Card front text" })).toBeVisible();
    });
    await test.step("When: Open the same deck in View mode", async () => {
      await goto(page, `/deck/${deck.id}/view`);
    });
    await test.step("Then: Reading mode is shared with deck browsing", async () => {
      await expect(page.getByRole("region", { name: "Card front text" })).toBeVisible();
    });
    await test.step("When: Exit reading mode in View and reopen Study after reload", async () => {
      await page
        .getByRole("region", { name: "Card front text" })
        .getByText(fixture.card("card-1").frontText, { exact: true })
        .click();
      await goto(page, `/deck/${deck.id}/study`);
      await reload(page);
    });
    await test.step("Then: Ordinary study controls return and the reading preference is disabled", async () => {
      await expect(page.getByRole("button", { name: fixture.card("card-1").frontText, exact: true })).toBeVisible();
      await expect(page.getByRole("region", { name: "Card front text" })).toHaveCount(0);
      await expect.poll(() => readViewMode(page)).toBe(false);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-16 study-session 26 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-16 keeps long text and all controls reachable on a short viewport", async ({
    page,
  }) => {
    const fixture = createFixture("study-back-text-long", false);

    const { deck } =
      await test.step("Given: A short viewport with long text and all study controls enabled", async () => {
        const deck = fixture.deck();

        await page.setViewportSize({ width: 568, height: 320 });
        await fixture.apply(page, {
          preferences: {
            controls: {
              viewMode: true,
              showCardDetails: true,
              showSwipeButtonList: true,
              showPlaybackControls: true,
              showSkip: true,
            },
          },
        });
        await goto(page, `/deck/${deck.id}/study`);
        return { deck };
      });
    await test.step("When: Expand card actions and scroll to the reading surface", async () => {
      await page.getByRole("button", { name: "Open card actions" }).click();
    });
    const { surface } =
      await test.step("Then: The reading surface retains a usable height inside the viewport", async () => {
        const surface = page.getByRole("region", { name: "Card front text" });
        await surface.scrollIntoViewIfNeeded();
        await expect.poll(() => surface.evaluate((element) => element.clientHeight)).toBeGreaterThanOrEqual(160);
        await expect(surface).toBeInViewport();
        return { surface };
      });
    await test.step("When: Focus the reading surface and move to End", async () => {
      await surface.focus();
      await surface.press("End");
    });
    await test.step("Then: The entire long front can be reached", async () => {
      await expect
        .poll(() => surface.evaluate((element) => element.scrollTop + element.clientHeight >= element.scrollHeight - 1))
        .toBe(true);
    });
    for (const name of ["Swipe right: Good", "Play", "Skip"]) {
      const { button } = await test.step("When: Scroll the current study control into view", async () => {
        const button = page.getByRole("button", { name, exact: true });
        await button.scrollIntoViewIfNeeded();
        return { button };
      });
      await test.step("Then: The current control remains reachable", async () => {
        await expect(button).toBeInViewport();
      });
    }
    await test.step("Then: Reading stays enabled without advancing the session", async () => {
      await expect.poll(() => readViewMode(page)).toBe(true);
      expect((await readSession(page, fixture.user().uid, deck.id))?.currentIndex).toBe(0);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-11 study-session 21 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-11 allows touch scrolling and pinch enlargement without card actions", async ({
    page,
  }) => {
    const fixture = createFixture("study-back-text-long", false);

    const { deck, surface } = await test.step("Given: A mobile study card front open in reading mode", async () => {
      const deck = fixture.deck();

      await page.setViewportSize({ width: 390, height: 844 });
      await fixture.apply(page, { preferences: { controls: { viewMode: true } } });
      await goto(page, `/deck/${deck.id}/study`);
      const surface = page.getByRole("region", { name: "Card front text" });
      return { deck, surface };
    });
    await test.step("When: Touch-scroll the reading surface", async () => {
      await touchScroll(page, surface);
    });
    await test.step("Then: The reading surface scrolls", async () => {
      await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    });
    const { session, scale, x, y } =
      await test.step("Given: The reading surface geometry and mobile touch context are ready to pinch", async () => {
        const box = await surface.boundingBox();
        if (box === null) throw new Error("Missing reading surface");
        const session = await page.context().newCDPSession(page);
        await session.send("Emulation.setDeviceMetricsOverride", {
          width: 390,
          height: 844,
          deviceScaleFactor: 1,
          mobile: true,
        });
        const scale = await page.evaluate(() => window.visualViewport?.scale ?? 1);
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        return { session, scale, x, y };
      });
    await test.step("When: Pinch outward across the reading surface", async () => {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { id: 0, x: x - 30, y },
          { id: 1, x: x + 30, y },
        ],
      });
      for (const distance of [40, 55, 75, 100, 130]) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [
            { id: 0, x: x - distance, y },
            { id: 1, x: x + distance, y },
          ],
        });
      }
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    });
    await test.step("Then: The viewport enlarges without changing reading mode or position", async () => {
      await expect.poll(() => page.evaluate(() => window.visualViewport?.scale ?? 1)).toBeGreaterThan(scale);

      await session.detach();
      await expect.poll(() => readViewMode(page)).toBe(true);
      expect((await readSession(page, fixture.user().uid, deck.id))?.currentIndex).toBe(0);
    });
  });

  for (const language of ["en", "ja"] as const) {
    for (const remapped of [false, true]) {
      // @case PLAYWRIGHT-STUDY-SESSION-17 study-session 27 interaction normal
      // @title Match button labels and Help to directional actions
      test(`PLAYWRIGHT-STUDY-SESSION-17 names the current direction actions (${language}, remapped=${remapped})`, async ({
        page,
      }) => {
        const fixture = createFixture("study-session-start", false);

        const { deck, card } =
          await test.step("Given: A study deck with the scenario language and direction mappings", async () => {
            const deck = fixture.deck();
            const card = fixture.card("card-1");
            await fixture.apply(page, {
              preferences: {
                language,
                ...(remapped
                  ? {
                      controls: {
                        cardSwipeUp: "GoBack",
                        cardSwipeDown: "DoNothing",
                        cardSwipeLeft: "GoToNextCard",
                        cardSwipeRight: "RateHard",
                      },
                    }
                  : {}),
              },
            });
            return { deck, card };
          });
        const { progress, session, preferences, actions, buttons } =
          await test.step("Given: Study is open with its settled entry baseline", async () => {
            await goto(page, `/deck/${deck.id}/study`);
            await expect(page.getByRole("button", { name: card.frontText, exact: true })).toBeVisible();
            // Entering Study records its visit independently of the label-only interactions below.
            await expect
              .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.lastStudiedAt)
              .toBeGreaterThan(0);
            const progress = await readProgress(page, card.id);
            const session = await readSession(page, fixture.user().uid, deck.id);
            const preferences = await page.evaluate(() => localStorage.getItem("tango-config"));
            const directions =
              language === "en"
                ? ["Swipe left", "Swipe up", "Swipe down", "Swipe right"]
                : ["左へスワイプ", "上へスワイプ", "下へスワイプ", "右へスワイプ"];
            const actions = remapped
              ? language === "en"
                ? ["Skip", "End session", "No action", "Hard"]
                : ["スキップ", "学習を終了", "何もしない", "Hard"]
              : ["Again", "Easy", "Hard", "Good"];
            const buttons = directions.map((direction, index) =>
              page.getByRole("button", { name: `${direction}: ${actions[index]}`, exact: true })
            );
            return { progress, session, preferences, actions, buttons };
          });
        await test.step("Then: Direction buttons expose the current action names and descriptions", async () => {
          for (const [index, button] of buttons.entries()) {
            await expect(button).toBeVisible();
            await expect(button).toHaveText(actions[index]!);
            await expect(button).toHaveAccessibleDescription(actions[index]!);
          }
        });
        await test.step("When: Move keyboard focus to the next enabled direction action", async () => {
          await buttons[1]!.focus();
          await page.keyboard.press("Tab");
        });
        const { help } = await test.step("Then: Focus skips disabled actions when mappings require it", async () => {
          await expect(buttons[remapped ? 3 : 2]!).toBeFocused();
          if (remapped) await expect(buttons[2]!).toBeDisabled();
          const help = page.getByRole("button", {
            name: language === "en" ? "Open study help" : "学習ヘルプを開く",
            exact: true,
          });
          return { help };
        });
        await test.step("When: Open Study Help", async () => {
          await help.click();
        });
        await test.step("Then: Help describes each mapped action and leaving the current session", async () => {
          const dialog = page.getByRole("dialog");
          const expectedHelp = remapped
            ? language === "en"
              ? [
                  "End the current session and return to the deck list",
                  "No action",
                  "Go to the next card",
                  "Hard — answer and continue",
                ]
              : [
                  "現在の学習セッションを終了してデッキ一覧へ戻る",
                  "何もしない",
                  "次のカードへ移動",
                  "Hard（難しい）で回答して次へ",
                ]
            : language === "en"
              ? [
                  "Easy — answer and continue",
                  "Hard — answer and continue",
                  "Again — answer and continue",
                  "Good — answer and continue",
                ]
              : [
                  "Easy（簡単）で回答して次へ",
                  "Hard（難しい）で回答して次へ",
                  "Again（もう一度）で回答して次へ",
                  "Good（普通）で回答して次へ",
                ];
          for (const text of expectedHelp) await expect(dialog).toContainText(text);
          await expect(dialog).toContainText(
            language === "en"
              ? "Exit without ending the current study session"
              : "現在の学習セッションを終了せずに画面を離れる"
          );
        });
        await test.step("When: Dismiss help with Escape", async () => {
          await page.keyboard.press("Escape");
        });
        await test.step("Then: Focus returns without changing progress, session or preferences", async () => {
          await expect(help).toBeFocused();
          expect(await readProgress(page, card.id)).toEqual(progress);
          expect(await readSession(page, fixture.user().uid, deck.id)).toEqual(session);
          expect(await page.evaluate(() => localStorage.getItem("tango-config"))).toBe(preferences);
        });
      });
    }
  }

  for (const [key, rating] of [
    ["ArrowUp", "easy"],
    ["ArrowDown", "hard"],
    ["ArrowLeft", "again"],
    ["ArrowRight", "good"],
  ] as const) {
    // @case PLAYWRIGHT-STUDY-SESSION-18 study-session 28 interaction normal
    // @title Do not rate the next card on a held key
    test(`PLAYWRIGHT-STUDY-SESSION-18 ignores held ${key} after saving and accepts a fresh press`, async ({ page }) => {
      const fixture = createFixture("study-session-start", false);

      const { deck, session, second } =
        await test.step("Given: A study session with an unanswered first card", async () => {
          const deck = fixture.deck();
          const session = fixture.session();
          const first = fixture.card("card-1");
          const second = fixture.card("card-2");
          await fixture.apply(page);
          await goto(page, `/deck/${deck.id}/study`);
          await expect(page.getByText(first.frontText, { exact: true })).toBeVisible();
          return { deck, session, second };
        });
      await test.step("When: Press and hold the configured rating key", async () => {
        await page.keyboard.down(key);
      });
      const { savedSession, nextCard, answers } =
        await test.step("Then: One answer saves and the next card becomes ready", async () => {
          await expect(page.getByText(second.frontText, { exact: true })).toBeVisible();
          await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeEnabled();
          await expect.poll(() => readAnswers(page, session.sessionId)).toHaveLength(1);
          const savedSession = await readSession(page, fixture.user().uid, deck.id);
          const nextCard = await readCard(page, second.id);
          const answers = await readAnswers(page, session.sessionId);
          expect(answers[0]?.rating).toBe(rating);
          return { savedSession, nextCard, answers };
        });
      await test.step("When: Repeat keydown without releasing the held key", async () => {
        await page.keyboard.down(key);
      });
      await test.step("Then: No second answer or saved-state change occurs", async () => {
        await expect(page.getByText(second.frontText, { exact: true })).toBeVisible();
        expect(await readSession(page, fixture.user().uid, deck.id)).toEqual(savedSession);
        expect(await readCard(page, second.id)).toEqual(nextCard);
        expect(await readAnswers(page, session.sessionId)).toEqual(answers);
      });
      await test.step("When: Release the held key and press it freshly", async () => {
        await page.keyboard.up(key);
        await page.keyboard.press(key);
      });
      await test.step("Then: The next card is rated once with the configured rating", async () => {
        await expect(page.getByText(fixture.card("card-3").frontText, { exact: true })).toBeVisible();
        await expect.poll(() => readAnswers(page, session.sessionId)).toHaveLength(2);
        const nextAnswer = (await readAnswers(page, session.sessionId)).find((item) => item.cardId === second.id);
        expect(nextAnswer?.rating).toBe(rating);
        await expect.poll(() => readProgress(page, second.id)).toEqual({ reps: 1 });
      });
    });
  }

  // @case PLAYWRIGHT-STUDY-SESSION-09 study-session 19 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-09 toggles playback and swipe controls only on fresh presses", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck } =
      await test.step("Given: A study session with playback stopped and swipe controls visible", async () => {
        const deck = fixture.deck();
        await fixture.apply(page, { preferences: { study: { cardInterval: 60 } } });
        await goto(page, `/deck/${deck.id}/study`);
        await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
        return { deck };
      });
    await test.step("When: Press and hold Space", async () => {
      await page.keyboard.down("Space");
    });
    await test.step("Then: Autoplay starts", async () => {
      await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    });
    await test.step("When: Repeat Space keydown without releasing it", async () => {
      await page.keyboard.down("Space");
    });
    await test.step("Then: Autoplay remains active", async () => {
      await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    });
    await test.step("When: Release Space and press it freshly", async () => {
      await page.keyboard.up("Space");
      await page.keyboard.press("Space");
    });
    await test.step("Then: Autoplay pauses", async () => {
      await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    });
    await test.step("When: Press and hold the swipe-controls shortcut", async () => {
      await page.keyboard.down("b");
    });
    await test.step("Then: Swipe buttons are hidden", async () => {
      await expect(page.getByRole("button", { name: "Swipe right: Good" })).toHaveCount(0);
    });
    await test.step("When: Repeat the shortcut keydown without releasing it", async () => {
      await page.keyboard.down("b");
    });
    await test.step("Then: Swipe buttons remain hidden", async () => {
      await expect(page.getByRole("button", { name: "Swipe right: Good" })).toHaveCount(0);
    });
    await test.step("When: Release the shortcut and press it freshly", async () => {
      await page.keyboard.up("b");
      await page.keyboard.press("b");
    });
    await test.step("Then: Swipe buttons return without recording an answer or advancing", async () => {
      await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeVisible();
      await expect(page.getByText(fixture.card("card-1").frontText, { exact: true })).toBeVisible();
      expect((await readSession(page, fixture.user().uid, deck.id))?.currentIndex).toBe(0);
      expect(await readAnswers(page, fixture.session().sessionId)).toHaveLength(0);
      expect(await readProgress(page, fixture.card("card-1").id)).toEqual({ reps: 0 });
    });
  });

  for (const route of ["study", "view"] as const) {
    const id = route === "view" ? "PLAYWRIGHT-DECK-VIEW-27" : "PLAYWRIGHT-STUDY-SESSION-60";
    for (const reveal of ["Enter", "tap"] as const) {
      // @case PLAYWRIGHT-STUDY-SESSION-60 study-session 76 interaction normal
      // @title Preserve Space after revealing the answer
      // @case PLAYWRIGHT-DECK-VIEW-27 deck-view 79 interaction normal
      // @title Preserve Space controls after revealing the back
      test(`${id} toggles autoplay with Space after ${reveal} reveals the answer in ${route}`, async ({ page }) => {
        const fixture = createFixture("study-session-start", false);
        const deck = fixture.deck();
        const card = fixture.card("card-1");

        await test.step(`Given: Playback is stopped and ${reveal} reveals the first answer`, async () => {
          await fixture.apply(page, { preferences: { study: { cardInterval: 60 } } });
          await goto(page, `/deck/${deck.id}/${route}`);
          await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
          if (reveal === "Enter") await page.keyboard.press("Enter");
          else await page.getByText(card.frontText, { exact: true }).click();
          await expect(
            page.getByRole("region", { name: route === "view" ? "Card answer" : "Study answer" })
          ).toBeVisible();
        });
        await test.step("When: Press Space", async () => {
          await page.keyboard.press("Space");
        });
        await test.step("Then: Autoplay starts without recording an answer", async () => {
          await expect(page.getByRole("button", { name: "Pause", exact: true })).toHaveAttribute(
            "aria-pressed",
            "true"
          );
          expect(await readProgress(page, card.id)).toEqual({ reps: 0 });
        });
      });
    }
  }

  // Dispatch at the browser boundary so OS-reserved shortcuts cannot disappear before reaching the app.
  const sendModifiedKey = (
    page: Page,
    key: string,
    modifiers: Pick<KeyboardEventInit, "ctrlKey" | "metaKey" | "altKey" | "shiftKey">
  ) =>
    page.evaluate(
      ({ key, modifiers }) => {
        const event = new KeyboardEvent("keydown", { key, ...modifiers, bubbles: true, cancelable: true });
        let delivered = false;
        const observe = (received: KeyboardEvent) => {
          delivered = received === event;
        };
        window.addEventListener("keydown", observe);
        document.body.dispatchEvent(event);
        window.removeEventListener("keydown", observe);
        return { delivered, defaultPrevented: event.defaultPrevented };
      },
      { key, modifiers }
    );

  const shortcutModifiers = [
    { ctrlKey: true },
    { metaKey: true },
    { altKey: true },
    { ctrlKey: true, shiftKey: true },
    { metaKey: true, shiftKey: true },
    { altKey: true, shiftKey: true },
  ];

  // @case PLAYWRIGHT-STUDY-SESSION-19 study-session 29 interaction normal
  // @title Ignore modified study shortcuts
  test("PLAYWRIGHT-STUDY-SESSION-19 ignores delivered modified keys and then accepts ordinary input", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, first, before, session } =
      await test.step("Given: Study entry persistence has settled before card and session baselines", async () => {
        const deck = fixture.deck();
        const first = fixture.card("card-1");
        await fixture.apply(page);
        await goto(page, `/deck/${deck.id}/study`);
        await expect(page.getByText(first.frontText, { exact: true })).toBeVisible();
        // Wait for entry persistence so it cannot change the baseline during ignored-key checks.
        await expect
          .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.lastStudiedAt)
          .toBeGreaterThan(0);
        const before = await readCard(page, first.id);
        const session = await readSession(page, fixture.user().uid, deck.id);
        return { deck, first, before, session };
      });
    for (const modifiers of shortcutModifiers) {
      for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " ", "b"]) {
        const delivery =
          await test.step(`When: Deliver ${JSON.stringify(key)} with ${JSON.stringify(modifiers)}`, async () =>
            sendModifiedKey(page, key, modifiers));
        await test.step("Then: Modified shortcuts are delivered and ignored", async () => {
          expect(delivery).toEqual({ delivered: true, defaultPrevented: false });
          await expect(page.getByText(first.frontText, { exact: true })).toBeVisible();
          await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
          await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeVisible();
        });
      }
    }
    await test.step("Then: All modified shortcuts leave saved card, session and answer history unchanged", async () => {
      expect(await readCard(page, first.id)).toEqual(before);
      expect(await readSession(page, fixture.user().uid, deck.id)).toEqual(session);
      expect(await readAnswers(page, fixture.session().sessionId)).toHaveLength(0);
    });
    await test.step("When: Reveal the answer with ordinary Enter", async () => {
      await page.keyboard.press("Enter");
    });
    await test.step("Then: The current card answer appears", async () => {
      await expect(page.getByRole("region", { name: "Study answer" })).toContainText(first.backText);
    });
    await test.step("When: Close the answer and rate the card with an ordinary ArrowRight", async () => {
      await page.keyboard.press("Enter");
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: One Good answer saves and study advances", async () => {
      await expect(page.getByText(fixture.card("card-2").frontText, { exact: true })).toBeVisible();
      await expect.poll(() => readAnswers(page, fixture.session().sessionId)).toHaveLength(1);
      expect((await readAnswers(page, fixture.session().sessionId))[0]?.rating).toBe("good");
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-19 keeps view mode persisted until an unmodified Enter", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, surface, before } =
      await test.step("Given: A study card front open with reading mode persisted", async () => {
        const deck = fixture.deck();
        await fixture.apply(page, { preferences: { controls: { viewMode: true } } });
        await goto(page, `/deck/${deck.id}/study`);
        const surface = page.getByRole("region", { name: "Card front text" });
        await expect(surface).toBeVisible();
        await expect
          .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.lastStudiedAt)
          .toBeGreaterThan(0);
        const before = await readHeldData(page, fixture);
        return { deck, surface, before };
      });
    for (const modifiers of shortcutModifiers) {
      const delivery = await test.step(`When: Deliver Enter with ${JSON.stringify(modifiers)}`, async () =>
        sendModifiedKey(page, "Enter", modifiers));
      await test.step("Then: Modified Enter leaves the readable front and preference unchanged", async () => {
        expect(delivery).toEqual({ delivered: true, defaultPrevented: false });
        await expect(surface).toBeVisible();
        expect(await readViewMode(page)).toBe(true);
      });
    }
    await test.step("Then: Modified Enter preserves held state before reload", async () => {
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
    await test.step("When: Reload study after the modified shortcuts", async () => {
      await reload(page);
    });
    await test.step("Then: Reading mode remains visible", async () => {
      await expect(surface).toBeVisible();
    });
    await test.step("When: Focus the reading surface and press Enter", async () => {
      await surface.focus();
      await page.keyboard.down("Enter");
    });
    await test.step("Then: Ordinary Enter exits reading mode", async () => {
      await expect.poll(() => readViewMode(page)).toBe(false);
    });
    await test.step("When: Repeat Enter keydown without releasing it", async () => {
      await page.keyboard.down("Enter");
    });
    await test.step("Then: The current card stays unflipped", async () => {
      await expect(page.getByText(fixture.card("card-1").frontText, { exact: true })).toBeVisible();
    });
    await test.step("When: Release Enter and press it freshly", async () => {
      await page.keyboard.up("Enter");
      await page.keyboard.press("Enter");
    });
    await test.step("Then: The answer appears without advancing or recording an answer", async () => {
      await expect(page.getByRole("region", { name: "Study answer" })).toBeVisible();
      expect((await readSession(page, fixture.user().uid, deck.id))?.currentIndex).toBe(0);
      expect(await readAnswers(page, fixture.session().sessionId)).toHaveLength(0);
      expect(await readProgress(page, fixture.card("card-1").id)).toEqual({ reps: 0 });
    });
  });
});

test.describe("study-back-text conditions", () => {
  const revealAnswer = async (page: Page, frontText: string) => {
    await page.getByRole("button", { name: frontText, exact: true }).click();
    return page.getByRole("region", { name: "Study answer" });
  };

  const selectBackText = async (page: Page, backText: string) => {
    const textRect = await page.getByText(backText, { exact: true }).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return { left: rect.left, right: rect.right, y: rect.top + rect.height / 2 };
    });
    await page.mouse.move(textRect.left + 1, textRect.y);
    await page.mouse.down();
    await page.mouse.move(textRect.right - 1, textRect.y, { steps: 5 });
    await page.mouse.up();
  };

  // @case PLAYWRIGHT-STUDY-SESSION-21 study-session 31 interaction normal
  // @title Distinguish revealing, tapping and text selection
  test("PLAYWRIGHT-STUDY-SESSION-21 reveals the current Card answer without changing progress", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, session, currentCard, before } =
      await test.step("Given: An active study session with an unrevealed card", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        const before = await readProgress(page, currentCard.id);
        return { deck, session, currentCard, before };
      });
    const { answerRegion } = await test.step("When: Reveal the current card answer", async () => {
      const answerRegion = await revealAnswer(page, currentCard.frontText);
      return { answerRegion };
    });
    await test.step("Then: The answer is visible without changing progress or position", async () => {
      await expect(answerRegion).toBeVisible();
      await expect(page.getByText(currentCard.backText, { exact: true })).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual(before);
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-21 selects answer text without changing the Card state", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, session, currentCard } =
      await test.step("Given: An active study session with answer text", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);
        return { deck, session, currentCard };
      });
    await test.step("When: Reveal and select the current card answer", async () => {
      await goto(page, `/deck/${deck.id}/study`);
      await revealAnswer(page, currentCard.frontText);
      await selectBackText(page, currentCard.backText);
    });
    await test.step("Then: The answer text is selected without rating or advancing", async () => {
      await expect(page.getByText(currentCard.backText, { exact: true })).toBeVisible();
      await expect
        .poll(async () => page.evaluate(() => window.getSelection()?.toString() ?? ""))
        .toContain(currentCard.backText);
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-21 keeps the answer open when one letter is selected", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);
    const currentCard = fixture.card("card-1");
    const backText = page.getByText(currentCard.backText, { exact: true });

    await test.step("Given: The current answer is open", async () => {
      await fixture.apply(page);
      await goto(page, `/deck/${fixture.deck().id}/study`);
      await revealAnswer(page, currentCard.frontText);
    });
    await test.step("When: Select one letter of the answer with a mouse drag shorter than a swipe", async () => {
      const letter = await backText.evaluate((element) => {
        const range = document.createRange();
        const text = element.firstChild!;
        const index = text.textContent!.indexOf("n");
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        const { left, right, top, height } = range.getBoundingClientRect();
        return { left, right, y: top + height / 2 };
      });
      await page.mouse.move(letter.left + 1, letter.y);
      await page.mouse.down();
      await page.mouse.move(letter.right - 1, letter.y, { steps: 3 });
      await page.mouse.up();
    });
    await test.step("Then: The letter stays selected on the open answer without a rating", async () => {
      expect(await page.evaluate(() => window.getSelection()!.toString())).toBe("n");
      await expect(backText).toBeVisible();
      expect(await readAnswers(page, fixture.session().sessionId)).toEqual([]);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-75 study-session 91 interaction normal
  // @title Follow links in the Study answer without returning to the front
  test("PLAYWRIGHT-STUDY-SESSION-75 keeps the Study answer open when its links are followed", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);
    const first = fixture.card("card-1");
    const answer = page.getByRole("region", { name: "Study answer" });
    const reference = answer.locator("a[data-footnote-ref]");
    const footnote = answer.getByText("This is proof text at the end.");
    const backLink = answer.getByRole("link", { name: "Back to reference 1", exact: true });
    await test.step("Given: A math answer with a footnote is open in Study", async () => {
      fixture.state.remote.cards = fixture.state.remote.cards.map((card) =>
        card.id === first.id
          ? {
              ...card,
              backText: "Read this proof.[^proof]\n\nA short detail.\n\n[^proof]: This is proof text at the end.",
              tags: ["math"],
            }
          : card
      );
      await fixture.apply(page);
      await goto(page, `/deck/${fixture.deck().id}/study`);
      await revealAnswer(page, first.frontText);
      await expect(footnote).toBeVisible();
    });
    for (const [input, follow] of [
      ["a click", (link: Locator) => link.click()],
      ["Enter", (link: Locator) => link.press("Enter")],
    ] as const) {
      await test.step(`When: Follow the footnote reference with ${input}`, () => follow(reference));
      await test.step("Then: The address points to the footnote, which is readable on the open answer", async () => {
        await expect(page).toHaveURL(/#user-content-fn-proof$/);
        await expect(footnote).toBeInViewport();
      });
      await test.step(`When: Follow the link back to the reference with ${input}`, () => follow(backLink));
      await test.step("Then: The address points to the reference, which is readable on the open answer", async () => {
        await expect(page).toHaveURL(/#user-content-fnref-proof$/);
        await expect(reference).toBeInViewport();
      });
    }
    await test.step("When: Click the ordinary text of the answer", () =>
      answer.getByText("A short detail.", { exact: true }).click());
    await test.step("Then: The front of the same card returns without a rating", async () => {
      await expect(page.getByRole("button", { name: first.frontText, exact: true })).toBeVisible();
      await expect(answer).toHaveCount(0);
      expect(await readAnswers(page, fixture.session().sessionId)).toEqual([]);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-21 returns to the same Card front when answer overlays are disabled", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, session, currentCard } =
      await test.step("Given: The current answer is open with overlay actions disabled", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        await revealAnswer(page, currentCard.frontText);
        await expect(page.getByRole("button", { name: "Swipe left", exact: true })).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Swipe right", exact: true })).toHaveCount(0);
        return { deck, session, currentCard };
      });
    await test.step("When: Click the answer text", async () => {
      await page.getByText(currentCard.backText, { exact: true }).click();
    });
    await test.step("Then: The same card front returns without changing progress", async () => {
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      await expect(page.getByText(currentCard.backText, { exact: true })).toBeHidden();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-22 study-session 32 interaction normal
  // @title Keep long answers readable above narrow controls
  test("PLAYWRIGHT-STUDY-SESSION-22 scrolls a long answer without changing the Card state", async ({ page }) => {
    const fixture = createFixture("study-back-text-long", false);

    const { deck, session, currentCard, answerRegion, initialScroll } =
      await test.step("Given: A long answer open at the top of its scroll region", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        const answerRegion = await revealAnswer(page, currentCard.frontText);
        const initialScroll = await answerRegion.evaluate((element) => ({
          clientHeight: element.clientHeight,
          scrollHeight: element.scrollHeight,
          scrollTop: element.scrollTop,
        }));
        expect(initialScroll.scrollHeight).toBeGreaterThan(initialScroll.clientHeight);
        expect(initialScroll.scrollTop).toBe(0);
        return { deck, session, currentCard, answerRegion, initialScroll };
      });
    await test.step("When: Scroll the answer with the mouse wheel", async () => {
      await answerRegion.hover();
      await page.mouse.wheel(0, initialScroll.clientHeight);
    });
    await test.step("Then: The answer scrolls without changing the card or session", async () => {
      await expect.poll(async () => answerRegion.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await expect(answerRegion).toContainText(currentCard.backText.split("\n").at(-1) ?? currentCard.backText);
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-23 study-session 33 interaction normal
  // @title Trigger only the assigned action on each answer overlay
  test("PLAYWRIGHT-STUDY-SESSION-23 runs the mapped left overlay action once and shows the next Card front", async ({
    page,
  }) => {
    const fixture = createFixture("study-back-text-overlays", false);

    const { deck, session, currentCard, nextCard } =
      await test.step("Given: The current answer is open with a mapped left overlay", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        const nextCard = fixture.card("card-2");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        await revealAnswer(page, currentCard.frontText);
        return { deck, session, currentCard, nextCard };
      });
    await test.step("When: Activate the left answer overlay", async () => {
      await page.getByRole("button", { name: "Swipe left", exact: true }).click();
    });
    await test.step("Then: The assigned Good rating is saved once and the next card front is shown", async () => {
      await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
      await expect(page.getByText(nextCard.backText, { exact: true })).toBeHidden();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 1 });
      await expect.poll(() => ratings(page, session.sessionId)).toEqual([{ cardId: currentCard.id, rating: "good" }]);
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex + 1);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-23 runs the mapped right overlay action once and shows the next Card front", async ({
    page,
  }) => {
    const fixture = createFixture("study-back-text-overlays", false);

    const { deck, session, currentCard, nextCard } =
      await test.step("Given: The current answer is open with a mapped right overlay", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        const nextCard = fixture.card("card-2");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        await revealAnswer(page, currentCard.frontText);
        return { deck, session, currentCard, nextCard };
      });
    await test.step("When: Activate the right answer overlay", async () => {
      await page.getByRole("button", { name: "Swipe right", exact: true }).click();
    });
    await test.step("Then: The assigned Again rating is saved once and the next card front is shown", async () => {
      await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
      await expect(page.getByText(nextCard.backText, { exact: true })).toBeHidden();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 1 });
      await expect.poll(() => ratings(page, session.sessionId)).toEqual([{ cardId: currentCard.id, rating: "again" }]);
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex + 1);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-22 keeps the full answer width beneath overlays on a narrow viewport", async ({
    page,
  }) => {
    const fixture = createFixture("study-back-text-overlays", false);

    const { deck, session, currentCard } =
      await test.step("Given: A narrow viewport with a long-answer study card", async () => {
        await page.setViewportSize({ width: 320, height: 568 });
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);
        return { deck, session, currentCard };
      });
    const { answerRegion } = await test.step("When: Open study and reveal the answer", async () => {
      await goto(page, `/deck/${deck.id}/study`);
      const answerRegion = await revealAnswer(page, currentCard.frontText);
      return { answerRegion };
    });
    await test.step("Then: The answer fills the region beneath both overlays without advancing", async () => {
      const answerContent = page.locator("[data-study-answer-content]");
      const backTextSurface = answerContent.locator(":scope > *").first();
      const leftOverlayButton = page.getByRole("button", { name: "Swipe left", exact: true });
      const rightOverlayButton = page.getByRole("button", { name: "Swipe right", exact: true });
      const answerText = page.getByText(currentCard.backText, { exact: true });
      const answerRegionBounds = await answerRegion.boundingBox();
      const backTextSurfaceBounds = await backTextSurface.boundingBox();
      const leftOverlayBounds = await leftOverlayButton.boundingBox();
      const rightOverlayBounds = await rightOverlayButton.boundingBox();
      if (
        answerRegionBounds == null ||
        backTextSurfaceBounds == null ||
        leftOverlayBounds == null ||
        rightOverlayBounds == null
      ) {
        throw new Error("Expected visible answer region, back text, and overlays");
      }

      expect(backTextSurfaceBounds.x).toBe(answerRegionBounds.x);
      expect(backTextSurfaceBounds.width).toBe(answerRegionBounds.width);
      expect(leftOverlayBounds.x + leftOverlayBounds.width).toBeGreaterThan(backTextSurfaceBounds.x);
      expect(rightOverlayBounds.x).toBeLessThan(backTextSurfaceBounds.x + backTextSurfaceBounds.width);

      await expect(answerText).toBeVisible();
      await expect(leftOverlayButton).toBeVisible();
      await expect(rightOverlayButton).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-22 scrolls a long answer with wheel and touch from edge overlays", async ({
    page,
  }) => {
    const fixture = createFixture("study-back-text-overlays-long", false);

    const { deck, session, currentCard, answerRegion, initialScroll, leftOverlay, rightOverlay, rightOverlayBounds } =
      await test.step("Given: A long answer open at the top with visible edge overlays", async () => {
        await page.setViewportSize({ width: 320, height: 568 });
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        const answerRegion = await revealAnswer(page, currentCard.frontText);
        const initialScroll = await answerRegion.evaluate((element) => ({
          clientHeight: element.clientHeight,
          scrollHeight: element.scrollHeight,
          scrollTop: element.scrollTop,
        }));
        expect(initialScroll.scrollHeight).toBeGreaterThan(initialScroll.clientHeight);
        expect(initialScroll.scrollTop).toBe(0);

        const leftOverlay = page.getByRole("button", { name: "Swipe left", exact: true });
        const rightOverlay = page.getByRole("button", { name: "Swipe right", exact: true });
        await expect(leftOverlay).toBeVisible();
        await expect(rightOverlay).toBeVisible();
        const rightOverlayBounds = await rightOverlay.boundingBox();
        if (rightOverlayBounds == null) throw new Error("Expected a visible right back text overlay");
        expect(rightOverlayBounds.x + rightOverlayBounds.width).toBeLessThan(page.viewportSize()?.width ?? 0);
        return {
          deck,
          session,
          currentCard,
          answerRegion,
          initialScroll,
          leftOverlay,
          rightOverlay,
          rightOverlayBounds,
        };
      });
    await test.step("When: Scroll from the left overlay with the mouse wheel", async () => {
      await leftOverlay.hover();
      await page.mouse.wheel(0, initialScroll.clientHeight);
    });
    await test.step("Then: The answer scrolls from the overlay", async () => {
      await expect.poll(async () => answerRegion.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    });
    await test.step("When: Reset scrolling and drag upward from the right overlay by touch", async () => {
      await answerRegion.evaluate((element) => {
        element.scrollTop = 0;
      });

      const touchSession = await page.context().newCDPSession(page);
      // The study dock sits over the overlay's lower end, so touch within the answer region above it.
      const answerBounds = await visibleCardArea(page, answerRegion);
      const touchX = rightOverlayBounds.x + rightOverlayBounds.width / 2;
      const touchStartY = answerBounds.y + answerBounds.height * 0.75;
      const touchEndY = answerBounds.y + answerBounds.height * 0.25;
      await touchSession.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
      await touchSession.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ id: 0, x: touchX, y: touchStartY }],
      });
      for (const fraction of [0.25, 0.5, 0.75, 1]) {
        await touchSession.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ id: 0, x: touchX, y: touchStartY + (touchEndY - touchStartY) * fraction }],
        });
      }
      await touchSession.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    });
    await test.step("Then: Touch scrolls the answer without rating or advancing", async () => {
      await expect.poll(async () => answerRegion.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await expect(leftOverlay).toBeVisible();
      await expect(rightOverlay).toBeVisible();
      await expect(page.getByText(currentCard.backText, { exact: true })).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
    });
  });
});

test.describe("navigation conditions", () => {
  const openView = async (page: Page, deckName: string) => {
    await page.getByRole("button", { name: `Open actions for ${deckName}`, exact: true }).click();
    await page.getByRole("menuitem", { name: "View", exact: true }).click();
  };

  const expectFront = async (page: Page, frontText: string) => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText(frontText);
    await expect(page.getByRole("region", { name: "Card answer", exact: true })).toHaveCount(0);
  };

  const mouseSwipe = async (
    page: Page,
    surface: Locator,
    direction: "left" | "right" | "up" | "down",
    button: "left" | "middle" | "right" = "left"
  ) => {
    const bounds = await surface.boundingBox();
    if (bounds === null) throw new Error("Expected a visible Card surface");
    const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    const dx = direction === "left" ? -bounds.width * 0.3 : direction === "right" ? bounds.width * 0.3 : 0;
    const dy = direction === "up" ? -bounds.height * 0.3 : direction === "down" ? bounds.height * 0.3 : 0;
    await page.mouse.move(center.x, center.y);
    await page.mouse.down({ button });
    await page.mouse.move(center.x + dx, center.y + dy, { steps: 5 });
    await page.mouse.up({ button });
  };

  const studyPreferences: E2EConfigOverrides = {
    appearance: { hideBodyWhenCardChanged: false },
    study: { defaultAutoPlay: true, cardInterval: 1 },
    controls: { cardSwipeLeft: "RateGood", cardSwipeRight: "RateEasy" },
  };

  // @case PLAYWRIGHT-DECK-VIEW-09 deck-view 61 interaction normal
  // @title Browse from the first front and leave at the ends
  test("PLAYWRIGHT-DECK-VIEW-09 browses remote Cards without changing learning data or preferences", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-middle", false);

    const { deck, first, second, third, before } =
      await test.step("Given: A remote deck with active study data and configured viewing preferences", async () => {
        const deck = fixture.deck();
        const first = fixture.card("card-1");
        const second = fixture.card("card-2");
        const third = fixture.card("card-3");
        await fixture.apply(page, { preferences: studyPreferences });
        await goto(page, "/");
        await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
        const before = await readHeldData(page, fixture);
        return { deck, first, second, third, before };
      });
    await test.step("When: Choose View from the deck actions", async () => {
      await openView(page, deck.name);
    });
    const { front, answer } =
      await test.step("Then: The first card opens with browsing controls and progress", async () => {
        await expect(page).toHaveURL(`/deck/${deck.id}/view`);
        await expectFront(page, first.frontText);
        await expect(page.getByLabel("Viewing progress")).toHaveAttribute("aria-valuetext", "1 of 3");
        await expect(page.getByRole("button", { name: "Swipe up" })).toBeDisabled();
        await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();

        const front = page.getByRole("button", { name: "Card front", exact: true });
        const answer = page.getByRole("region", { name: "Card answer", exact: true });
        return { front, answer };
      });
    await test.step("When: Try non-primary drags, vertical gestures and vertical arrow keys", async () => {
      await mouseSwipe(page, front, "right", "right");
      await mouseSwipe(page, front, "right", "middle");
      await mouseSwipe(page, front, "up");
      await mouseSwipe(page, front, "down");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowDown");
    });
    await test.step("Then: Unsupported navigation leaves the first card front unchanged", async () => {
      await expectFront(page, first.frontText);
    });
    await test.step("When: Click the first card front", async () => {
      await front.getByText(first.frontText, { exact: true }).click();
    });
    await test.step("Then: Its answer is revealed", async () => {
      await expect(answer).toContainText(first.backText);
    });
    await test.step("When: Click the first card answer", async () => {
      await answer.getByText(first.backText, { exact: true }).click();
    });
    await test.step("Then: The same card front returns", async () => {
      await expectFront(page, first.frontText);
    });
    await test.step("When: Swipe the first card front right", async () => {
      await mouseSwipe(page, front, "right");
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Reveal the second answer and swipe it left", async () => {
      await front.getByText(second.frontText, { exact: true }).click();
      await mouseSwipe(page, answer, "left");
    });
    await test.step("Then: The first card front returns", async () => {
      await expectFront(page, first.frontText);
    });
    await test.step("When: Reveal the first answer and swipe it right", async () => {
      await front.getByText(first.frontText, { exact: true }).click();
      await mouseSwipe(page, answer, "right");
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Swipe the second card front left", async () => {
      await mouseSwipe(page, front, "left");
    });
    await test.step("Then: The first card front returns", async () => {
      await expectFront(page, first.frontText);
    });
    await test.step("When: Press ArrowRight from the first card", async () => {
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Press ArrowRight from the second card", async () => {
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The third card front appears", async () => {
      await expectFront(page, third.frontText);
    });
    await test.step("When: Reveal the third answer and press ArrowLeft", async () => {
      await front.getByText(third.frontText, { exact: true }).click();
      await page.keyboard.press("ArrowLeft");
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Choose Next card", async () => {
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    });
    await test.step("Then: The third card front appears", async () => {
      await expectFront(page, third.frontText);
    });
    await test.step("When: Choose Previous card", async () => {
      await page.getByRole("button", { name: "Previous card", exact: true }).click();
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Reveal the second answer and press ArrowRight", async () => {
      await front.getByText(second.frontText, { exact: true }).click();
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The third card front appears", async () => {
      await expectFront(page, third.frontText);
    });
    await test.step("When: Navigate forward past the final card", async () => {
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: Viewing returns to the deck list", async () => {
      await expect(page).toHaveURL(/\/$/);
    });
    await test.step("When: Reopen View mode", async () => {
      await openView(page, deck.name);
    });
    await test.step("Then: Viewing restarts at the first card", async () => {
      await expectFront(page, first.frontText);
    });
    await test.step("When: Navigate backward before the first card", async () => {
      await page.keyboard.press("ArrowLeft");
    });
    await test.step("Then: Viewing exits without changing held learning data or preferences", async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
  });

  test("PLAYWRIGHT-DECK-VIEW-09 resets local-only viewing position on reload and reentry without saving", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start", true);

    const { local, deck, studyFront, before, first, second } =
      await test.step("Given: An anonymous deck with an active study session and View mode open", async () => {
        await fixture.apply(page, { preferences: studyPreferences });
        const local = {
          deck: fixture.deck(),
          first: fixture.card("card-1"),
          second: fixture.card("card-2"),
          cards: fixture.state.remote.cards,
        };
        const { deck } = local;
        const studyFront = local.first.frontText;

        await goto(page, "/");
        await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
        const before = await readHeldData(page, fixture);
        await openView(page, deck.name);
        const viewFront = await page.getByRole("button", { name: "Card front", exact: true }).innerText();
        expect(local.cards.map((card) => card.frontText)).toContain(viewFront);
        const [first, second] =
          viewFront === local.first.frontText ? [local.first, local.second] : [local.second, local.first];
        return { local, deck, studyFront, before, first, second };
      });
    await test.step("When: Reveal the first card answer", async () => {
      await page.getByText(first.frontText, { exact: true }).click();
    });
    await test.step("Then: The first answer is shown", async () => {
      await expect(page.getByRole("region", { name: "Card answer", exact: true })).toContainText(first.backText);
    });
    await test.step("When: Navigate to the next card", async () => {
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Reveal the second card answer", async () => {
      await page.getByText(second.frontText, { exact: true }).click();
    });
    await test.step("Then: The second answer is shown", async () => {
      await expect(page.getByRole("region", { name: "Card answer", exact: true })).toContainText(second.backText);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
    await test.step("When: Reload View mode", async () => {
      await reload(page);
    });
    await test.step("Then: Viewing resets to the first card front", async () => {
      await expectFront(page, first.frontText);
    });
    await test.step("When: Choose Next card", async () => {
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Return to the deck list", async () => {
      await page.getByRole("button", { name: "Back to deck list", exact: true }).first().click();
    });
    await test.step("Then: The deck list opens", async () => {
      await expect(page).toHaveURL(/\/$/);
    });
    await test.step("When: Reenter View mode", async () => {
      await openView(page, deck.name);
    });
    await test.step("Then: Viewing restarts at the first card", async () => {
      await expectFront(page, first.frontText);
    });
    await test.step("When: Navigate backward before the first card", async () => {
      await page.getByRole("button", { name: "Previous card", exact: true }).click();
    });
    await test.step("Then: Viewing exits to the deck list", async () => {
      await expect(page).toHaveURL(/\/$/);
    });
    await test.step("When: Reenter View mode and advance once", async () => {
      await openView(page, deck.name);
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Advance past the final card", async () => {
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    });
    await test.step("Then: Viewing exits without changing held data", async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
    await test.step("When: Continue the original study session", async () => {
      await goto(page, "/");
      await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
    });
    await test.step("Then: Study position and every saved card field remain unchanged", async () => {
      await expect(page.getByText(studyFront, { exact: true })).toBeVisible();
      await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("0");
      expect(
        (await snapshot(page)).cards.map(({ frontText, backText, tags, uniqueKey }) => ({
          frontText,
          backText,
          tags,
          uniqueKey,
        }))
      ).toEqual(
        local.cards.map(({ frontText, backText, tags, uniqueKey }) => ({ frontText, backText, tags, uniqueKey }))
      );
    });
  });

  // @case PLAYWRIGHT-DECK-VIEW-10 deck-view 62 interaction normal
  // @title Browse all cards independently of study settings
  test("PLAYWRIGHT-DECK-VIEW-10 views all cards in standard order independently of study conditions", async ({
    page,
  }) => {
    const fixture = createFixture("study-filter", false);

    const { deck, matching, before } =
      await test.step("Given: A deck with saved study conditions and shuffled study enabled", async () => {
        const deck = fixture.deck();
        const matching = ["card-1", "card-2", "card-3", "card-4", "card-5"].map((id) => fixture.card(id));
        await fixture.apply(page, { preferences: { study: { shuffled: true } } });
        await goto(page, "/");
        await expect(page.getByRole("button", { name: `Study ${deck.name}`, exact: true })).toBeVisible();
        const before = await readHeldData(page, fixture);
        return { deck, matching, before };
      });
    await test.step("When: Open the deck in View mode", async () => {
      await openView(page, deck.name);
    });
    for (const [index, card] of matching.entries()) {
      await test.step("Then: The next card and progress follow standard browsing order", async () => {
        await expectFront(page, card.frontText);
        await expect(page.getByLabel("Viewing progress")).toHaveAttribute(
          "aria-valuetext",
          `${String(index + 1)} of 5`
        );
      });
      await test.step("When: Advance to the next browsing card", async () => {
        await page.getByRole("button", { name: "Next card", exact: true }).click();
      });
    }
    await test.step("Then: Browsing exits after every card without changing held data", async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
  });

  test("PLAYWRIGHT-DECK-VIEW-10 includes future reviews in read-only viewing", async ({ page }) => {
    const fixture = createFixture("study-review-schedule", false);

    const { unscheduled, future, before } =
      await test.step("Given: View mode starts with a due card in a review-scheduled deck", async () => {
        const deck = fixture.deck();
        const due = fixture.card("card-due");
        const unscheduled = fixture.card("card-unscheduled");
        const future = fixture.card("card-future");
        await fixture.apply(page, { preferences: { study: { useCardInterval: true } } });
        await goto(page, "/");
        await expect(page.getByRole("button", { name: `Open actions for ${deck.name}`, exact: true })).toBeVisible();
        const before = await readHeldData(page, fixture);
        await openView(page, deck.name);
        await expectFront(page, due.frontText);
        await expect(page.getByLabel("Viewing progress")).toHaveAttribute("aria-valuetext", "1 of 3");
        return { unscheduled, future, before };
      });
    await test.step("When: Advance to the future review card", async () => {
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    });
    await test.step("Then: Future reviews remain available for browsing", async () => {
      await expectFront(page, future.frontText);
    });
    await test.step("When: Reveal the future card answer", async () => {
      await page.getByRole("button", { name: "Card front" }).click();
    });
    await test.step("Then: Its saved back text is shown", async () => {
      await expect(page.getByRole("region", { name: "Card answer" })).toContainText(future.backText);
    });
    await test.step("When: Close the answer and advance to the unscheduled card", async () => {
      await page.getByRole("region", { name: "Card answer" }).click();
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    });
    await test.step("Then: The unscheduled card front appears", async () => {
      await expectFront(page, unscheduled.frontText);
    });
    await test.step("When: Advance beyond the final card", async () => {
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    });
    await test.step("Then: Viewing exits without changing held data", async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
  });

  // @case PLAYWRIGHT-DECK-VIEW-06 deck-view 58 interaction normal
  test("PLAYWRIGHT-DECK-VIEW-06 recovers from empty and missing Deck views without saving", async ({ page }) => {
    const fixture = createFixture("browse-filter", false);

    const { before } = await test.step("Given: An empty deck view with no browsing controls", async () => {
      const deck = fixture.deck();
      await fixture.apply(page);
      await goto(page, "/");
      await expect(page.getByRole("button", { name: `Open actions for ${deck.name}`, exact: true })).toBeVisible();
      const before = await readHeldData(page, fixture);
      await openView(page, deck.name);
      await expect(page.getByText("No cards yet", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Next card", exact: true })).toHaveCount(0);
      return { before };
    });
    await test.step("When: Return from the empty deck view", async () => {
      await page.getByRole("button", { name: "Back to deck list", exact: true }).first().click();
    });
    await test.step("Then: The deck list opens", async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
    await test.step("When: Open a missing deck view route", async () => {
      await goto(page, `/deck/${fixture.id("missing")}/view`);
    });
    await test.step("Then: Missing-deck guidance replaces browsing controls", async () => {
      await expect(page.getByRole("heading", { name: "Deck not found", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Next card", exact: true })).toHaveCount(0);
    });
    await test.step("When: Choose Go home", async () => {
      await page.getByRole("button", { name: "Go home", exact: true }).click();
    });
    await test.step("Then: Home opens without submitting any changes", async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
  });

  // @case PLAYWRIGHT-DECK-VIEW-12 deck-view 64 interaction normal
  test("PLAYWRIGHT-DECK-VIEW-12 scrolls one long answer with touch and exits at either horizontal boundary", async ({
    page,
  }) => {
    const fixture = createFixture("study-back-text-long", false);

    const { deck, card, before } = await test.step("Given: A single-card deck in a narrow viewport", async () => {
      const deck = fixture.deck();
      const card = fixture.card("card-1");

      await page.setViewportSize({ width: 320, height: 568 });
      await fixture.apply(page);
      await goto(page, "/");
      const before = await readHeldData(page, fixture);
      return { deck, card, before };
    });
    await test.step("When: Open View mode", async () => {
      await openView(page, deck.name);
    });
    await test.step("Then: The card front and one-card progress are shown", async () => {
      await expectFront(page, card.frontText);
      await expect(page.getByLabel("Viewing progress")).toHaveAttribute("aria-valuetext", "1 of 1");
    });
    await test.step("When: Tap the card front", async () => {
      await touchGesture(page, page.getByRole("button", { name: "Card front", exact: true }));
    });
    const { answer, height } = await test.step("Then: Its answer overflows the visible answer region", async () => {
      const answer = page.getByRole("region", { name: "Card answer", exact: true });
      await expect(answer).toBeVisible();
      const height = await answer.evaluate((element) => ({
        client: element.clientHeight,
        scroll: element.scrollHeight,
      }));
      expect(height.scroll).toBeGreaterThan(height.client);
      return { answer, height };
    });
    await test.step("When: Scroll the answer with the mouse wheel", async () => {
      await answer.hover();
      await page.mouse.wheel(0, height.client);
    });
    await test.step("Then: The answer scroll position increases", async () => {
      await expect.poll(() => answer.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    });
    await test.step("When: Reset scrolling and drag the answer upward by touch", async () => {
      await answer.evaluate((element) => {
        element.scrollTop = 0;
      });
      await touchGesture(page, answer, "up");
    });
    await test.step("Then: Touch scrolling reaches the long answer content", async () => {
      await expect.poll(() => answer.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await expect(answer).toContainText(card.backText.split("\n").at(-1) ?? card.backText);
    });
    await test.step("When: Swipe left past the beginning of the single-card deck", async () => {
      await touchGesture(page, answer, "left");
    });
    await test.step("Then: Viewing exits to the deck list", async () => {
      await expect(page).toHaveURL(/\/$/);
    });
    await test.step("When: Reenter View mode", async () => {
      await openView(page, deck.name);
    });
    await test.step("Then: The card front is restored", async () => {
      await expectFront(page, card.frontText);
    });
    await test.step("When: Swipe right past the end of the single-card deck", async () => {
      await touchGesture(page, page.getByRole("button", { name: "Card front", exact: true }), "right");
    });
    await test.step("Then: Viewing exits without submitting changes", async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
  });

  // @case PLAYWRIGHT-DECK-VIEW-22 deck-view 74 interaction normal
  test("PLAYWRIGHT-DECK-VIEW-22 shares display preferences with Study and explains viewing actions", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-middle", false);

    const { deck, before, edit } =
      await test.step("Given: View mode exposes the first card edit link and saved display preferences", async () => {
        const deck = fixture.deck();
        await fixture.apply(page);
        await goto(page, "/");
        await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
        const before = await readHeldData(page, fixture);
        await openView(page, deck.name);
        const edit = page.getByRole("link", { name: "Edit card", exact: true });
        await expect(edit).toHaveAttribute("href", `/card/${fixture.card("card-1").id}/edit`);
        await expect(edit).toHaveText("");
        await expect(edit.locator("svg")).toBeVisible();
        return { deck, before, edit };
      });
    await test.step("When: Navigate to the second card", async () => {
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The edit link targets the current card", async () => {
      await expect(edit).toHaveAttribute("href", `/card/${fixture.card("card-2").id}/edit`);
    });
    await test.step("When: Activate that edit link with Enter", async () => {
      await edit.focus();
      await page.keyboard.press("Enter");
    });
    await test.step("Then: The selected card editor opens", async () => {
      await expect(page).toHaveURL(`/card/${fixture.card("card-2").id}/edit`);
      await expect(page.getByRole("heading", { name: "Edit card" })).toBeVisible();
    });
    await test.step("When: Navigate back to View mode", async () => {
      await page.goBack();
    });
    await test.step("Then: Viewing restarts at the first card", async () => {
      await expectFront(page, fixture.card("card-1").frontText);
    });
    await test.step("When: Reveal the card answer", async () => {
      await page.getByRole("button", { name: "Card front", exact: true }).click();
    });
    await test.step("Then: The edit link is hidden while the answer is open", async () => {
      await expect(edit).toHaveCount(0);
    });
    await test.step("When: Close the answer and open Viewing Help", async () => {
      await page.getByRole("region", { name: "Card answer", exact: true }).click();
      await page.getByRole("button", { name: "Open viewing help" }).click();
    });
    await test.step("Then: Help describes previous-card navigation and unsupported actions", async () => {
      const dialog = page.getByRole("dialog", { name: "Viewing controls" });
      await expect(dialog).toContainText("Go to the previous card");
      await expect(dialog.getByText("No action", { exact: true })).toHaveCount(2);
    });
    await test.step("When: Try navigation inside help and dismiss it with Escape", async () => {
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Escape");
    });
    await test.step("Then: Viewing stays on the same card and help-trigger focus returns", async () => {
      await expect(page.getByRole("button", { name: "Open viewing help" })).toBeFocused();
      await expectFront(page, fixture.card("card-1").frontText);
    });
    await test.step("When: Open card display actions", async () => {
      await page.getByRole("button", { name: "Open card actions" }).click();
    });
    for (const name of ["Card details", "Swipe controls", "Playback controls", "Help button", "Edit link"]) {
      await test.step("When: Disable the current display control", async () => {
        await page.getByRole("button", { name, exact: true }).click();
      });
      await test.step("Then: The current display control reports its disabled state", async () => {
        await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "false");
      });
    }
    await test.step("When: Close card display actions", async () => {
      await page.getByRole("button", { name: "Close card actions" }).click();
    });
    await test.step("Then: The edit link is hidden", async () => {
      await expect(edit).toHaveCount(0);
      const held = await readHeldData(page, fixture);
      expect({ ...held, preferences: before.preferences }).toEqual(before);
    });
    await test.step("When: Reload View mode", async () => {
      await reload(page);
    });
    await test.step("Then: Hidden controls persist without changing learning data", async () => {
      await expectFront(page, fixture.card("card-1").frontText);
      await expect(page.getByRole("button", { name: "Open viewing help" })).toHaveCount(0);
      await expect(page.getByRole("slider")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Next card" })).toHaveCount(0);
      await expect(edit).toHaveCount(0);
      const after = await readHeldData(page, fixture);
      expect({ ...after, preferences: before.preferences }).toEqual(before);
      expect(after.preferences).toEqual({
        ...before.preferences,
        state: {
          ...before.preferences.state,
          preferences: {
            ...before.preferences.state.preferences,
            controls: {
              ...before.preferences.state.preferences.controls,
              showHelp: false,
              showEditLink: false,
              showCardDetails: false,
              showSwipeButtonList: false,
              showPlaybackControls: false,
            },
          },
        },
      });
    });
    await test.step("When: Reenable the View mode edit link", async () => {
      await page.getByRole("button", { name: "Open card actions" }).click();
      await page.getByRole("button", { name: "Edit link", exact: true }).click();
      await page.getByRole("button", { name: "Close card actions" }).click();
    });
    await test.step("Then: The edit link becomes visible", async () => {
      await expect(edit).toBeVisible();
    });
    await test.step("When: Leave View mode and continue Study", async () => {
      await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
      await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
    });
    await test.step("Then: Study shares the hidden-help preference", async () => {
      await expect(page.getByRole("button", { name: "Open study help" })).toHaveCount(0);
    });
    await test.step("When: Open Study display actions", async () => {
      await page.getByRole("button", { name: "Open card actions" }).click();
    });
    await test.step("Then: Shared controls stay disabled while the View-only edit link is absent", async () => {
      await expect(page.getByRole("button", { name: "Edit link", exact: true })).toHaveCount(0);
      for (const name of ["Card details", "Swipe controls", "Playback controls", "Help button"]) {
        await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "false");
      }
    });
  });

  // @case PLAYWRIGHT-DECK-VIEW-13 deck-view 65 interaction normal
  test("PLAYWRIGHT-DECK-VIEW-13 starts viewing stopped and autoplays without persisting learning data", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-middle", false);

    const { deck, before } =
      await test.step("Given: View mode starts stopped despite enabled autoplay preferences", async () => {
        const deck = fixture.deck();
        await fixture.apply(page, { preferences: { study: { defaultAutoPlay: true, cardInterval: 1 } } });
        await goto(page, "/");
        await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
        const before = await readHeldData(page, fixture);
        await page.clock.install({ time: new Date() });
        await openView(page, deck.name);
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
        await page.clock.runFor(2000);
        await expectFront(page, fixture.card("card-1").frontText);
        return { deck, before };
      });
    await test.step("When: Start autoplay and keep Viewing Help open across intervals", async () => {
      await page.getByRole("button", { name: "Play", exact: true }).click();
      await page.getByRole("button", { name: "Open viewing help" }).click();
      await page.clock.runFor(2000);
      await page.getByRole("button", { name: "Close help" }).click();
    });
    await test.step("Then: Help prevents browsing from advancing", async () => {
      await expectFront(page, fixture.card("card-1").frontText);
    });
    await test.step("When: Let one autoplay interval pass after help closes", async () => {
      await page.clock.runFor(1000);
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, fixture.card("card-2").frontText);
    });
    await test.step("When: Pause autoplay and let further intervals pass", async () => {
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      await page.clock.runFor(2000);
    });
    await test.step("Then: Viewing stays on the second card", async () => {
      await expectFront(page, fixture.card("card-2").frontText);
    });
    await test.step("When: Resume autoplay for one interval", async () => {
      await page.getByRole("button", { name: "Play", exact: true }).click();
      await page.clock.runFor(1000);
    });
    await test.step("Then: The third card front appears", async () => {
      await expectFront(page, fixture.card("card-3").frontText);
    });
    await test.step("When: Let another interval pass beyond the last card", async () => {
      await page.clock.runFor(1000);
    });
    await test.step("Then: Viewing exits to the deck list", async () => {
      await expect(page).toHaveURL(/\/$/);
    });
    await test.step("When: Reopen View mode and let time pass", async () => {
      await openView(page, deck.name);
      await page.clock.runFor(2000);
    });
    await test.step("Then: Viewing starts stopped at the first card without submitting changes", async () => {
      await expectFront(page, fixture.card("card-1").frontText);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
  });

  // @case PLAYWRIGHT-DECK-VIEW-14 deck-view 66 interaction normal
  test("PLAYWRIGHT-DECK-VIEW-14 browses forward and backward with the progress slider without saving", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start", true);

    const { local, deck, studyFront, before, first, second, slider } =
      await test.step("Given: An anonymous deck with Study and View mode at their initial positions", async () => {
        await fixture.apply(page);
        const local = {
          deck: fixture.deck(),
          first: fixture.card("card-1"),
          second: fixture.card("card-2"),
          cards: fixture.state.remote.cards,
        };
        const { deck } = local;
        const studyFront = local.first.frontText;

        await goto(page, "/");
        await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
        const before = await readHeldData(page, fixture);
        await openView(page, deck.name);
        const viewFront = await page.getByRole("button", { name: "Card front", exact: true }).innerText();
        expect(local.cards.map((card) => card.frontText)).toContain(viewFront);
        const [first, second] =
          viewFront === local.first.frontText ? [local.first, local.second] : [local.second, local.first];
        const slider = page.getByRole("slider", { name: "Viewing progress" });
        await slider.focus();
        return { local, deck, studyFront, before, first, second, slider };
      });
    await test.step("When: Move the viewing slider to End", async () => {
      await page.keyboard.press("End");
    });
    await test.step("Then: The last card and its progress are shown", async () => {
      await expectFront(page, second.frontText);
      await expect(slider).toHaveAttribute("aria-valuetext", "2 of 2");
    });
    await test.step("When: Move the viewing slider left", async () => {
      await page.keyboard.press("ArrowLeft");
    });
    await test.step("Then: The first card and its progress return", async () => {
      await expectFront(page, first.frontText);
      await expect(slider).toHaveAttribute("aria-valuetext", "1 of 2");
    });
    await test.step("When: Reveal the card answer", async () => {
      await page.getByRole("button", { name: "Card front", exact: true }).click();
    });
    await test.step("Then: Answer reading keeps the progress and hides the back control", async () => {
      await expect(page.getByRole("region", { name: "Card answer" })).toBeVisible();
      await expect(slider).toHaveAttribute("aria-valuetext", "1 of 2");
      await expect(page.getByRole("button", { name: "Back to deck list", exact: true })).toHaveCount(0);
    });
    await test.step("When: Navigate right from the answer", async () => {
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The second card front appears", async () => {
      await expectFront(page, second.frontText);
    });
    await test.step("When: Return home and reopen View mode", async () => {
      await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
      await openView(page, deck.name);
    });
    await test.step("Then: Viewing resets without changing held data", async () => {
      await expectFront(page, first.frontText);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
    await test.step("When: Continue the original study session", async () => {
      await goto(page, "/");
      await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
    });
    await test.step("Then: Study position and all card fields are unchanged", async () => {
      await expect(page.getByText(studyFront, { exact: true })).toBeVisible();
      await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("0");
      expect(
        (await snapshot(page)).cards.map(({ frontText, backText, tags, uniqueKey }) => ({
          frontText,
          backText,
          tags,
          uniqueKey,
        }))
      ).toEqual(
        local.cards.map(({ frontText, backText, tags, uniqueKey }) => ({ frontText, backText, tags, uniqueKey }))
      );
    });
  });

  const enterViewMode = async (page: Page) => {
    await page.getByRole("button", { name: "View mode", exact: true }).click();
  };

  const readViewMode = (page: Page) =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences?.controls?.viewMode
    );

  const touchScroll = async (page: Page, surface: Locator) => {
    const box = await surface.boundingBox();
    if (box === null) throw new Error("Missing reading surface");
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    const x = box.x + box.width / 2;
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ id: 0, x, y: box.y + box.height * 0.8 }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ id: 0, x, y: box.y + box.height * 0.2 }],
    });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await session.detach();
  };

  const readLongFront = async (page: Page) => {
    const surface = page.getByRole("region", { name: "Card front text" });
    await expect(surface).toBeVisible();
    const box = await surface.boundingBox();
    if (box === null) throw new Error("Missing reading surface");
    await surface.hover();
    await page.mouse.wheel(0, box.height);
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await surface.focus();
    for (const key of ["ArrowDown", "Space", "PageDown"]) {
      await surface.press("Home");
      await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
      await surface.press(key);
      await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    }
    await surface.press("Home");
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
    await touchScroll(page, surface);
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    for (const key of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Space", "PageDown", "PageUp"]) {
      await surface.focus();
      await page.keyboard.press(key);
    }
    for (const [dx, dy] of [
      [-80, 0],
      [80, 0],
      [0, -60],
      [0, 60],
    ]) {
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + (dx ?? 0), y + (dy ?? 0), { steps: 5 });
      await page.mouse.up();
      await expect(surface).toBeVisible();
    }
    await page.evaluate(() => window.getSelection()?.removeAllRanges());
    await surface.focus();
    await surface.press("End");
    await expect
      .poll(() => surface.evaluate((element) => element.scrollTop + element.clientHeight >= element.scrollHeight - 1))
      .toBe(true);
    await expect.poll(() => readViewMode(page)).toBe(true);
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await surface.press("Home");
    await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
  };

  const verifyStudyViewModeControls = async (page: Page, uid: string, deckId: string) => {
    expect((await readSession(page, uid, deckId))?.currentIndex).toBe(0);
    const viewModeButton = page.getByRole("button", { name: "View mode", exact: true });
    await page.getByRole("button", { name: "Open card actions" }).click();
    await viewModeButton.click();
    await expect(viewModeButton).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => readViewMode(page)).toBe(true);
    await page.getByRole("button", { name: "Close card actions" }).click();
    await expect(viewModeButton).toHaveCount(0);
    await reload(page);
    await expect(page.getByRole("button", { name: "Open card actions" })).toBeVisible();
    await expect(viewModeButton).toHaveCount(0);
    await goto(page, `/deck/${deckId}/view`);
    await expect(page.getByRole("button", { name: "Open card actions" })).toBeVisible();
    await expect(viewModeButton).toHaveCount(0);
    await page.getByRole("button", { name: "Open card actions" }).click();
    await viewModeButton.click();
    await page.getByRole("button", { name: "Close card actions" }).click();
    await expect(viewModeButton).toHaveAttribute("title", "Exit view mode");
    await goto(page, `/deck/${deckId}/study`);
    await expect(viewModeButton).toBeVisible();

    await page.getByRole("button", { name: "Open study help" }).click();
    await expect(page.getByRole("dialog")).toContainText("Exit view mode and keep the front visible");
    await expect(page.getByRole("dialog")).toContainText("Space scrolls the front text");
    expect((await readSession(page, uid, deckId))?.currentIndex).toBe(0);
  };

  test.describe("View mode", () => {
    const scenario = { route: "view" };
    // @case PLAYWRIGHT-DECK-VIEW-23 deck-view 75 interaction normal
    test("PLAYWRIGHT-DECK-VIEW-23 scrolls the entire front without gesture actions or accidental exit", async ({
      page,
    }) => {
      const fixture = createFixture("study-back-text-long", false);

      const { deck, card, before } =
        await test.step("Given: A long card front open in reading mode on a narrow viewport", async () => {
          const deck = fixture.deck();
          const card = fixture.card("card-1");

          await page.setViewportSize({ width: 320, height: 568 });
          await fixture.apply(page);
          await goto(page, `/deck/${deck.id}/${scenario.route}`);
          const before = await readProgress(page, card.id);
          await enterViewMode(page);
          return { deck, card, before };
        });
      await test.step("When: Scroll and select the entire front with wheel, touch and keyboard", async () => {
        await readLongFront(page);
      });
      await test.step("Then: Reading preserves the route, visible content and saved progress", async () => {
        await expect(page).toHaveURL(`/deck/${deck.id}/${scenario.route}`);
        await expect(page.getByRole("region", { name: "Card front text" })).toContainText(card.frontText);
        expect(await readProgress(page, card.id)).toEqual(before);
        if (scenario.route === "study") await verifyStudyViewModeControls(page, fixture.user().uid, deck.id);
      });
    });
  });

  test.describe("View mode", () => {
    const scenario = { route: "view", answer: "Card answer" };
    // @case PLAYWRIGHT-DECK-VIEW-24 deck-view 76 interaction normal
    test("PLAYWRIGHT-DECK-VIEW-24 exits view mode with a tap or Enter before flipping the card", async ({ page }) => {
      const fixture = createFixture("study-session-start", false);

      const { card } = await test.step("Given: A card front open in reading mode", async () => {
        const deck = fixture.deck();
        const card = fixture.card("card-1");
        await fixture.apply(page);
        await goto(page, `/deck/${deck.id}/${scenario.route}`);
        await enterViewMode(page);
        return { card };
      });
      await test.step("When: Tap the readable card front", async () => {
        await page.getByRole("region", { name: "Card front text" }).getByText(card.frontText, { exact: true }).click();
      });
      await test.step("Then: Reading mode exits without revealing the answer", async () => {
        await expect.poll(() => readViewMode(page)).toBe(false);
        await expect(page.getByRole("region", { name: scenario.answer })).toHaveCount(0);
      });
      await test.step("When: Reenter reading mode and hold Enter through a repeated keydown", async () => {
        await enterViewMode(page);
        await page.getByRole("region", { name: "Card front text" }).focus();
        await page.keyboard.down("Enter");
        await page.keyboard.down("Enter");
        await page.keyboard.up("Enter");
      });
      await test.step("Then: Enter exits reading mode without accidentally flipping the card", async () => {
        await expect.poll(() => readViewMode(page)).toBe(false);
        await expect(page.getByRole("region", { name: scenario.answer })).toHaveCount(0);
      });
      await test.step("When: Press Enter again outside reading mode", async () => {
        await page.keyboard.press("Enter");
      });
      await test.step("Then: The card answer is revealed", async () => {
        await expect(page.getByRole("region", { name: scenario.answer })).toContainText(card.backText);
      });
      await test.step("When: Click the revealed answer", async () => {
        await page.getByRole("region", { name: scenario.answer }).getByText(card.backText, { exact: true }).click();
      });
      await test.step("Then: The answer closes", async () => {
        await expect(page.getByRole("region", { name: scenario.answer })).toHaveCount(0);
      });
    });
  });

  test.describe("View mode", () => {
    const scenario = { route: "view", next: "Next card" };
    // @case PLAYWRIGHT-DECK-VIEW-21 deck-view 73 interaction normal
    test("PLAYWRIGHT-DECK-VIEW-21 keeps button actions and autoplay available in view mode", async ({ page }) => {
      const fixture = createFixture("study-session-start", false);

      const { first, before } =
        await test.step("Given: A deck with reading mode enabled and a positive autoplay interval", async () => {
          const deck = fixture.deck();
          const first = fixture.card("card-1");
          await fixture.apply(page, { preferences: { study: { cardInterval: 1 }, controls: { viewMode: true } } });
          await goto(page, `/deck/${deck.id}/${scenario.route}`);
          const before = await readProgress(page, first.id);
          return { first, before };
        });
      await test.step("When: Activate the next-card or rating button", async () => {
        await page.getByRole("button", { name: scenario.next, exact: true }).click();
      });
      const { surface } = await test.step("Then: The next readable card starts at its top", async () => {
        const surface = page.getByRole("region", { name: "Card front text" });
        await expect(surface).toContainText(fixture.card("card-2").frontText);
        await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
        return { surface };
      });
      await test.step("When: Start autoplay while reading", async () => {
        await page.getByRole("button", { name: "Play", exact: true }).click();
      });
      await test.step("Then: Autoplay advances to the following readable card", async () => {
        await expect(surface).toContainText(fixture.card("card-3").frontText);
      });
      await test.step("When: Pause autoplay", async () => {
        await page.getByRole("button", { name: "Pause", exact: true }).click();
      });
      await test.step("Then: Reading mode remains enabled with only the expected study progress change", async () => {
        await expect.poll(() => readViewMode(page)).toBe(true);
        await expect
          .poll(() => readProgress(page, first.id))
          .toEqual(scenario.route === "view" ? before : { ...before, reps: 1 });
      });
    });
  });
});

test.describe("study-actions conditions", () => {
  // @case PLAYWRIGHT-STUDY-SESSION-25 study-session 35 interaction normal
  // @title Match directional grades across input methods
  test("PLAYWRIGHT-STUDY-SESSION-25 saves an again answer and progress and advances to the next Card", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, session, currentCard, nextCard } =
      await test.step("Given: A remote study session ready for an Again rating", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        const nextCard = fixture.card("card-2");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        return { deck, session, currentCard, nextCard };
      });
    await test.step("When: Rate the current card Again", async () => {
      await page.getByRole("button", { name: "Swipe left: Again" }).click();
    });
    await test.step("Then: The rating saves and study advances to the next card", async () => {
      await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 1 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex + 1);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-26 study-session 36 interaction normal
  // @title Preserve answers and memory during non-rating actions
  test("PLAYWRIGHT-STUDY-SESSION-26 skips without creating an answer and advances", async ({ page }) => {
    const fixture = createFixture("study-session-start", false);

    const { deck, session, currentCard, nextCard } =
      await test.step("Given: A remote study session ready to skip a card", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-1");
        const nextCard = fixture.card("card-2");
        await fixture.apply(page);

        await goto(page, `/deck/${deck.id}/study`);
        return { deck, session, currentCard, nextCard };
      });
    await test.step("When: Skip the current card", async () => {
      await page.getByRole("button", { name: "Skip" }).click();
    });
    await test.step("Then: Study advances without a rating or answer history", async () => {
      await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex + 1);
      expect(await readAnswers(page, session.sessionId)).toHaveLength(0);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-24 study-session 34 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-24 prevents returning to previous Cards through study controls", async ({ page }) => {
    const fixture = createFixture("study-session-middle", false);

    const { deck, session, currentCard, front, slider } =
      await test.step("Given: An active study session with progress controls", async () => {
        const deck = fixture.deck();
        const session = fixture.session();
        const currentCard = fixture.card("card-2");
        await fixture.apply(page);
        await goto(page, `/deck/${deck.id}/study`);

        await expect(page.getByText("Again", { exact: true })).toBeVisible();
        await expect(page.getByText("Hard", { exact: true })).toBeVisible();
        await expect(page.getByText("Good", { exact: true })).toBeVisible();
        await expect(page.getByText("Easy", { exact: true })).toBeVisible();
        const front = page.getByRole("button", { name: currentCard.frontText, exact: true });
        const slider = page.getByRole("slider", { name: "Study progress" });
        return { deck, session, currentCard, front, slider };
      });
    await test.step("When: Try moving the progress slider to the beginning with Home", async () => {
      await slider.press("Home");
    });
    await test.step("Then: Keyboard input cannot change the current position", async () => {
      await expect(slider).toHaveValue(String(session.currentIndex));
    });
    await test.step("When: Try clicking an earlier progress position", async () => {
      await slider.click({ position: { x: 1, y: 10 } });
    });
    await test.step("Then: The current card, progress and saved position stay unchanged", async () => {
      await expect(slider).toHaveValue(String(session.currentIndex));
      await expect(front).toBeVisible();
      await expect.poll(() => readProgress(page, currentCard.id)).toEqual({ reps: 0 });
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex);
      await expect(page.getByTestId("swipe-feedback-direction")).toHaveCount(0);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-62 study-session 78 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-62 moves the position without rating a Card on repeated progress slider keys", async ({
    page,
  }) => {
    const fixture = createFixture("study-session-start", false);
    const deck = fixture.deck();
    const front = page.locator("#frontText");
    const saving = page.getByText("Saving…", { exact: true });
    const slider = page.getByRole("slider", { name: "Study progress" });

    const release = await test.step("Given: A focused slider on an unrated card, with saving on hold", async () => {
      await fixture.apply(page);
      await goto(page, `/deck/${deck.id}/study`);
      await expect(front).toHaveText(fixture.card("card-1").frontText);
      await slider.focus();
      return holdStudyWrites(page, "setStudySessionIndex");
    });
    await test.step("When: Press Right Arrow, then press it again while the position is saving", async () => {
      await page.keyboard.press("ArrowRight");
      await expect(saving).toBeVisible();
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The slider keeps focus and the position until saving finishes", async () => {
      await expect(slider).toBeFocused();
      await expect(slider).toHaveAttribute("aria-disabled", "true");
      await expect(slider).toHaveValue("0");
    });
    await test.step("When: Saving finishes and Right Arrow is pressed once more", async () => {
      await release();
      await expect(front).toHaveText(fixture.card("card-2").frontText);
      await expect(saving).toHaveCount(0);
      await page.keyboard.press("ArrowRight");
      await expect(saving).toBeVisible();
      await release();
    });
    await test.step("Then: The third card is shown and no card is rated", async () => {
      await expect(front).toHaveText(fixture.card("card-3").frontText);
      await expect(slider).toBeFocused();
      await expect(slider).toHaveValue("2");
      expect(await readAnswers(page, fixture.session().sessionId)).toHaveLength(0);
      for (const id of ["card-1", "card-2", "card-3"])
        expect(await readProgress(page, fixture.card(id).id)).toEqual({ reps: 0 });
    });
  });
});

test.describe("study-session conditions", () => {
  // @case PLAYWRIGHT-STUDY-HISTORY-10 study-history 11 interaction normal
  test("PLAYWRIGHT-STUDY-HISTORY-10 keeps Deck selection in the URL across navigation and reload", async ({ page }) => {
    const fixture = createFixture("remote-deck-with-cards", false);

    const { deck } = await test.step("Given: A deck with no study records", async () => {
      await fixture.apply(page);
      await goto(page, "/");
      const deck = fixture.deck();
      return { deck };
    });
    await test.step("When: Open study history from that deck", async () => {
      await page.getByRole("button", { name: `Open actions for ${deck.name}` }).click();
      await page.getByRole("menuitem", { name: "Study history" }).click();
    });
    await test.step("Then: The URL-scoped deck is selected", async () => {
      await expect(page.getByRole("combobox", { name: "Deck", exact: true })).toHaveValue(deck.id);
    });
    await test.step("When: Select all decks and navigate back", async () => {
      await page.getByRole("combobox").selectOption("");
      await page.goBack();
    });
    await test.step("Then: The original deck selection is restored", async () => {
      await expect(page.getByRole("combobox")).toHaveValue(deck.id);
    });
    await test.step("When: Navigate forward", async () => {
      await page.goForward();
    });
    await test.step("Then: All-decks selection returns", async () => {
      await expect(page.getByRole("combobox")).toHaveValue("");
    });
    await test.step("When: Reload study history", async () => {
      await reload(page);
    });
    await test.step("Then: The all-decks selection and empty state remain", async () => {
      await expect(page.getByRole("combobox")).toHaveValue("");
      await expect(page.getByText("No study records in this period.")).toBeVisible();
    });
    await test.step("When: Expand daily counts", async () => {
      await page.getByText("Show daily counts · 30 days").click();
    });
    await test.step("Then: Thirty days of history are available", async () => {
      await expect(page.getByRole("row")).toHaveCount(31);
    });
  });

  // @case PLAYWRIGHT-STUDY-HISTORY-21 study-history 24 render error
  test("PLAYWRIGHT-STUDY-HISTORY-21 keeps unavailable Deck selection without displaying all history", async ({
    page,
  }) => {
    const fixture = createFixture("remote-deck-with-cards", false);

    await test.step("Given: History for an unavailable deck without a fallback to all history", async () => {
      await fixture.apply(page);
      const path = `/study-history?deckId=${fixture.id("missing")}`;
      await goto(page, path);
      await page.getByRole("heading", { level: 1, name: "Study history" }).waitFor();
      await expect(page.getByRole("status").filter({ hasText: "The selected deck is unavailable." })).toHaveText(
        "The selected deck is unavailable.All decks"
      );
      expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(path);
      await expect(page.getByRole("table")).toHaveCount(0);
    });
    await test.step("When: Choose all decks and expand daily counts", async () => {
      await page.getByRole("button", { name: "All decks" }).click();
      await page.getByText("Show daily counts · 30 days").click();
    });
    await test.step("Then: The all-decks history table opens", async () => {
      await expect(page.getByRole("table")).toBeVisible();
    });
  });

  // @case PLAYWRIGHT-STUDY-HISTORY-11 study-history 12 interaction normal
  test("PLAYWRIGHT-STUDY-HISTORY-11 selects presets and inclusive dates while preserving Deck and URL navigation", async ({
    page,
  }) => {
    const fixture = createFixture("remote-deck-with-cards", false);

    await test.step("Given: Study history at its initial period", async () => {
      await fixture.apply(page);
      await goto(page, "/study-history");
    });
    await test.step("When: Select seven days and expand daily counts", async () => {
      await page.getByRole("button", { name: "7 days" }).click();
      await page.getByText("Show daily counts · 7 days").click();
    });
    await test.step("Then: Seven daily rows and their heading are shown", async () => {
      await expect(page.getByRole("row")).toHaveCount(8);
    });
    await test.step("When: Select the ninety-day period", async () => {
      await page.getByRole("button", { name: "90 days" }).click();
    });
    await test.step("Then: The chart groups counts by seven days", async () => {
      await expect(page.getByText("Study counts per 7 days")).toBeVisible();
    });
    await test.step("When: Expand the ninety-day daily table", async () => {
      await page.getByText("Show daily counts · 90 days").click();
    });
    await test.step("Then: The first thirty daily rows are shown", async () => {
      await expect(page.getByRole("row")).toHaveCount(31);
    });
    await test.step("When: Page to the oldest dates", async () => {
      await page.getByRole("button", { name: "Older dates" }).click();
      await page.getByRole("button", { name: "Older dates" }).click();
    });
    await test.step("Then: The final thirty days are shown without another page", async () => {
      await expect(page.getByText("61–90 of 90 days")).toBeVisible();
      await expect(page.getByRole("button", { name: "Older dates" })).toBeDisabled();
    });
    await test.step("When: Apply an inclusive custom range, select a deck and navigate back", async () => {
      await page.getByRole("button", { name: "Custom range" }).click();
      await page.getByLabel("Start date").fill("2020-12-31");
      await page.getByLabel("End date").fill("2021-01-02");
      await page.getByRole("button", { name: "Apply" }).click();
      await page.getByRole("combobox").selectOption(fixture.deck().id);
      await page.goBack();
    });
    await test.step("Then: Back restores the all-decks selection", async () => {
      await expect(page.getByRole("combobox")).toHaveValue("");
    });
    await test.step("When: Navigate forward and reload", async () => {
      await page.goForward();
      await reload(page);
    });
    await test.step("Then: The deck and both custom range endpoints survive reload", async () => {
      await expect(page.getByRole("combobox")).toHaveValue(fixture.deck().id);
      await expect(page.getByLabel("Start date")).toHaveValue("2020-12-31");
      await expect(page.getByLabel("End date")).toHaveValue("2021-01-02");
      await expect(page.getByText("No study records in this period.")).toBeVisible();
    });
    await test.step("When: Expand the custom daily counts", async () => {
      await page.getByText("Show daily counts · 3 days").click();
    });
    await test.step("Then: Both endpoint dates appear in the inclusive range", async () => {
      await expect(page.getByRole("row")).toHaveCount(4);
      await expect(page.getByRole("row", { name: "Dec 31, 2020 0 0" })).toBeVisible();
      await expect(page.getByRole("row", { name: "Jan 2, 2021 0 0" })).toBeVisible();
    });
  });

  // @document integration/playwright/study-session-start Study Session Start Playwright Integration | Check study eligibility, tag selection, due times, restart and save failures. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-STUDY-SESSION-START-04 study-session-start 4 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-START-04 starts a filtered session capped by the learning limit", async ({ page }) => {
    const fixture = createFixture("study-filter", false);

    const { deck, firstCard, secondCard, eligibleBeyondLimit, otherTagExcluded, tagOnlyExcluded } =
      await test.step("Given: A deck with eligible and excluded cards under saved study filters", async () => {
        const deck = fixture.deck();
        const firstCard = fixture.card("card-1");
        const secondCard = fixture.card("card-2");
        const eligibleBeyondLimit = fixture.card("card-3");
        const otherTagExcluded = fixture.card("card-4");
        const tagOnlyExcluded = fixture.card("card-5");
        await fixture.apply(page);
        await goto(page, "/settings");
        await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
        return { deck, firstCard, secondCard, eligibleBeyondLimit, otherTagExcluded, tagOnlyExcluded };
      });

    for (const maximum of [fixture.state.browser.preferences.study.maxNumberOfCardsToLearn, 0, 1]) {
      const { expectedIds } =
        await test.step("Given: Study uses the iteration learning limit and matching cards", async () => {
          if (maximum !== fixture.state.browser.preferences.study.maxNumberOfCardsToLearn) {
            await goto(page, "/settings");
            const slider = page.getByRole("slider", { name: "Maximum cards" });
            await slider.press("Home");
            if (maximum === 1) await slider.press("ArrowRight");
          }
          await expect
            .poll(() =>
              page.evaluate(
                () =>
                  JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences?.study
                    ?.maxNumberOfCardsToLearn
              )
            )
            .toBe(maximum);
          const matchingIds = [firstCard.id, secondCard.id, eligibleBeyondLimit.id];
          const expectedIds = maximum === 0 ? matchingIds : matchingIds.slice(0, maximum);
          return { expectedIds };
        });
      const { countLabel } = await test.step("When: Open study settings for that learning limit", async () => {
        const countLabel = `${String(expectedIds.length)} ${expectedIds.length === 1 ? "card" : "cards"}`;
        await goto(page, `/deck/${deck.id}/start`);
        return { countLabel };
      });
      await test.step("Then: The eligible session count respects the limit", async () => {
        await expect(page.getByRole("heading", { level: 2, name: `${countLabel} in this session` })).toBeVisible();
      });
      await test.step("When: Start the filtered session", async () => {
        await page.getByRole("button", { name: `Start ${countLabel}` }).click();
      });
      await test.step("Then: Only matching cards within the limit enter the saved session", async () => {
        await expect(page.getByText(firstCard.frontText, { exact: true })).toBeVisible();
        await expect
          .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.cardOrderIds)
          .toEqual(expectedIds);
        const stored = await readSession(page, fixture.user().uid, deck.id);
        expect(stored?.cardOrderIds).not.toContain(otherTagExcluded.id);
        expect(stored?.cardOrderIds).not.toContain(tagOnlyExcluded.id);
      });
    }
  });

  // @case PLAYWRIGHT-STUDY-SESSION-START-02 study-session-start 2 render normal
  // @title Explain why there are no eligible cards
  test("PLAYWRIGHT-STUDY-SESSION-START-02 prevents an empty filtered session from starting", async ({ page }) => {
    const fixture = createFixture("study-filter-no-matches", false);

    const { deck } = await test.step("Given: A deck whose saved study filters match no cards", async () => {
      const deck = fixture.deck();
      await fixture.apply(page);
      return { deck };
    });
    await test.step("When: Open study settings", async () => {
      await goto(page, `/deck/${deck.id}/start`);
    });
    await test.step("Then: Starting an empty session is disabled and creates no session", async () => {
      await expect(page.getByText("No cards match your filters.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Start 0 cards" })).toBeDisabled();
      expect(await readSession(page, fixture.user().uid, deck.id)).toBeUndefined();
    });
  });

  test.describe("empty reasons", () => {
    for (const [reason, language, message, start] of [
      ["no cards", "en", "No cards held on this device.", "Start 0 cards"],
      ["review schedule", "en", "Next review: Jul 2, 2026, 9:30 AM.", "Start 0 cards"],
      ["review schedule", "ja", "次回の復習は2026/07/02 9:30です。", "0枚で開始"],
    ] as const) {
      test(`PLAYWRIGHT-STUDY-SESSION-START-02 explains ${reason} in ${language}`, async ({ page }) => {
        const fixture = createFixture("study-review-schedule");

        await test.step(`Given: No study filter and ${reason} leaves no card to study`, async () => {
          const future = fixture.state.remote.cards.find((card) => card.id === fixture.card("card-future").id);
          if (future?.fsrs == null) throw new Error("Expected a scheduled future card");
          // The fixed clock is 2026-07-01 12:00 UTC, so this card is due the next morning. Later tests in the same
          // worker read the same loaded fixture, so change only a copy.
          const waiting = { ...future, fsrs: { ...future.fsrs, dueAt: Date.UTC(2026, 6, 2, 9, 30) } };
          fixture.state.remote.cards = reason === "no cards" ? [] : [waiting];
          await fixture.apply(page, { preferences: { language, study: { useCardInterval: true } } });
          await page.setViewportSize({ width: 320, height: 568 });
        });
        await test.step("When: Open Study Start", async () => {
          await goto(page, `/deck/${fixture.deck().id}/start`);
        });
        await test.step("Then: The summary names the whole reason without Clear filters and Start stays disabled", async () => {
          const reasonText = page.getByText(message, { exact: true });
          await expect(reasonText).toBeVisible();
          expect(await reasonText.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
          await expect(
            page.getByText(/No cards match your filters\.|フィルターに一致するカードはありません。/u)
          ).toHaveCount(0);
          await expect(page.getByRole("button", { name: /^(?:Clear filters|フィルターを解除)$/u })).toHaveCount(0);
          await expect(page.getByRole("button", { name: start, exact: true })).toBeDisabled();
          expect(await readSession(page, fixture.user().uid, fixture.deck().id)).toBeUndefined();
        });
      });
    }
  });
});

const recoveryWarning = (count: number) =>
  `Some saved cards could not be loaded (${count}). Their saved data is unchanged. Other saved data is still available.`;

async function expectWarningBelowHeader(page: Page, count: number) {
  const warning = page.getByText(recoveryWarning(count));
  await expect(warning).toBeVisible();
  const warningBounds = await warning.boundingBox();
  const headerBounds = await page
    .locator("header")
    .filter({ has: page.getByRole("button", { name: "tango", exact: true }) })
    .boundingBox();
  if (!warningBounds || !headerBounds) throw new Error("Expected warning and header bounds");
  expect(warningBounds.y).toBeGreaterThanOrEqual(headerBounds.y + headerBounds.height);
}

// @case PLAYWRIGHT-STUDY-SESSION-37 study-session 47 interaction error
test("PLAYWRIGHT-STUDY-SESSION-37 keeps recovery guidance and every study control inside a mobile viewport", async ({
  page,
}) => {
  const fixture = createFixture("study-session-start", true);
  const viewport = { width: 390, height: 844 };
  await test.step("Given: an anonymous deck with one healthy card and one incoming invalid card", async () => {
    await fixture.apply(page, { invalidCardIds: [fixture.card("card-2").id] });
    await goto(page, `/deck/${fixture.deck().id}/start`);
  });
  await test.step("When: start the healthy card and use a mobile viewport", async () => {
    await page.getByRole("button", { name: "Start 1 card", exact: true }).click();
    await page.setViewportSize(viewport);
  });
  await test.step("Then: the warning, front, all ratings, playback and progress fit without page scrolling", async () => {
    await expect(page.locator("#frontText")).toHaveText(fixture.card("card-1").frontText);
    const controls = [
      page.getByText(recoveryWarning(1)),
      page.locator("#frontText"),
      ...["Swipe left: Again", "Swipe down: Hard", "Swipe right: Good", "Swipe up: Easy", "Play"].map((name) =>
        page.getByRole("button", { name, exact: true })
      ),
      page.getByRole("slider", { name: "Study progress" }),
    ];
    for (const control of controls) {
      await expect(control).toBeVisible();
      const bounds = await control.boundingBox();
      if (!bounds) throw new Error("Expected visible control bounds");
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.y).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
  await test.step("When: play then pause without answering", async () => {
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Pause", exact: true }).click();
  });
  await test.step("Then: the session remains incomplete", async () => {
    await expect(page.getByRole("region", { name: "Study complete", exact: true })).toHaveCount(0);
  });
  await test.step("When: rate the healthy card Good", async () => {
    await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
  });
  await test.step("Then: the single-card session completes", async () => {
    const completion = page.getByRole("region", { name: "Study complete", exact: true });
    await expect(completion).toBeVisible();
    await expect(completion.getByText("Session: 1 card", { exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveCount(0);
  });
});

for (const [id, suffix] of [
  ["PLAYWRIGHT-CARD-VIEW-09", ""],
  ["PLAYWRIGHT-CARD-EDIT-19", "/edit"],
] as const) {
  // @case PLAYWRIGHT-CARD-VIEW-09 card-view 9 interaction error
  // @case PLAYWRIGHT-CARD-EDIT-19 card-edit 40 interaction error
  test(`${id} retains recovery guidance on an unavailable card route ${suffix || "view"}`, async ({ page }) => {
    const fixture = createFixture("study-session-start", true);
    const warning = page.getByText(recoveryWarning(1));
    await test.step("Given: a healthy deck and an incoming quarantined card", async () => {
      await fixture.apply(page, { invalidCardIds: [fixture.card("card-2").id] });
      await goto(page, `/deck/${fixture.deck().id}`);
      await expect(page.getByRole("button", { name: `View ${fixture.card("card-1").frontText}` })).toBeVisible();
      await expectWarningBelowHeader(page, 1);
    });
    await test.step("When: open the quarantined card route", async () => {
      await goto(page, `/card/${fixture.card("card-2").id}${suffix}`);
    });
    await test.step("Then: missing-card guidance retains the recovery warning", async () => {
      await expect(page.getByRole("heading", { name: "Card not found", exact: true })).toBeVisible();
      await expect(warning).toBeVisible();
    });
    await test.step("When: reload the route", async () => {
      await reload(page);
    });
    await test.step("Then: the prepared invalid state is still explained", async () => {
      await expect(page.getByRole("heading", { name: "Card not found", exact: true })).toBeVisible();
      await expect(warning).toBeVisible();
    });
    await test.step("When: choose Go home", async () => {
      await page.getByRole("button", { name: "Go home", exact: true }).click();
    });
    await test.step("Then: the healthy deck remains available with the warning", async () => {
      await expect(page).toHaveURL("/");
      await expect(page.getByRole("button", { name: `Open cards in ${fixture.deck().name}` })).toBeVisible();
      await expect(warning).toBeVisible();
    });
  });
}

// @case PLAYWRIGHT-DECK-VIEW-08 deck-view 60 interaction error
test("PLAYWRIGHT-DECK-VIEW-08 retains recovery guidance when every card is quarantined", async ({ page }) => {
  const fixture = createFixture("study-session-start", true);
  await test.step("Given: a deck whose two incoming card records are invalid", async () => {
    await fixture.apply(page, { invalidCardIds: [fixture.card("card-1").id, fixture.card("card-2").id] });
    await goto(page, `/deck/${fixture.deck().id}`);
    await expectWarningBelowHeader(page, 2);
  });
  await test.step("When: open the deck view", async () => {
    await goto(page, `/deck/${fixture.deck().id}/view`);
  });
  await test.step("Then: the empty view retains the warning and offers no next card", async () => {
    await expect(page.getByRole("heading", { name: "No cards yet", exact: true })).toBeVisible();
    await expect(page.getByText(recoveryWarning(2))).toBeVisible();
    await expect(page.getByRole("button", { name: "Next card", exact: true })).toHaveCount(0);
  });
  await test.step("When: reload then return to the deck list", async () => {
    await reload(page);
    await expect(page.getByRole("heading", { name: "No cards yet", exact: true })).toBeVisible();
    await expect(page.getByText(recoveryWarning(2))).toBeVisible();
    await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
  });
  await test.step("Then: the deck remains available with its warning", async () => {
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("button", { name: `Open cards in ${fixture.deck().name}` })).toBeVisible();
    await expect(page.getByText(recoveryWarning(2))).toBeVisible();
  });
});

const readPreferences = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences);

test.describe("settings study conditions", () => {
  // @case PLAYWRIGHT-STUDY-SESSION-START-06 study-session-start 6 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-START-06 applies review scheduling to the next study session", async ({ page }) => {
    const fixture = createFixture("study-review-schedule");
    const { deck, dueCard, futureCard, unscheduledCard, respectReviewSchedule } =
      await test.step("Given: Review scheduling is disabled for a deck with due, future and new cards", async () => {
        const deck = fixture.deck();
        const dueCard = fixture.card("card-due");
        const futureCard = fixture.card("card-future");
        const unscheduledCard = fixture.card("card-unscheduled");
        await fixture.apply(page);
        await goto(page, "/settings");

        const respectReviewSchedule = page.getByRole("checkbox", { name: "Respect review schedule" });
        await expect(respectReviewSchedule).not.toBeChecked();
        return { deck, dueCard, futureCard, unscheduledCard, respectReviewSchedule };
      });
    await test.step("When: Enable respect for the review schedule", async () => {
      await respectReviewSchedule.locator("xpath=parent::label").click();
    });
    await test.step("Then: The enabled preference saves automatically", async () => {
      await expect(respectReviewSchedule).toBeChecked();
      await expect
        .poll(() =>
          page.evaluate(
            () => JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences?.study?.useCardInterval
          )
        )
        .toBe(true);
    });
    await test.step("When: Reload settings", async () => {
      await reload(page);
    });
    await test.step("Then: Review scheduling remains enabled", async () => {
      await expect(respectReviewSchedule).toBeChecked();
    });
    await test.step("When: Start the next study session", async () => {
      await goto(page, `/deck/${deck.id}/start`);
      await page.getByRole("button", { name: "Start 2 cards" }).click();
    });
    await test.step("Then: Only due and unscheduled cards enter the session", async () => {
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.cardOrderIds)
        .toHaveLength(2);
      const session = await readSession(page, fixture.user().uid, deck.id);
      expect(session?.cardOrderIds).toHaveLength(2);
      expect(session?.cardOrderIds).toEqual(expect.arrayContaining([dueCard.id, unscheduledCard.id]));
      expect(session?.cardOrderIds).not.toContain(futureCard.id);
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-START-06 shuffles every candidate before applying the maximum", async ({ page }) => {
    const fixture = createFixture("study-review-schedule");
    const { deck, lastCard } =
      await test.step("Given: Review scheduling is off, shuffle is on, and the maximum is one of three cards", async () => {
        // The shuffle moves the last candidate to the front.
        await page.addInitScript(() => {
          Math.random = () => 0.999;
        });
        await fixture.apply(page, {
          preferences: { study: { useCardInterval: false, shuffled: true, maxNumberOfCardsToLearn: 1 } },
        });
        const deck = fixture.deck();
        await goto(page, `/deck/${deck.id}/start`);
        return { deck, lastCard: fixture.card("card-unscheduled") };
      });
    await test.step("When: Start the study session", async () => {
      await page.getByRole("button", { name: "Start 1 card", exact: true }).click();
    });
    await test.step("Then: The session holds a card that the normal order would have cut off", async () => {
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, deck.id))?.cardOrderIds)
        .toEqual([lastCard.id]);
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-36 study-session 46 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-36 Restoring a positive interval preserves the active study session and playback preferences", async ({
    page,
  }) => {
    const fixture = createFixture("remote-deck-with-cards");
    const { deck } = await test.step("Given: A deck configured with zero interval and autoplay enabled", async () => {
      const deck = fixture.deck();
      await page.clock.install();
      await fixture.apply(page, {
        preferences: {
          study: { cardInterval: 0, defaultAutoPlay: true, shuffled: false },
          controls: { showPlaybackControls: true },
        },
      });
      await goto(page, `/deck/${deck.id}/start`);
      return { deck };
    });
    await test.step("When: Start a study session with zero interval", async () => {
      await page.getByRole("button", { name: `Start ${String(fixture.state.remote.cards.length)} cards` }).click();
    });
    const { session, firstCard, secondCard, preferences } =
      await test.step("Then: The session starts without playback controls or a progress slider", async () => {
        await expect.poll(() => readSession(page, fixture.user().uid, deck.id)).toMatchObject({ currentIndex: 0 });
        const session = await readSession(page, fixture.user().uid, deck.id);
        if (session === undefined) throw new Error("Expected a newly started study session");
        const firstCard = fixture.state.remote.cards.find((card) => card.id === session.cardOrderIds[0]);
        const secondCard = fixture.state.remote.cards.find((card) => card.id === session.cardOrderIds[1]);
        if (firstCard === undefined || secondCard === undefined) throw new Error("Expected at least two study Cards");
        const preferences = await readPreferences(page);

        await expect(page.getByRole("button", { name: firstCard.frontText, exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: /^(Play|Pause)$/ })).toHaveCount(0);
        await expect(page.getByRole("slider", { name: "Study progress" })).toHaveCount(0);
        return { session, firstCard, secondCard, preferences };
      });
    await test.step("When: Let time pass without a manual answer", async () => {
      await page.clock.runFor(1250);
    });
    await test.step("Then: The session identity and position remain unchanged", async () => {
      // Cloud metadata may arrive after Start; the existing session values must stay unchanged.
      expect(await readSession(page, fixture.user().uid, deck.id)).toMatchObject({
        sessionId: session.sessionId,
        cardOrderIds: session.cardOrderIds,
        currentIndex: 0,
      });
    });
    await test.step("When: Open Study Help", async () => {
      await page.getByRole("button", { name: "Open study help" }).click();
    });
    await test.step("Then: Help explains why autoplay and playback controls are unavailable", async () => {
      const help = page.getByRole("dialog", { name: "Study controls" });
      await expect(
        help.getByText("Autoplay is unavailable while the card interval is 0", { exact: true })
      ).toBeVisible();
      await expect(
        help.getByText("Playback controls are unavailable while the card interval is 0", { exact: true })
      ).toBeVisible();
    });
    await test.step("When: Close help and try Space after clearing control focus", async () => {
      await page.getByRole("button", { name: "Close help", exact: true }).click();
      // Exercise the page shortcut instead of activating the help button restored by focus management.
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      });
      await page.keyboard.press("Space");
      await page.clock.runFor(1250);
    });
    await test.step("Then: Neither playback nor the current session changes", async () => {
      expect(await readSession(page, fixture.user().uid, deck.id)).toMatchObject({
        sessionId: session.sessionId,
        cardOrderIds: session.cardOrderIds,
        currentIndex: 0,
      });
      expect(await readPreferences(page)).toEqual(preferences);
      await expect(page.getByRole("button", { name: firstCard.frontText, exact: true })).toBeVisible();
    });
    await test.step("When: Rate the current card Good manually", async () => {
      await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
    });
    const { continuedPosition, deckBeforeSettings, cardsBeforeSettings } =
      await test.step("Then: Manual rating advances and saves the next position", async () => {
        await expect(page.getByRole("button", { name: secondCard.frontText, exact: true })).toBeVisible();
        const continuedPosition = { sessionId: session.sessionId, cardOrderIds: session.cardOrderIds, currentIndex: 1 };
        await expect.poll(() => readSession(page, fixture.user().uid, deck.id)).toMatchObject(continuedPosition);

        const deckBeforeSettings = (await snapshot(page)).decks.find((value) => value.id === deck.id);
        const cardsBeforeSettings = (await snapshot(page)).cards;
        return { continuedPosition, deckBeforeSettings, cardsBeforeSettings };
      });
    await test.step("When: Leave study and open autoplay settings", async () => {
      await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
      await page.getByRole("button", { name: "Open settings", exact: true }).click();
    });
    const { interval } = await test.step("Then: The saved interval is still zero", async () => {
      const interval = page.getByRole("slider", { name: "Autoplay interval" });
      await expect(interval).toHaveValue("0");
      return { interval };
    });
    const { restoredPreferences } = await test.step("When: Restore a positive autoplay interval", async () => {
      await interval.focus();
      await page.keyboard.press("End");
      const restoredPreferences = { ...preferences, study: { ...preferences.study, cardInterval: 60 } };
      return { restoredPreferences };
    });
    await test.step("Then: Only the interval changes while the session position is preserved", async () => {
      await expect.poll(() => readPreferences(page)).toEqual(restoredPreferences);
      expect(await readSession(page, fixture.user().uid, deck.id)).toMatchObject(continuedPosition);
    });
    await test.step("When: Continue the active deck", async () => {
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await page.getByRole("button", { name: `Continue ${deck.name}`, exact: true }).click();
    });
    await test.step("Then: Playback resumes with controls at the saved card", async () => {
      await expect(page.getByRole("button", { name: secondCard.frontText, exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
      await expect(page.getByRole("slider", { name: "Study progress" })).toBeVisible();
      expect(await readSession(page, fixture.user().uid, deck.id)).toMatchObject(continuedPosition);
    });
    await test.step("When: Pause playback", async () => {
      await page.getByRole("button", { name: "Pause", exact: true }).click();
    });
    await test.step("Then: Playback pauses without changing preferences, deck or cards", async () => {
      await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
      expect(await readPreferences(page)).toEqual(restoredPreferences);
      expect((await snapshot(page)).decks.find((value) => value.id === deck.id)).toEqual(deckBeforeSettings);
      expect((await snapshot(page)).cards).toEqual(cardsBeforeSettings);
    });
  });
});

test.describe("study start options", () => {
  const options = (page: Page) => page.getByRole("region", { name: "Study options", exact: true });
  const toggle = (checkbox: Locator) => checkbox.locator("xpath=parent::label").click();

  // @case PLAYWRIGHT-STUDY-SESSION-START-17 study-session-start 17 render normal
  test("PLAYWRIGHT-STUDY-SESSION-START-17 shows the current shared study options", async ({ page }) => {
    const fixture = createFixture("study-review-schedule");
    await test.step("Given: Shuffle is on, Maximum cards is 2 and the review schedule is off", async () => {
      await fixture.apply(page, {
        preferences: { study: { shuffled: true, maxNumberOfCardsToLearn: 2, useCardInterval: false } },
      });
    });
    await test.step("When: Open Study Start", async () => {
      await goto(page, `/deck/${fixture.deck().id}/start`);
    });
    await test.step("Then: Study options show each current value and that they apply to every deck", async () => {
      const section = options(page);
      await expect(section.getByText("These options apply to every deck, as in Settings.")).toBeVisible();
      await expect(section.getByRole("checkbox", { name: "Shuffle cards" })).toBeChecked();
      await expect(section.getByRole("slider", { name: "Maximum cards" })).toHaveValue("2");
      await expect(section.getByRole("slider", { name: "Maximum cards" })).toHaveAttribute("aria-valuetext", "2 cards");
      await expect(section.getByRole("checkbox", { name: "Respect review schedule" })).not.toBeChecked();
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-START-18 study-session-start 18 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-START-18 updates the counts when an option changes before Start", async ({ page }) => {
    const fixture = createFixture("study-review-schedule");
    await test.step("Given: Three cards match, one of them is scheduled for the future, and Maximum cards is 10", async () => {
      await fixture.apply(page);
      await goto(page, `/deck/${fixture.deck().id}/start`);
      await expect(page.getByRole("heading", { level: 2, name: "3 cards in this session" })).toBeVisible();
    });
    await test.step("When: Turn on Respect review schedule", async () => {
      await toggle(options(page).getByRole("checkbox", { name: "Respect review schedule" }));
    });
    await test.step("Then: The future card leaves the counts", async () => {
      await expect(page.getByRole("heading", { level: 2, name: "2 cards in this session" })).toBeVisible();
      await expect(
        page.getByText("1 card is not due yet. Next review: Jan 1, 2999, 12:00 AM.", { exact: true })
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Start 2 cards" })).toBeEnabled();
    });
    await test.step("When: Lower Maximum cards to 1", async () => {
      const slider = options(page).getByRole("slider", { name: "Maximum cards" });
      await slider.press("Home");
      await slider.press("ArrowRight");
    });
    await test.step("Then: The session count follows the maximum and no session has started", async () => {
      await expect(page.getByRole("heading", { level: 2, name: "1 card in this session" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Start 1 card" })).toBeEnabled();
      expect(await readSession(page, fixture.user().uid, fixture.deck().id)).toBeUndefined();
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-START-19 study-session-start 19 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-START-19 starts with the changed options and shows them in Settings", async ({
    page,
  }) => {
    const fixture = createFixture("study-review-schedule");
    await test.step("Given: Study Start with every option at its fixture default", async () => {
      await fixture.apply(page);
      await goto(page, `/deck/${fixture.deck().id}/start`);
      await expect(page.getByRole("button", { name: "Start 3 cards" })).toBeEnabled();
    });
    await test.step("When: Turn on Shuffle and Respect review schedule, set Maximum cards to 1, and Start", async () => {
      await toggle(options(page).getByRole("checkbox", { name: "Shuffle cards" }));
      await toggle(options(page).getByRole("checkbox", { name: "Respect review schedule" }));
      const slider = options(page).getByRole("slider", { name: "Maximum cards" });
      await slider.press("Home");
      await slider.press("ArrowRight");
      await page.getByRole("button", { name: "Start 1 card" }).click();
    });
    await test.step("Then: The session holds only the oldest due card", async () => {
      await expect(page.getByText(fixture.card("card-due").frontText, { exact: true })).toBeVisible();
      expect((await readSession(page, fixture.user().uid, fixture.deck().id))?.cardOrderIds).toEqual([
        fixture.card("card-due").id,
      ]);
    });
    await test.step("When: Open Settings", async () => {
      await goto(page, "/settings");
    });
    await test.step("Then: Settings shows the same option values", async () => {
      await expect(page.getByRole("checkbox", { name: "Shuffle cards" })).toBeChecked();
      await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("1");
      await expect(page.getByRole("checkbox", { name: "Respect review schedule" })).toBeChecked();
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-START-20 study-session-start 20 render normal
  test("PLAYWRIGHT-STUDY-SESSION-START-20 explains the limit when Maximum cards limits the matching cards", async ({
    page,
  }) => {
    const fixture = createFixture("study-filter");
    await test.step("Given: Three cards match the filter and Maximum cards is 2", async () => {
      await fixture.apply(page, { preferences: { study: { maxNumberOfCardsToLearn: 2 } } });
    });
    await test.step("When: Open Study Start", async () => {
      await goto(page, `/deck/${fixture.deck().id}/start`);
    });
    await test.step("Then: The summary names the limit instead of only the matching count", async () => {
      await expect(page.getByText("Maximum cards: 2 of 3.", { exact: true })).toBeVisible();
      await expect(page.getByText("3 cards match your filters.", { exact: true })).toHaveCount(0);
    });
  });

  // Two Cards are ready; the clock is 2026-07-01 12:00 UTC and three Cards wait, the one tagged "verb" the longest.
  const createWaitingFixture = () => {
    const fixture = createFixture("study-review-schedule");
    const remoteCard = (id: string) => {
      const card = fixture.state.remote.cards.find((candidate) => candidate.id === fixture.card(id).id);
      if (card === undefined) throw new Error(`Expected the card ${id}`);
      return card;
    };
    const due = { ...remoteCard("card-due"), tags: ["verb"] };
    const future = remoteCard("card-future");
    if (future.fsrs == null) throw new Error("Expected a scheduled future card");
    const fsrs = future.fsrs;
    const waiting = [
      { dueAt: Date.UTC(2026, 6, 3, 9, 30), tags: ["noun"] },
      { dueAt: Date.UTC(2026, 6, 2, 9, 30), tags: ["noun"] },
      { dueAt: Date.UTC(2026, 6, 4, 9, 30), tags: ["verb"] },
    ].map(({ dueAt, tags }, index) => ({
      ...future,
      id: `waiting-card-${index}`,
      uniqueKey: `waiting-card-${index}`,
      tags,
      fsrs: { ...fsrs, dueAt },
    }));
    fixture.state.remote.cards = [due, remoteCard("card-unscheduled"), ...waiting];
    return fixture;
  };

  for (const [language, message, start] of [
    ["en", "3 cards are not due yet. Next review: Jul 2, 2026, 9:30 AM.", "Start 2 cards"],
    ["ja", "3枚は復習時刻の前です。次回の復習は2026/07/02 9:30です。", "2枚で開始"],
  ] as const) {
    // @case PLAYWRIGHT-STUDY-SESSION-START-47 study-session-start 26 interaction normal
    // @title Explain the cards that the review schedule leaves out while others are ready
    test(`PLAYWRIGHT-STUDY-SESSION-START-47 shows how many cards wait and the next review in ${language}`, async ({
      page,
    }) => {
      const fixture = createWaitingFixture();
      await test.step("Given: A 320 by 568 viewport, no tag filter, and 3 of 5 cards waiting for their review time", async () => {
        await fixture.apply(page, { preferences: { language, study: { useCardInterval: true } } });
        await page.setViewportSize({ width: 320, height: 568 });
      });
      await test.step("When: Open Study Start", async () => {
        await goto(page, `/deck/${fixture.deck().id}/start`);
      });
      await test.step("Then: The whole message gives the waiting count and the earliest review, and Start offers the 2 ready cards", async () => {
        const waiting = page.getByText(message, { exact: true });
        await expect(waiting).toBeVisible();
        expect(await waiting.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
        await expect(page.getByText(/match your filters|フィルターに一致/u)).toHaveCount(0);
        const startButton = page.getByRole("button", { name: start, exact: true });
        await expect(startButton).toBeEnabled();
        await expect(startButton).toBeInViewport({ ratio: 1 });
      });
    });
  }

  test("PLAYWRIGHT-STUDY-SESSION-START-47 counts only waiting cards that match the tags and the schedule option", async ({
    page,
  }) => {
    const fixture = createWaitingFixture();
    const schedule = options(page).getByRole("checkbox", { name: "Respect review schedule" });
    await test.step("Given: 2 ready cards and 3 waiting cards, of which 1 ready and 1 waiting card have the tag verb", async () => {
      await fixture.apply(page, { preferences: { study: { useCardInterval: true } } });
      await goto(page, `/deck/${fixture.deck().id}/start`);
      await expect(page.getByText(/^3 cards are not due yet\./u)).toBeVisible();
    });
    await test.step("When: Select the tag verb", async () => {
      await page.locator("summary").click();
      await page.getByText("verb", { exact: true }).click();
    });
    await test.step("Then: Only the waiting card with that tag is counted and dated", async () => {
      await expect(
        page.getByText("1 card is not due yet. Next review: Jul 4, 2026, 9:30 AM.", { exact: true })
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeEnabled();
    });
    await test.step("When: Clear the tag and turn off Respect review schedule", async () => {
      await page.getByText("verb", { exact: true }).click();
      await toggle(schedule);
    });
    await test.step("Then: No waiting card is mentioned and all 5 cards can be started", async () => {
      await expect(page.getByText("5 cards match your filters.", { exact: true })).toBeVisible();
      await expect(page.getByText(/not due yet|Next review/u)).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Start 5 cards", exact: true })).toBeEnabled();
    });
    await test.step("When: Turn on Respect review schedule and lower Maximum cards to 1", async () => {
      await toggle(schedule);
      const slider = options(page).getByRole("slider", { name: "Maximum cards" });
      await slider.press("Home");
      await slider.press("ArrowRight");
    });
    await test.step("Then: The message explains the limit, which decides how many cards start", async () => {
      await expect(page.getByText("Maximum cards: 1 of 2.", { exact: true })).toBeVisible();
      await expect(page.getByText(/not due yet/u)).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeEnabled();
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-START-21 study-session-start 21 interaction normal
  // @title Keep options reachable and Start visible at 320 pixels
  test("PLAYWRIGHT-STUDY-SESSION-START-21 keeps the options reachable and Start visible at 320 pixels", async ({
    page,
  }) => {
    const fixture = createFixture("study-filter");
    const start = page.getByRole("button", { name: "Start 2 cards", exact: true });
    const section = options(page);
    const respectSwitch = section.getByRole("checkbox", { name: "Respect review schedule" });
    const respectControl = respectSwitch.locator("xpath=parent::label");
    await test.step("Given: A 320 by 568 viewport and a session limited to 2 of 3 matching cards", async () => {
      await fixture.apply(page);
      await page.setViewportSize({ width: 320, height: 568 });
      await goto(page, `/deck/${fixture.deck().id}/start`);
      await expect(start).toBeInViewport({ ratio: 1 });
    });
    await test.step("When: Scroll the page to its end with the mouse wheel", async () => {
      await page.mouse.move(160, 190);
      await page.mouse.wheel(0, 5000);
    });
    await test.step("Then: Every option is on screen above the fixed session summary and Start stays visible", async () => {
      const summary = page.getByRole("region", { name: "2 cards in this session", exact: true });
      // The summary is fixed over the viewport, so being in the viewport does not prove an option is uncovered.
      await expect
        .poll(async () => {
          const [control, summaryBounds] = await Promise.all([respectControl.boundingBox(), summary.boundingBox()]);
          return control !== null && summaryBounds !== null && control.y + control.height <= summaryBounds.y;
        })
        .toBe(true);
      await expect(
        section.getByRole("checkbox", { name: "Shuffle cards" }).locator("xpath=parent::label")
      ).toBeInViewport({
        ratio: 1,
      });
      await expect(section.getByRole("slider", { name: "Maximum cards" })).toBeInViewport({ ratio: 1 });
      await expect(respectControl).toBeInViewport({ ratio: 1 });
      await expect(start).toBeInViewport({ ratio: 1 });
    });
    await test.step("When: Turn on Respect review schedule", async () => {
      await toggle(respectSwitch);
    });
    await test.step("Then: The option changes and Start stays visible", async () => {
      await expect(respectSwitch).toBeChecked();
      await expect(start).toBeInViewport({ ratio: 1 });
    });
  });

  test("PLAYWRIGHT-STUDY-SESSION-START-21 shows the whole Japanese limit message and Start at 320 pixels", async ({
    page,
  }) => {
    const fixture = createFixture("study-filter");
    await test.step("Given: A 320 by 568 viewport in Japanese and a session limited to 2 of 3 matching cards", async () => {
      await fixture.apply(page, { preferences: { language: "ja" } });
      await page.setViewportSize({ width: 320, height: 568 });
    });
    await test.step("When: Open Study Start", async () => {
      await goto(page, `/deck/${fixture.deck().id}/start`);
    });
    await test.step("Then: The long limit message is not clipped and Start is visible", async () => {
      const limit = page.getByText("最大カード数により、3枚中2枚です。", { exact: true });
      await expect(limit).toBeVisible();
      expect(await limit.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
      await expect(page.getByRole("button", { name: "2枚で開始", exact: true })).toBeInViewport({ ratio: 1 });
    });
  });

  const prepareCappedSession = async (page: Page, language: "en" | "ja") => {
    const fixture = createFixture("study-filter");
    fixture.state.remote.cards = Array.from({ length: 11 }, (_, index) => ({
      ...fixture.card("card-1"),
      id: `matching-card-${index}`,
      uniqueKey: `matching-card-${index}`,
    }));
    await fixture.apply(page, { preferences: { language, study: { maxNumberOfCardsToLearn: 10 } } });
    return `/deck/${fixture.deck().id}/start`;
  };

  const fitsOneLine = (locator: Locator) =>
    locator.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      // Latin and Japanese glyphs on the same line can have different font metrics.
      const { top, height } = range.getBoundingClientRect();
      const middle = top + height / 2;
      return (
        [...range.getClientRects()].every((rect) => rect.top < middle && middle < rect.bottom) &&
        element.scrollWidth <= element.clientWidth
      );
    });

  for (const [language, name, limitText, startText, schedule] of [
    ["en", "10 cards in this session", "Maximum cards: 10 of 11.", "Start 10 cards", "Respect review schedule"],
    [
      "ja",
      "10枚をこのセッションで学習",
      "最大カード数により、11枚中10枚です。",
      "10枚で開始",
      "復習スケジュールに従う",
    ],
  ] as const) {
    // @case PLAYWRIGHT-STUDY-SESSION-START-22 study-session-start 22 interaction normal
    // @title Keep the limit and Start visible at double text size
    test(`PLAYWRIGHT-STUDY-SESSION-START-22 keeps the capped summary readable at 200% text in ${language}`, async ({
      page,
    }) => {
      const summary = page.getByRole("region", { name, exact: true });
      const start = page.getByRole("button", { name: startText, exact: true });
      const respectSchedule = page.getByRole("checkbox", { name: schedule });
      await test.step("Given: A 390 by 844 screen with 11 matching cards capped at 10", async () => {
        await page.setViewportSize({ width: 390, height: 844 });
        const path = await prepareCappedSession(page, language);
        await goto(page, path);
      });
      await test.step("When: Increase the text size to 200%", async () => {
        await page.addStyleTag({ content: "html { font-size: 200%; }" });
      });
      await test.step("Then: The full limit and single-line Start fit within a compact summary on screen", async () => {
        const limit = summary.getByText(limitText, { exact: true });
        await expect(limit).toBeInViewport({ ratio: 1 });
        expect(
          await limit.evaluate(
            (element) => element.scrollHeight <= element.clientHeight && element.scrollWidth <= element.clientWidth
          )
        ).toBe(true);
        await expect(start).toHaveText(startText);
        await expect(start).toBeEnabled();
        await expect(start).toBeInViewport({ ratio: 1 });
        expect(await fitsOneLine(start)).toBe(true);
        expect((await summary.boundingBox())?.height).toBeLessThan(844 / 3);
      });
      await test.step("When: Scroll to the last study option", async () => {
        await page.mouse.move(195, 200);
        await page.mouse.wheel(0, 10000);
      });
      await test.step("Then: The last option is reachable above the summary and Start remains visible", async () => {
        const control = respectSchedule.locator("xpath=parent::label");
        await expect(control).toBeInViewport({ ratio: 1 });
        await expect
          .poll(async () => {
            const [optionBounds, summaryBounds] = await Promise.all([control.boundingBox(), summary.boundingBox()]);
            return optionBounds !== null && summaryBounds !== null && bottomOf(optionBounds) <= summaryBounds.y;
          })
          .toBe(true);
        await expect(start).toBeInViewport({ ratio: 1 });
      });
      await test.step("When: Turn on Respect review schedule", () => toggle(respectSchedule));
      await test.step("Then: The switch turns on and Start stays on screen", async () => {
        await expect(respectSchedule).toBeChecked();
        await expect(start).toBeInViewport({ ratio: 1 });
      });
    });
  }

  // @case PLAYWRIGHT-STUDY-SESSION-START-23 study-session-start 23 render normal
  test("PLAYWRIGHT-STUDY-SESSION-START-23 shows a concise Japanese count on one line at desktop width", async ({
    page,
  }) => {
    const heading = page.getByRole("heading", { level: 2, name: "10枚をこのセッションで学習", exact: true });
    const path =
      await test.step("Given: A Japanese 1280 by 800 screen with 11 matching cards capped at 10", async () => {
        await page.setViewportSize({ width: 1280, height: 800 });
        return prepareCappedSession(page, "ja");
      });
    await test.step("When: Open Study Start", async () => {
      await goto(page, path);
    });
    await test.step("Then: The visible count is concise and unwrapped while its accessible name remains descriptive", async () => {
      await expect(heading).toBeVisible();
      await expect(heading).toHaveText("10枚", { useInnerText: true });
      expect(await fitsOneLine(heading)).toBe(true);
      await expect(page.getByRole("button", { name: "10枚で開始", exact: true })).toBeInViewport({ ratio: 1 });
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-START-24 study-session-start 24 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-START-24 shows options below the closed tags and opens tags without starting", async ({
    page,
  }) => {
    const fixture = createFixture("study-filter");
    const tags = page.locator("summary");
    const target = page.getByRole("checkbox", { name: "target", exact: true });
    await test.step("Given: A 375 by 812 screen and a deck with one selected study tag", async () => {
      await fixture.apply(page);
      await page.setViewportSize({ width: 375, height: 812 });
      await goto(page, `/deck/${fixture.deck().id}/start`);
    });
    await test.step("When: Study Start is viewed without any input", async () => {
      await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeEnabled();
    });
    await test.step("Then: The closed tags show their count and the first options sit above the summary", async () => {
      await expect(tags.getByText("1 selected", { exact: true })).toBeVisible();
      await expect(target).toHaveCount(0);
      const slider = options(page).getByRole("slider", { name: "Maximum cards" });
      const summary = page.getByRole("region", { name: "2 cards in this session", exact: true });
      await expect(
        options(page).getByRole("checkbox", { name: "Shuffle cards" }).locator("xpath=parent::label")
      ).toBeInViewport({ ratio: 1 });
      const sliderBounds = (await slider.boundingBox())!;
      expect(sliderBounds.y + sliderBounds.height).toBeLessThanOrEqual((await summary.boundingBox())!.y);
    });
    await test.step("When: Open the tags with Enter", async () => {
      await tags.focus();
      await page.keyboard.press("Enter");
    });
    await test.step("Then: The selected tag is shown and no session has started", async () => {
      await expect(target).toBeChecked();
      await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeEnabled();
      expect(await readSession(page, fixture.user().uid, fixture.deck().id)).toBeUndefined();
    });
  });

  // @case PLAYWRIGHT-STUDY-SESSION-START-25 study-session-start 25 interaction normal
  test("PLAYWRIGHT-STUDY-SESSION-START-25 clears the tag filter that leaves no card and starts", async ({ page }) => {
    const fixture = createFixture("study-filter-no-matches");
    const cardIds = fixture.state.remote.cards.map((card) => card.id);
    const count = `${cardIds.length} ${cardIds.length === 1 ? "card" : "cards"}`;
    const clear = page.getByRole("button", { name: "Clear filters", exact: true });
    const start = page.getByRole("button", { name: `Start ${count}`, exact: true });
    await test.step("Given: A 320 by 568 viewport and a deck whose saved study tag matches no cards", async () => {
      await fixture.apply(page);
      await page.setViewportSize({ width: 320, height: 568 });
      await goto(page, `/deck/${fixture.deck().id}/start`);
      await expect(page.getByText("No cards match your filters.", { exact: true })).toBeInViewport({ ratio: 1 });
      await expect(clear).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("button", { name: "Start 0 cards", exact: true })).toBeInViewport({ ratio: 1 });
    });
    await test.step("When: Press Clear filters with the keyboard", async () => {
      await clear.focus();
      await page.keyboard.press("Enter");
    });
    await test.step("Then: No tag stays selected, focus is on the tags, every card can be started and the button is gone", async () => {
      const tags = page.locator("summary");
      await expect(tags.getByText("No filter", { exact: true })).toBeVisible();
      await expect(tags).toBeFocused();
      await expect(start).toBeEnabled();
      await expect(clear).toHaveCount(0);
      expect((await snapshot(page)).decks[0]?.studyFilter?.selectedTags).toEqual([]);
    });
    await test.step("When: Start the session", () => start.click());
    await test.step("Then: The session holds every card of the deck", async () => {
      await expect
        .poll(async () => (await readSession(page, fixture.user().uid, fixture.deck().id))?.cardOrderIds)
        .toEqual(cardIds);
    });
  });
});

test.describe("Native global error handling", () => {
  test.use({ fixedTime: false });

  for (const failure of ["timer", "promise", "string", "null", "undefined"] as const) {
    // @document integration/playwright/application Application Playwright Integration | Check startup, language selection, recovery actions and data loss warnings at the application boundary. [AGENTS](./AGENTS.md)
    // @case PLAYWRIGHT-APPLICATION-02 application 2 interaction error
    // @title Retain the first unexpected error and one recovery action
    test(`PLAYWRIGHT-APPLICATION-02 handles native unhandled ${failure} without deleting held data`, async ({
      page,
      browserErrors,
    }) => {
      const fixture = createFixture("remote-deck-with-cards");
      const before =
        await test.step("Given: real application data and Settings inside the production error boundary", async () => {
          await fixture.apply(page, { recovery: true });
          await goto(page, "/settings");
          await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
          return readHeldData(page, fixture);
        });
      await test.step("When: the browser receives the source failure", async () => {
        await page.evaluate((kind) => {
          if (kind === "timer") {
            setTimeout(() => {
              throw new Error("E2E_UNHANDLED_FAILURE");
            }, 0);
          } else {
            const reasons = {
              promise: new Error("E2E_UNHANDLED_FAILURE"),
              string: "E2E_UNHANDLED_FAILURE",
              null: null,
              undefined,
            };
            void Promise.reject(reasons[kind]);
          }
        }, failure);
      });
      await test.step("Then: recovery retains data and exactly the deliberate browser diagnostic", async () => {
        await expect(page.getByRole("alert")).toBeVisible();
        await expect(page.getByRole("button", { name: "Clear local data and reload", exact: true })).toHaveCount(0);
        expect(await readHeldData(page, fixture)).toEqual(before);
        const expected =
          failure === "null"
            ? /^null$/u
            : failure === "undefined"
              ? /^undefined$/u
              : /^(?:Error: )?E2E_UNHANDLED_FAILURE(?:\n\s+at [^\n]+)*$/u;
        await expect.poll(() => [...browserErrors]).toEqual([expect.stringMatching(expected)]);
        browserErrors.splice(0, 1);
      });
      const original = await page.getByRole("alert").innerText();
      await test.step("When: another error arrives during recovery", () =>
        page.evaluate(() => {
          window.dispatchEvent(new ErrorEvent("error", { message: "later error", error: new Error("later error") }));
        }));
      await test.step("Then: the original diagnostic and the single recovery action remain", async () => {
        await expect(page.getByRole("alert")).toHaveText(original, { useInnerText: true });
        await expect(page.getByRole("button", { name: "Reload", exact: true })).toHaveCount(1);
      });
      await test.step("When: Reload is chosen", async () => {
        await Promise.all([
          page.waitForEvent("load"),
          page.getByRole("button", { name: "Reload", exact: true }).click(),
        ]);
        await page.locator("#root > *").first().waitFor();
      });
      await test.step("Then: the prepared application becomes usable again with its preferences", async () => {
        await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
        expect(await readHeldData(page, fixture)).toEqual(before);
      });
    });
  }

  // @case PLAYWRIGHT-APPLICATION-06 application 6 interaction error
  // @title Keep handled failures local to the affected operation
  test("PLAYWRIGHT-APPLICATION-06 ignores a resource-style error event and a handled promise rejection", async ({
    page,
  }) => {
    const fixture = createFixture("remote-deck-with-cards");
    const before = await test.step("Given: Settings inside the real application error boundary", async () => {
      await fixture.apply(page, { recovery: true });
      await goto(page, "/settings");
      await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
      return readHeldData(page, fixture);
    });
    await test.step("When: the source resource-style event and handled rejection are delivered", async () => {
      await page.evaluate(async () => {
        window.dispatchEvent(new Event("error"));
        await Promise.reject(new Error("handled")).catch(() => undefined);
      });
    });
    await test.step("Then: Settings remains usable and held data remains unchanged", async () => {
      await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Something went wrong", exact: true })).toHaveCount(0);
      expect(await readHeldData(page, fixture)).toEqual(before);
    });
  });
});
