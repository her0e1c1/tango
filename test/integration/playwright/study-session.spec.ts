import type { Page } from "@playwright/test";
import { test, expect, open, readEvents, callScenario } from "./fixtures";
import { readingStart } from "./textDirection";

// @case PLAYWRIGHT-STUDY-CONTROLS-01 study-session 1 interaction normal
// @case PLAYWRIGHT-STUDY-CONTROLS-03 study-session 3 interaction normal
test("PLAYWRIGHT-STUDY-CONTROLS-01 PLAYWRIGHT-STUDY-CONTROLS-03 plays the fourth card and supports Enter playback", async ({
  page,
}) => {
  await test.step("Given: fourth of twenty-four cards and paused playback", async () => {
    await open(page, "study", "playback");
    await expect(page.getByText("4 / 24", { exact: true })).toBeVisible();
  });
  await test.step("When: select Play", async () => {
    await page.getByRole("button", { name: "Play", exact: true }).click();
  });
  await test.step("Then: playback can be paused and restarted with Enter", async () => {
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await page.getByRole("button", { name: "Play", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

// @case PLAYWRIGHT-STUDY-CONTROLS-02 study-session 2 interaction normal
test("PLAYWRIGHT-STUDY-CONTROLS-02 skips without a recall grade", async ({ page }) => {
  await test.step("Given: a ready session and Skip control", async () => {
    await open(page, "study", "skip");
  });
  await test.step("When: Skip the first card", async () => {
    await page.getByRole("button", { name: "Skip", exact: true }).click();
  });
  await test.step("Then: the second card is aligned with progress and no rating exists", async () => {
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "2 of 5");
    await expect(page.getByText(/FSRS D:/)).toHaveCount(0);
    expect((await readEvents(page)).filter((event) => event.name === "writeStudyAnswer")).toHaveLength(0);
  });
});

// @case PLAYWRIGHT-STUDY-CONTROLS-04 study-session 4 interaction normal
test("PLAYWRIGHT-STUDY-CONTROLS-04 keeps slider, progress and card aligned", async ({ page }) => {
  await test.step("Given: the first of five cards", async () => {
    await open(page, "study", "session");
  });
  await test.step("When: select position two", async () => {
    await page.getByRole("slider", { name: "Study progress" }).fill("2");
  });
  await test.step("Then: the third card and all progress displays agree", async () => {
    await expect(page.getByRole("button", { name: "Third", exact: true })).toBeVisible();
    await expect(page.getByRole("slider")).toHaveValue("2");
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "3 of 5");
    await expect(page.getByText("3 / 5", { exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-STUDY-CONTROLS-05 study-session 5 interaction normal
test("PLAYWRIGHT-STUDY-CONTROLS-05 omits disabled directions from Tab navigation", async ({ page }) => {
  await test.step("Given: disabled left action", async () => {
    await open(page, "study", "disabled");
    await expect(page.getByRole("button", { name: "Swipe left: No action", exact: true })).toBeDisabled();
  });
  await test.step("When: attempt left then Tab from the card", async () => {
    await page.getByRole("button", { name: "Swipe left: No action", exact: true }).dispatchEvent("click");
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Hello", exact: true }).focus();
    await page.keyboard.press("Tab");
  });
  await test.step("Then: the next enabled direction receives focus", async () => {
    await expect(page.getByRole("button", { name: "Swipe up: Easy", exact: true })).toBeFocused();
  });
});

// @case PLAYWRIGHT-STUDY-CONTROLS-06 study-session 6 interaction normal
test("PLAYWRIGHT-STUDY-CONTROLS-06 runs the configured direction once with Enter", async ({ page }) => {
  await test.step("Given: left is Skip and focused", async () => {
    await open(page, "study", "direction");
    const left = page.getByRole("button", { name: "Swipe left: Skip", exact: true });
    await expect(left).toHaveAccessibleDescription("Skip");
    await left.focus();
  });
  await test.step("When: press Enter", async () => {
    await page.keyboard.press("Enter");
  });
  await test.step("Then: one card is skipped", async () => {
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    await expect(page.getByRole("slider")).toHaveValue("1");
  });
});

for (const [variant, modalId, notificationId] of [
  [
    "help",
    "PLAYWRIGHT-STUDY-CONTROLS-07 PLAYWRIGHT-STUDY-CONTROLS-08",
    "PLAYWRIGHT-STUDY-CONTROLS-09 PLAYWRIGHT-STUDY-CONTROLS-10",
  ],
  ["widget-default", "PLAYWRIGHT-CARD-PLAYER-49", "PLAYWRIGHT-CARD-PLAYER-50"],
] as const) {
  // @case PLAYWRIGHT-STUDY-CONTROLS-07 study-session 7 interaction normal
  // @case PLAYWRIGHT-STUDY-CONTROLS-08 study-session 8 interaction normal
  // @case PLAYWRIGHT-CARD-PLAYER-49 deck-view 49 interaction normal
  test(`${modalId} contains help focus and returns it on Escape ${variant}`, async ({ page }) => {
    await test.step("Given: help is closed and a Good action is configured", async () => {
      await open(page, "study", variant);
    });
    await test.step("When: open help", async () => {
      await page.getByRole("button", { name: "Open study help" }).click();
    });
    await test.step("Then: named and described modal traps focus and restores its trigger", async () => {
      const dialog = page.getByRole("dialog", { name: "Study controls", exact: true });
      expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
      await expect(dialog).toHaveAccessibleDescription(
        "Review the controls available for this study session and their current actions."
      );
      await expect(dialog.getByText("Arrow Up / Swipe Up", { exact: true })).toBeVisible();
      await expect(dialog.getByText("Good — answer and continue", { exact: true }).first()).toBeVisible();
      await expect(dialog.getByText("Flip or reveal the current card", { exact: true })).toBeVisible();
      const close = page.getByRole("button", { name: "Close help", exact: true });
      await expect(close).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(close).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(close).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Open study help" })).toBeFocused();
    });
  });
  // @case PLAYWRIGHT-STUDY-CONTROLS-09 study-session 9 interaction normal
  // @case PLAYWRIGHT-STUDY-CONTROLS-10 study-session 10 interaction normal
  // @case PLAYWRIGHT-CARD-PLAYER-50 deck-view 50 interaction normal
  test(`${notificationId} preserves modal focus through background notification changes ${variant}`, async ({
    page,
  }) => {
    await test.step("Given: a persistent dismissible notification", async () => {
      await open(page, "study", variant === "widget-default" ? "widget-help-notification" : variant);
      await callScenario(page, "study", "notify");
      await expect(page.getByRole("button", { name: "Dismiss notification" })).toBeEnabled();
    });
    await test.step("When: open help and dismiss notification from the external boundary", async () => {
      await page.getByRole("button", { name: "Open study help" }).click();
      await expect(page.getByRole("button", { name: "Dismiss notification" })).toHaveCount(0);
      await callScenario(page, "study", "dismissNotification");
    });
    await test.step("Then: focus stays inside help and notification interaction returns after close", async () => {
      await expect(page.getByRole("button", { name: "Close help", exact: true })).toBeFocused();
      if (variant === "widget-default") await page.keyboard.press("Escape");
      await callScenario(page, "study", "notify");
      if (variant === "widget-default") await page.getByRole("button", { name: "Open study help" }).click();
      await expect(page.getByRole("button", { name: "Dismiss notification" })).toHaveCount(0);
      await page.getByRole("button", { name: "Close help", exact: true }).click();
      await expect(page.getByRole("button", { name: "Dismiss notification" })).toBeEnabled();
      await page.getByRole("button", { name: "Dismiss notification" }).click();
      await expect(page.getByText("Persistent warning", { exact: true })).toHaveCount(0);
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-01 study-session 11 interaction normal
// @case PLAYWRIGHT-STUDY-SESSION-02 study-session 12 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-01 PLAYWRIGHT-STUDY-SESSION-02 reveals and rates the first card, then completes the last", async ({
  page,
}) => {
  await test.step("Given: a two-card session with successful saving", async () => {
    await open(page, "study", "answer");
  });
  await test.step("When: reveal the first answer and rate Good", async () => {
    await page.getByRole("button", { name: "Hello", exact: true }).click();
    await expect(page.getByText("Hola", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Swipe right", exact: true }).click();
  });
  await test.step("Then: the second card and progress are aligned", async () => {
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "2 of 2");
  });
  await test.step("When: reveal and rate the last card", async () => {
    await page.getByRole("button", { name: "Second", exact: true }).click();
    await page.getByRole("button", { name: "Swipe right", exact: true }).click();
  });
  await test.step("Then: completion receives focus and no phantom next card exists", async () => {
    const heading = page.getByRole("heading", { name: "Study complete", exact: true });
    await expect(heading).toBeVisible();
    await expect(heading).toBeFocused();
    await expect(page.getByText("Session: 2 cards", { exact: true })).toBeVisible();
    await expect(page.getByRole("slider")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Swipe up: Easy", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Back to deck list", exact: true })).toBeEnabled();
  });
});

for (const [language, showAnswer, answer] of [
  ["en", "Show answer", "Study answer"],
  ["ja", "裏面を表示", "学習カードの裏面"],
] as const) {
  test(`PLAYWRIGHT-STUDY-SESSION-59 reveals the answer from a visible control in ${language}`, async ({ page }) => {
    await test.step("Given: the first card front of a two-card session", async () => {
      await open(page, "study", "answer");
      await callScenario(page, "study", "changeLanguage", language);
      await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    });
    await test.step(`When: select ${showAnswer}`, async () => {
      await page.getByRole("button", { name: showAnswer, exact: true }).click();
    });
    await test.step("Then: the same card's answer opens with progress unchanged", async () => {
      await expect(page.getByRole("region", { name: answer, exact: true })).toContainText("Hola");
      await expect(page.getByRole("button", { name: showAnswer, exact: true })).toHaveCount(0);
      await expect(page.getByRole("slider")).toHaveValue("0");
      expect((await readEvents(page)).filter((event) => event.name === "writeStudyAnswer")).toHaveLength(0);
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-59 study-session 75 interaction normal
// @title Reveal the answer with a visible front control
test("PLAYWRIGHT-STUDY-SESSION-59 offers Show answer only outside view mode and beside another dock control", async ({
  page,
}) => {
  const showAnswer = page.getByRole("button", { name: "Show answer", exact: true });
  await test.step("Given: the first card front with swipe and playback controls and Skip hidden", async () => {
    await open(page, "study", "answer");
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Skip", exact: true })).toHaveCount(0);
    await expect(showAnswer).toBeVisible();
  });
  await test.step("When: turn on View mode", async () => {
    await page.getByRole("button", { name: "View mode", exact: true }).click();
  });
  await test.step("Then: Show answer is hidden", async () => {
    await expect(page.getByRole("button", { name: "View mode", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(showAnswer).toHaveCount(0);
  });
  await test.step("When: turn off View mode and hide swipe and playback controls", async () => {
    await page.getByRole("button", { name: "View mode", exact: true }).click();
    await page.getByRole("button", { name: "Open card actions" }).click();
    await page.getByRole("button", { name: "Swipe controls", exact: true }).click();
    await page.getByRole("button", { name: "Playback controls", exact: true }).click();
  });
  await test.step("Then: the front shows no dock and no Show answer", async () => {
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await expect(page.getByRole("group", { name: "Swipe actions" })).toHaveCount(0);
    await expect(page.getByRole("slider")).toHaveCount(0);
    await expect(showAnswer).toHaveCount(0);
  });
  await test.step("When: show swipe controls again", async () => {
    await page.getByRole("button", { name: "Swipe controls", exact: true }).click();
  });
  await test.step("Then: Show answer returns beside them", async () => {
    await expect(page.getByRole("group", { name: "Swipe actions" })).toBeVisible();
    await expect(showAnswer).toBeVisible();
  });
});

for (const [viewport, skip] of [
  [{ width: 375, height: 812 }, "on"],
  [{ width: 375, height: 812 }, "off"],
  [{ width: 844, height: 390 }, "on"],
] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-70 study-session 86 interaction normal
  // @title Keep the same card after pressing Show answer twice
  test(`PLAYWRIGHT-STUDY-SESSION-70 keeps the card after pressing Show answer twice at ${viewport.width}x${viewport.height} with Skip ${skip}`, async ({
    page,
  }) => {
    const answer = page.getByRole("region", { name: "Study answer", exact: true });
    for (const ratio of [0.25, 0.5, 0.75]) {
      const point =
        await test.step(`Given: the first card front and a point at ${ratio} of Show answer's width`, async () => {
          await page.setViewportSize(viewport);
          await open(page, "study", "pilot", { controls: "on", skip });
          const box = (await page.getByRole("button", { name: "Show answer", exact: true }).boundingBox())!;
          return { x: box.x + box.width * ratio, y: box.y + box.height / 2 };
        });
      await test.step("When: press that point twice", async () => {
        await page.mouse.click(point.x, point.y);
        await expect(answer).toContainText("Hola");
        await page.mouse.click(point.x, point.y);
      });
      await test.step("Then: the first card's answer stays open and no movement is requested", async () => {
        const requests = (await readEvents(page)).filter(({ name }) =>
          ["writeStudySessionPosition", "setStudySessionIndex", "writeStudyAnswer"].includes(name)
        );
        expect(requests).toHaveLength(0);
        await expect(answer).toContainText("Hola");
        await expect(page.getByRole("slider")).toHaveValue("0");
        await expect(page.getByRole("button", { name: "Show answer", exact: true })).toHaveCount(0);
      });
    }
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-03 study-session 13 interaction error
test("PLAYWRIGHT-STUDY-SESSION-03 reports an unsuccessful answer without completing", async ({ page }) => {
  await test.step("Given: answer saving fails", async () => {
    await open(page, "study", "failure");
  });
  await test.step("When: reveal and rate the first card", async () => {
    await page.getByRole("button", { name: "Hello", exact: true }).click();
    await page.getByRole("button", { name: "Swipe right", exact: true }).click();
  });
  await test.step("Then: failure is visible and completion is absent", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to save progress. Check your connection and retry.");
    await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-04 study-session 14 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-04 updates direction names without moving focus or answering", async ({ page }) => {
  await test.step("Given: four default rating controls", async () => {
    await open(page, "study", "session");
    await page.getByRole("button", { name: "Swipe left: Again", exact: true }).focus();
  });
  await test.step("When: switch to Japanese and update direction mappings", async () => {
    await callScenario(page, "study", "changeLanguage", "ja");
    for (const [direction, rating] of [
      ["左", "Again"],
      ["上", "Easy"],
      ["下", "Hard"],
      ["右", "Good"],
    ]) {
      const button = page.getByRole("button", { name: `${direction}へスワイプ: ${rating}`, exact: true });
      await expect(button).toBeVisible();
      await expect(button).toHaveText(rating!);
    }
    await callScenario(page, "study", "remapDirections");
  });
  await test.step("Then: names and captions follow mappings without a save", async () => {
    for (const [direction, action] of [
      ["左", "スキップ"],
      ["上", "学習を終了"],
      ["下", "何もしない"],
      ["右", "Hard"],
    ]) {
      const button = page.getByRole("button", { name: `${direction}へスワイプ: ${action}`, exact: true });
      await expect(button).toBeVisible();
      await expect(button).toHaveText(action!);
    }
    await expect(page.getByRole("button", { name: "左へスワイプ: スキップ", exact: true })).toBeFocused();
    await expect(page.getByRole("button", { name: "下へスワイプ: 何もしない", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await expect(page.getByRole("slider")).toHaveValue("0");
    expect((await readEvents(page)).filter((event) => event.name === "writeStudyAnswer")).toHaveLength(0);
  });
});

for (const [id, variant] of [
  ["PLAYWRIGHT-STUDY-SESSION-START-01", "start"],
  ["PLAYWRIGHT-STUDY-SESSION-START-03", "start-retry"],
  ["PLAYWRIGHT-STUDY-SESSION-START-02", "no-matches"],
] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-START-01 study-session-start 1 interaction normal
  // @case PLAYWRIGHT-STUDY-SESSION-START-03 study-session-start 3 interaction error
  test(`${id} handles ${variant}`, async ({ page }) => {
    await test.step("Given: selected deck and configured start result", async () => {
      await open(page, "study", variant);
    });
    await test.step("When: start the selected deck if cards match", async () => {
      if (variant !== "no-matches") await page.getByRole("button", { name: "Start 5 cards", exact: true }).click();
    });
    await test.step("Then: start uses the selected deck or explains the result", async () => {
      if (variant === "no-matches") {
        await expect(page.getByText("No cards match your filters.", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Start 0 cards", exact: true })).toBeDisabled();
        await expect(page.getByRole("slider", { name: "Study progress" })).toHaveCount(0);
        return;
      }
      if (variant === "start-retry") {
        await expect(page.getByRole("alert")).toHaveText(/Unable to save/);
        await expect(page.getByRole("button", { name: "Start 5 cards", exact: true })).toBeEnabled();
        await expect(page.getByRole("slider", { name: "Study progress" })).toHaveCount(0);
        await page.getByRole("button", { name: "Start 5 cards", exact: true }).click();
      }
      await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
      await expect(page.getByRole("slider", { name: "Study progress" })).toHaveAttribute("aria-valuetext", "1 of 5");
      await expect(page.getByText("Other prompt", { exact: true })).toHaveCount(0);
    });
  });
}

for (const controls of ["off", "on"]) {
  // @case PLAYWRIGHT-STUDY-SESSION-40 study-session 50 interaction normal
  // @title Ignore modified right and accept ordinary right once
  test(`PLAYWRIGHT-STUDY-SESSION-40 ignores modified ArrowRight then rates normally with controls ${controls}`, async ({
    page,
  }) => {
    let original: unknown;
    await test.step("Given: first of three fixed cards with controls configured", async () => {
      await open(page, "study", "pilot", { controls });
      await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
      await expect(page.getByText("1 / 3", { exact: true })).toBeVisible();
      await expect(page.getByRole("slider")).toHaveValue("0");
      await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Swipe right: Good", exact: true })).toHaveCount(
        Number(controls === "on")
      );
      original = await callScenario(page, "study", "snapshot");
    });
    await test.step("When: deliver Ctrl, Meta and Alt ArrowRight", async () => {
      for (const modifier of ["ctrlKey", "metaKey", "altKey"]) {
        const result = await page.evaluate((key) => {
          let delivered = false;
          const received = () => {
            delivered = true;
          };
          addEventListener("keydown", received, { once: true });
          const event = new KeyboardEvent("keydown", {
            key: "ArrowRight",
            [key]: true,
            bubbles: true,
            cancelable: true,
          });
          document.body.dispatchEvent(event);
          removeEventListener("keydown", received);
          return { delivered, prevented: event.defaultPrevented };
        }, modifier);
        expect(result).toEqual({ delivered: true, prevented: false });
        await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
        await expect(page.getByText("1 / 3", { exact: true })).toBeVisible();
        expect(await callScenario(page, "study", "snapshot")).toEqual(original);
      }
    });
    await test.step("Then: one unmodified direction rates once and updates the real card", async () => {
      await page.keyboard.press("ArrowRight");
      await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
      await expect(page.getByText("2 / 3", { exact: true })).toBeVisible();
      await expect(page.getByRole("slider")).toHaveValue("1");
      const snapshot = (await callScenario(page, "study", "snapshot")) as {
        cards: { fsrs: unknown }[];
        session: { currentIndex: number };
      };
      expect(snapshot.session.currentIndex).toBe(1);
      expect(snapshot.cards[0]?.fsrs).not.toBeNull();
      const answers = (await readEvents(page)).filter((event) => event.name === "writeStudyAnswer");
      expect(answers).toHaveLength(1);
      expect(answers[0]?.args[0]).toMatchObject({ cardId: "contract-card-0", rating: "good" });
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-42 study-session 58 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-42 shows right-direction feedback and expires it within two seconds", async ({
  page,
}) => {
  await test.step("Given: visible feedback is enabled for a ready real study session", async () => {
    const now = Date.UTC(2026, 6, 1, 12);
    await page.clock.install({ time: new Date(now) });
    await page.clock.pauseAt(new Date(now + 1_000));
    await open(page, "study", "feedback");
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
  });
  await test.step("When: rate the first card Good using the right direction", async () => {
    await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
  });
  await test.step("Then: the nondismissible feedback names the action, shows the mapped icon, and the real rating advances", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Swiped right: Good" })).toBeVisible();
    // The live region is visually hidden, so check the notification's own text as well.
    const text = page.getByText("Swiped right: Good", { exact: true });
    expect((await text.boundingBox())!.width).toBeGreaterThan(50);
    const icon = page.getByTestId("swipe-feedback-direction");
    await expect(icon).toHaveAttribute("data-swipe-feedback-direction", "cardSwipeRight");
    await expect(icon).toBeVisible();
    await expect(page.getByRole("button", { name: "Dismiss notification", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    const saved = await callScenario<{ cards: { fsrs: { reps: number } | null }[] }>(page, "study", "snapshot");
    expect(saved.cards[0]?.fsrs?.reps).toBe(1);
    const answers = (await readEvents(page)).filter((event) => event.name === "writeStudyAnswer");
    expect(answers).toHaveLength(1);
    expect(answers[0]?.args[0]).toMatchObject({ cardId: "contract-card-0", rating: "good" });
  });
  await test.step("When: two seconds elapse", async () => {
    await page.clock.runFor(2_000);
  });
  await test.step("Then: feedback and its direction icon have disappeared", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Swiped right" })).toHaveCount(0);
    await expect(page.getByTestId("swipe-feedback-direction")).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-79 study-session 101 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-79 each paragraph of an Arabic card follows its own direction", async ({ page }) => {
  const front = page.locator("#frontText");
  const answer = page.getByRole("region", { name: "Study answer" }).locator("pre");
  await test.step("Given: a plain card with an Arabic front and an answer of one Arabic and one English paragraph", async () => {
    await open(page, "study", "arabic");
    await expect(front).toContainText("مرحبا.");
  });
  await test.step("Then: the front reads from right to left", async () => {
    expect((await readingStart(front, "مرحبا.")).side).toBe("right");
  });
  await test.step("When: the answer is revealed", async () => {
    await front.click();
    await expect(answer).toBeVisible();
  });
  await test.step("Then: the Arabic paragraph starts at the right edge and ends with its full stop on the left", async () => {
    const { side, gap } = await readingStart(answer, "طوكيو (Tokyo) هي العاصمة.");
    expect(side).toBe("right");
    expect(gap).toBeLessThanOrEqual(1);
  });
  await test.step("Then: the English paragraph starts at the left edge", async () => {
    const { side, gap } = await readingStart(answer, "Tokyo is the capital.");
    expect(side).toBe("left");
    expect(gap).toBeLessThanOrEqual(1);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-43 study-session 59 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-43 rates Good from the answer and advances to the next card front", async ({ page }) => {
  await test.step("Given: first of three unrated cards with direction buttons, Skip, and no answer overlays", async () => {
    await open(page, "study", "pilot", { controls: "on", skip: "on" });
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await expect(page.getByText("1 / 3", { exact: true })).toBeVisible();
  });
  await test.step("When: reveal the answer", async () => {
    await page.getByRole("button", { name: "Hello", exact: true }).click();
  });
  await test.step("Then: the answer keeps the study dock and Skip without the toolbar or answer overlays", async () => {
    await expect(page.getByRole("region", { name: "Study answer" })).toContainText("Hola");
    await expect(page.getByRole("button", { name: "Swipe right: Good", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Back to deck list", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open card actions", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Swipe right", exact: true })).toHaveCount(0);
  });
  await test.step("When: rate Good from the answer without returning to the front", async () => {
    await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
  });
  await test.step("Then: the next card front is shown and one Good answer is saved", async () => {
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    await expect(page.getByText("2 / 3", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Study answer" })).toHaveCount(0);
    const answers = (await readEvents(page)).filter((event) => event.name === "writeStudyAnswer");
    expect(answers).toHaveLength(1);
    expect(answers[0]?.args[0]).toMatchObject({ cardId: "contract-card-0", rating: "good" });
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-44 study-session 60 interaction error
test("PLAYWRIGHT-STUDY-SESSION-44 ignores taps beside the answer dock instead of running answer overlays", async ({
  page,
}) => {
  await test.step("Given: the first answer of two cards at 375px with direction buttons and answer overlays", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, "study", "answer");
    await page.getByRole("button", { name: "Hello", exact: true }).click();
    await expect(page.getByRole("region", { name: "Study answer" })).toContainText("Hola");
    await expect(page.getByRole("button", { name: "Swipe left: Again", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Swipe left", exact: true })).toBeVisible();
  });
  await test.step("When: tap the margins left of and below the dock", async () => {
    const play = (await page.getByRole("button", { name: "Play", exact: true }).boundingBox())!;
    await page.mouse.click(4, play.y + play.height / 2);
    await page.mouse.click(40, 812 - 4);
  });
  await test.step("Then: the first answer stays and nothing is rated", async () => {
    await expect(page.getByRole("region", { name: "Study answer" })).toContainText("Hola");
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveAttribute("aria-valuetext", "1 of 2");
    expect((await readEvents(page)).filter((event) => event.name === "writeStudyAnswer")).toHaveLength(0);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-16 study-session-start 16 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-16 updates the open start screen across the public review minute", async ({
  page,
}) => {
  let dueMinute = 0;
  await test.step("Given: an anonymous deck has one Easy-rated card and one unstudied card", async () => {
    await open(page, "study", "review-deadline");
    const nextReview = await page
      .getByRole("term")
      .filter({ hasText: /^Next review$/ })
      .locator("..")
      .locator("dd")
      .textContent();
    // Parse in the browser so the text is read in the time zone that formatted it.
    dueMinute = await page.evaluate((text) => Date.parse(text), nextReview ?? "");
    expect(Number.isFinite(dueMinute)).toBe(true);
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: "Study new cards in Japanese verbs", exact: true }).click();
    await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeEnabled();
  });
  await test.step("When: the clock is one minute before the public review minute and the screen receives focus", async () => {
    await page.clock.install({ time: new Date(dueMinute - 60_000) });
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  });
  await test.step("Then: the reviewed card remains excluded", async () => {
    await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeEnabled();
  });
  await test.step("When: two minutes pass while the start screen remains open", async () => {
    await page.clock.runFor(120_000);
  });
  await test.step("Then: both cards can start and the due card is first", async () => {
    await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Start 2 cards", exact: true }).click();
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
  });
});

const ratings = [
  { name: "Swipe left: Again", caption: "Again" },
  { name: "Swipe down: Hard", caption: "Hard" },
  { name: "Swipe right: Good", caption: "Good" },
  { name: "Swipe up: Easy", caption: "Easy" },
] as const;

async function expectIntervals(page: Page, intervals: readonly string[]) {
  for (const [index, { name, caption }] of ratings.entries()) {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button.getByText(intervals[index]!, { exact: true })).toBeVisible();
    await expect(button).toHaveAccessibleDescription(`${caption} ${intervals[index]!}`);
  }
}

// @case PLAYWRIGHT-STUDY-SESSION-45 study-session 61 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-45 shows each rating's interval and saves the previewed review interval", async ({
  page,
}) => {
  await test.step("Given: a new first card and a review card due at the fixed study time, with the schedule on", async () => {
    await open(page, "study", "intervals");
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
  });
  await test.step("Then: the new card shows the scheduler's intervals under each rating", async () => {
    await expectIntervals(page, ["1 min", "6 min", "10 min", "8 days"]);
  });
  await test.step("When: rate the first card Good", async () => {
    await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
  });
  await test.step("Then: the review card shows its own intervals", async () => {
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    await expectIntervals(page, ["10 min", "8 days", "11 days", "19 days"]);
  });
  await test.step("When: rate the review card Good", async () => {
    await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
  });
  await test.step("Then: the saved review interval is the 11 days its Good button showed", async () => {
    await expect
      .poll(async () => {
        const { cards } = await callScenario<{
          cards: { id: string; fsrs: { dueAt: number; lastReviewedAt: number } | null }[];
        }>(page, "study", "snapshot");
        const saved = cards.find(({ id }) => id === "contract-card-1")?.fsrs;
        return saved && saved.dueAt - saved.lastReviewedAt;
      })
      .toBe(11 * 86_400_000);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-46 study-session 62 render normal
// @when Display the study session view.
test("PLAYWRIGHT-STUDY-SESSION-46 shows no interval for directions that do not rate", async ({ page }) => {
  await test.step("Given: the schedule is on and only right rates a card", async () => {
    await open(page, "study", "intervals", { directions: "mixed" });
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
  });
  await test.step("Then: only Good shows an interval and the other descriptions keep their captions", async () => {
    const good = page.getByRole("button", { name: "Swipe right: Good", exact: true });
    await expect(good.getByText("10 min", { exact: true })).toBeVisible();
    await expect(good).toHaveAccessibleDescription("Good 10 min");
    for (const [name, caption] of [
      ["Swipe left: Skip", "Skip"],
      ["Swipe up: End session", "End session"],
      ["Swipe down: No action", "No action"],
    ] as const) {
      const button = page.getByRole("button", { name, exact: true });
      await expect(button).toHaveText(caption);
      await expect(button).toHaveAccessibleDescription(caption);
    }
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-47 study-session 63 render normal
// @when Display the study session view.
test("PLAYWRIGHT-STUDY-SESSION-47 shows no interval when the session ignores the review schedule", async ({ page }) => {
  await test.step("Given: the schedule is off with the default rating directions", async () => {
    await open(page, "study", "session");
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
  });
  await test.step("Then: every rating keeps its name and shows only its caption", async () => {
    for (const { name, caption } of ratings) {
      const button = page.getByRole("button", { name, exact: true });
      await expect(button).toHaveText(caption);
      await expect(button).toHaveAccessibleDescription(caption);
    }
  });
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 812, height: 375 },
]) {
  // @case PLAYWRIGHT-STUDY-SESSION-49 study-session 65 render normal
  // @title Keep grades, intervals and answers visible on narrow screens
  test(`PLAYWRIGHT-STUDY-SESSION-49 fits the rating intervals beside a visible answer at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await test.step("Given: a narrow or short viewport with the schedule on", async () => {
      await page.setViewportSize(viewport);
      await open(page, "study", "intervals");
    });
    await test.step("When: reveal the first answer", async () => {
      await page.getByRole("button", { name: "Hello", exact: true }).click();
    });
    await test.step("Then: the four intervals fit inside separate buttons and the answer stays above the dock", async () => {
      const boxes = [];
      for (const [name, interval] of [
        ["Swipe left: Again", "1 min"],
        ["Swipe up: Easy", "8 days"],
        ["Swipe down: Hard", "6 min"],
        ["Swipe right: Good", "10 min"],
      ] as const) {
        const button = page.getByRole("button", { name, exact: true });
        const hint = button.getByText(interval, { exact: true });
        await expect(hint).toBeInViewport({ ratio: 1 });
        const outer = (await button.boundingBox())!;
        const inner = (await hint.boundingBox())!;
        expect(inner.x).toBeGreaterThanOrEqual(outer.x);
        expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
        expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height);
        boxes.push(outer);
      }
      for (const [index, box] of boxes.slice(1).entries())
        expect(box.x).toBeGreaterThanOrEqual(boxes[index]!.x + boxes[index]!.width);
      const answer = page.getByRole("region", { name: "Study answer" });
      await expect(answer).toContainText("Hola");
      await expect(answer).toBeInViewport();
      const dock = (await page.getByRole("group", { name: "Swipe actions" }).boundingBox())!;
      expect((await answer.boundingBox())!.y).toBeLessThan(dock.y);
      await expect(page.getByText("Hola", { exact: true })).toBeInViewport({ ratio: 1 });
    });
  });
}

for (const { width, height, size } of [
  { width: 390, height: 844, size: 150 },
  { width: 375, height: 812, size: 200 },
  { width: 320, height: 568, size: 150 },
  { width: 320, height: 568, size: 200 },
]) {
  // @case PLAYWRIGHT-STUDY-SESSION-78 study-session 98 render normal
  // @title Keep the rating buttons apart with large text
  test(`PLAYWRIGHT-STUDY-SESSION-78 keeps the rating buttons apart at ${size}% text on a ${width}x${height} screen`, async ({
    page,
  }) => {
    const group = page.getByRole("group", { name: "Swipe actions", exact: true });
    await test.step("Given: the first front is open in Study with the schedule on", async () => {
      await page.setViewportSize({ width, height });
      await open(page, "study", "intervals");
      await expect(group).toBeVisible();
    });
    await test.step("When: the text size is raised", () =>
      page.addStyleTag({ content: `html { font-size: ${size}%; }` }));
    await test.step("Then: the four buttons stay inside the dock with their text and at least 44px wide and tall, without overlapping", async () => {
      const dock = (await group.locator("..").boundingBox())!;
      expect(dock.y).toBeGreaterThan(0);
      const boxes = [];
      for (const [name, rating] of [
        ["Swipe left: Again", "Again"],
        ["Swipe up: Easy", "Easy"],
        ["Swipe down: Hard", "Hard"],
        ["Swipe right: Good", "Good"],
      ] as const) {
        const button = group.getByRole("button", { name, exact: true });
        const box = (await button.boundingBox())!;
        const text = (await button.getByText(rating, { exact: true }).boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(dock.x);
        expect(box.x + box.width).toBeLessThanOrEqual(dock.x + dock.width);
        expect(box.y).toBeGreaterThanOrEqual(dock.y);
        expect(box.y + box.height).toBeLessThanOrEqual(dock.y + dock.height);
        expect(text.x).toBeGreaterThanOrEqual(box.x);
        expect(text.x + text.width).toBeLessThanOrEqual(box.x + box.width);
        boxes.push(box);
      }
      for (const [index, a] of boxes.entries())
        for (const b of boxes.slice(index + 1))
          expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(
            true
          );
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-50 study-session 66 interaction error
test("PLAYWRIGHT-STUDY-SESSION-50 keeps the intervals and saves a rating when the shown card was rated on a later UTC day", async ({
  page,
}) => {
  await test.step("Given: the new first card is shown with the schedule on", async () => {
    await open(page, "study", "intervals");
    await expectIntervals(page, ["1 min", "6 min", "10 min", "8 days"]);
  });
  await test.step("When: another device rates the shown card Good at 00:30 UTC on the next day", async () => {
    await callScenario(page, "study", "reviewShownCardOnNextUtcDay");
  });
  await test.step("Then: the card stays and its intervals are measured from that later review", async () => {
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await expectIntervals(page, ["1 min", "6 min", "2 days", "4 days"]);
  });
  await test.step("When: rate the shown card Good", () =>
    page.getByRole("button", { name: "Swipe right: Good", exact: true }).click());
  await test.step("Then: the rating is saved from that later review and the next card is shown", async () => {
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    const saved = await callScenario<{ cards: { fsrs: { reps: number; lastReviewedAt: number; dueAt: number } }[] }>(
      page,
      "study",
      "snapshot"
    );
    const reviewedAt = Date.UTC(2026, 6, 2, 0, 30);
    expect(saved.cards[0]?.fsrs).toMatchObject({
      reps: 2,
      lastReviewedAt: reviewedAt,
      dueAt: reviewedAt + 2 * 86_400_000,
    });
  });
});

async function completeTwoCardSession(page: Page, variant: string, rating = "Swipe right: Good") {
  await open(page, "study", variant);
  for (const front of ["Hello", "Second"]) {
    await expect(page.getByRole("button", { name: front, exact: true })).toBeVisible();
    await page.getByRole("button", { name: rating, exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toBeFocused();
}

// @case PLAYWRIGHT-STUDY-SESSION-52 study-session 68 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-52 shows what remains and opens Study Start for the same deck by keyboard", async ({
  page,
}) => {
  await test.step("Given: the schedule is on and the deck keeps one due, one new, and one soon-due card", async () => {
    await completeTwoCardSession(page, "next-review");
  });
  await test.step("Then: the remaining due and new counts follow the deck list's counts", async () => {
    await expect(page.getByText("Still to study: 1 due · 1 new", { exact: true })).toBeVisible();
  });
  await test.step("When: Tab past Back to deck list to Keep studying and press Enter", async () => {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Back to deck list", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Keep studying", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: Study Start for the same deck opens without starting a session", async () => {
    await expect(page).toHaveURL(/\/deck\/contract-deck\/start$/u);
    await expect(page.getByRole("heading", { name: "Japanese verbs", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeEnabled();
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-53 study-session 69 interaction normal
// @related [PLAYWRIGHT-STUDY-SESSION-52](#playwright-study-session-52)
test("PLAYWRIGHT-STUDY-SESSION-53 updates the remaining counts when a card becomes due on the open screen", async ({
  page,
}) => {
  await test.step("Given: the completion screen shows one due and one new card", async () => {
    await completeTwoCardSession(page, "next-review");
    await expect(page.getByText("Still to study: 1 due · 1 new", { exact: true })).toBeVisible();
  });
  await test.step("When: the soon-due card's due time passes", async () => {
    await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
    await page.clock.runFor(60_000);
  });
  await test.step("Then: the due count includes it", async () => {
    await expect(page.getByText("Still to study: 2 due · 1 new", { exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-54 study-session 70 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-54 says nothing remains and offers only the way back", async ({ page }) => {
  await test.step("Given: the schedule is on and the session studied every card in the deck", async () => {
    await completeTwoCardSession(page, "next-done");
  });
  await test.step("Then: the screen says nothing remains and hides Keep studying", async () => {
    await expect(page.getByText("No cards left to study right now.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Keep studying", exact: true })).toHaveCount(0);
    await expect(page.getByText(/^Still to study/u)).toHaveCount(0);
  });
  await test.step("When: Tab to Back to deck list and press Enter", async () => {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Back to deck list", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: the deck list opens", async () => {
    await expect(page).toHaveURL(/\/$/u);
    await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-55 study-session 71 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-55 offers Study Start without counts when the schedule is off", async ({ page }) => {
  await test.step("Given: the schedule is off and the session studied both cards", async () => {
    await completeTwoCardSession(page, "next-unscheduled");
  });
  await test.step("Then: neither remaining counts, the nothing-left note, nor the next review time appear", async () => {
    await expect(page.getByText(/^Still to study/u)).toHaveCount(0);
    await expect(page.getByText("No cards left to study right now.", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/^Next review/u)).toHaveCount(0);
  });
  await test.step("When: select Keep studying", async () => {
    await page.getByRole("button", { name: "Keep studying", exact: true }).click();
  });
  await test.step("Then: Study Start for the same deck can start both cards again", async () => {
    await expect(page).toHaveURL(/\/deck\/contract-deck\/start$/u);
    await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeEnabled();
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-68 study-session 84 interaction normal
// @related [PLAYWRIGHT-STUDY-SESSION-54](#playwright-study-session-54)
test("PLAYWRIGHT-STUDY-SESSION-68 shows the next review time until it arrives", async ({ page }) => {
  await test.step("Given: the schedule is on, no card is left now, and tomorrow cards with the study tag are due at 9:00 and 11:00 and one without it at 8:00", async () => {
    await completeTwoCardSession(page, "next-scheduled", "Swipe up: Easy");
  });
  await test.step("Then: the screen gives tomorrow at 9:00 as the next review and offers only the way back", async () => {
    await expect(page.getByText("No cards left to study right now.", { exact: true })).toBeVisible();
    await expect(page.getByText("Next review: Jul 2, 2026, 9:00 AM.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Back to deck list", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Keep studying", exact: true })).toHaveCount(0);
  });
  await test.step("When: the clock reaches 9:00 with the screen open", async () => {
    await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
    await page.clock.fastForward("21:00:00");
  });
  await test.step("Then: the remaining count and Keep studying replace the time without starting a session", async () => {
    await expect(page.getByText("Still to study: 1 due · 0 new", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Keep studying", exact: true })).toBeVisible();
    await expect(page.getByText(/^Next review/u)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toBeVisible();
  });
});

const expectRatings = (page: Page, items: string[]) =>
  expect(page.getByRole("list", { name: "Cards per rating" }).getByRole("listitem")).toHaveText(items);

// @case PLAYWRIGHT-STUDY-SESSION-63 study-session 79 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-63 counts every rating of a resumed session without skipped cards", async ({ page }) => {
  await test.step("Given: a 320x568 screen shows the last of three cards after one Easy and one skipped, and another session has a Hard answer", async () => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, "study", "resumed");
    await expect(page.getByRole("button", { name: "Third", exact: true })).toBeVisible();
  });
  await test.step("When: rate the last card Again", () =>
    page.getByRole("button", { name: "Swipe left: Again", exact: true }).click());
  await test.step("Then: three cards show as Again 1, Hard 0, Good 0 and Easy 1 within the screen width", async () => {
    await expect(page.getByText("Session: 3 cards", { exact: true })).toBeVisible();
    await expectRatings(page, ["1Again", "0Hard", "0Good", "1Easy"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
  await test.step("When: the text size is raised to 200%", () =>
    page.addStyleTag({ content: "html { font-size: 200%; }" }));
  await test.step("Then: every rating name still fits its tile on one line", async () => {
    for (const name of ["Again", "Hard", "Good", "Easy"]) {
      const label = page.getByRole("listitem").getByText(name, { exact: true });
      const lines = await label.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
      });
      expect(lines).toBe(1);
    }
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-64 study-session 80 interaction error
test("PLAYWRIGHT-STUDY-SESSION-64 keeps the next actions when the answers cannot be read", async ({ page }) => {
  await test.step("Given: the schedule is off and a two-card session completed, but its saved answers cannot be read", () =>
    completeTwoCardSession(page, "next-unreadable"));
  await test.step("Then: every rating shows a dash that is read as unknown, without an error notice", async () => {
    await expectRatings(page, ["–UnknownAgain", "–UnknownHard", "–UnknownGood", "–UnknownEasy"]);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
  await test.step("When: select Keep studying", () =>
    page.getByRole("button", { name: "Keep studying", exact: true }).click());
  await test.step("Then: Study Start opens for the same deck", () =>
    expect(page).toHaveURL(/\/deck\/contract-deck\/start$/u));
});
