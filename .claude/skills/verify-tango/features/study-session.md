# Study session

Users study a deck's cards, rate each one, can leave and continue, and review their history.

## Sub-features

- `study-start` starts a session from the study settings.
- `study-rate` rates the current card and advances.
- `study-continue` leaves and resumes at the same card.
- `study-complete` offers the next action for the deck.
- `study-history` shows starts and completions.

## How to get to it (user POV)

- Start: `Study <deck>` on the deck list.
- Continue: `Continue <deck>` on the deck list.
- History: `Study history` in the header.

## Driving it with Playwright

Preconditions: baseline with the 11-card `Sample Deck`, no session in progress. The default maximum is 10 cards.

- **Start.** `await page.goto("/"); await page.getByRole("button", { name: "Study Sample Deck" }).click(); await page.getByRole("button", { name: /^Start \d+ cards?$/ }).click();` The slider `Study progress` has value `0`.
- **Reveal.** With the default controls, click the exact **Show answer** button. The **Study answer** region opens
  and **Show answer** disappears. The exact **Swipe right: Good** and **Play** buttons remain visible below the answer.
  The slider stays at `0`. Clicking the card front also reveals the answer.
- **Rate.** Click the exact `Swipe right: Good` button while the answer is open. The slider advances to `1` and the
  next card front appears.
- **Leave.** On the next card's front, close card actions if open. Click the exact **Back to deck list** button.
  **Continue Sample Deck** appears on the deck list.
- **Continue.** `await page.reload(); await page.getByRole("button", { name: "Continue Sample Deck" }).click();` The slider value is still `1`.
- **Finish.** Click `Swipe right: Good` once per remaining card. Wait for the slider to advance after each rating until
  the last card. After rating the last card, wait for the `Study complete` heading.
- **Keep studying.** With the review schedule off, click `Keep studying` on `Study complete`. Verify that Study Start opens for the same deck.
- **History.** `await page.goto("/study-history");` Heading `Study history` shows and region `Recent sessions` lists `Sample Deck` as `Completed`.
- **History summary.** After one completed session in a fresh anonymous run, verify that the **Started** and
  **Completed** totals above the chart each show `1`. The chart legend uses the same labels. The **Keep it with an account**
  link beside the browser-only storage notice points to `/account`.
- **History counts.** `await page.getByText("Show daily counts · 30 days").click();` The first body row has cells `1` and `1` for one start and one completion on a fresh run.
  Use `page.getByRole("table", { name: "Daily counts", exact: true }).getByRole("row").nth(1)` to skip the header.
- **Side effect.** In a fresh anonymous run, `listDocuments("studySession")` and `listDocuments("studyAnswer")` both
  return empty arrays after completion.
- **Header entry.** `await page.goto("/"); await page.getByRole("button", { name: "Study history", exact: true }).click();` Heading `Study history` shows.

## Keep history filters across successive changes

1. In **Study history**, open **Custom range**. Fill **Start date** with `2020-12-31` and **End date** with `2021-01-02`.
2. Click **Apply** and immediately select **Sample Deck** in the **Deck** combobox. Put the two Playwright actions
   together, with no assertion or wait between them.
3. Check that the URL contains both dates in `start` and `end` and the selected deck in `deckId`.
   Reload and verify that both dates and the selected deck remain. **Show daily counts · 3 days** is visible.

## Hide and restore the Back button

1. On an active card front, click **Open card actions**. Verify that the exact **Back button** has `aria-pressed="true"`.
2. Click **Back button** and verify that it has `aria-pressed="false"` and the session stays open.
3. Click **Close card actions**. Verify that **Back to deck list** is absent. Reload the session and check again.
4. Open card actions, click **Back button** again, and close card actions. Verify that **Back to deck list** returns.

## Verify shared options and scheduled reviews

Run these steps after the history checks with the review schedule off.

1. From the deck list, open `Study Sample Deck`. In the `Study options` region, focus the `Maximum cards` slider. Press Home to show
   `All matching cards`, then Right Arrow. Verify `Maximum cards: 1 of 11.` and `Start 1 card`.
2. Enable `Shuffle cards` and `Respect review schedule` in `Study options`. In Playwright, click each checkbox
   via its parent label. Open Settings and reload. Verify that both checkboxes remain checked and `Maximum cards` is `1`.
3. Create a deck with one new card. Open `Study new cards in <deck>` from the deck list and click `Start 1 card`.
   Reveal the answer. With the default ratings, verify that `Swipe right: Good` shows `10 min` and
   `Swipe up: Easy` shows `8 days`.
4. Rate the card Easy. Verify that `Study complete` receives focus and shows `No cards left to study right now.`,
   a date after `Next review:`, and `Back to deck list`.
5. Return to the deck list and open `Study <deck>`. Verify that `Start 0 cards` is disabled and the summary
   shows a date after `Next review:`. Turn off `Respect review schedule` and check that `Start 1 card` is enabled.
6. Before repeating a recipe that assumes defaults, restore `Shuffle cards` to off and `Maximum cards` to `10` in Settings.

## Check scrolling and swipes in Study

Use two decks. Import one card with 100 short lines in its front for the long deck. Use three distinct
one-line cards in the short deck. Use the baseline study options and controls. Keep **View mode** off.

1. Start the long deck at 1280×800. Resize to 390×844 after the session opens. Verify that the first
   line starts below the toolbar and card details.
2. On a touch screen or with Chromium touch emulation, drag up on the front. Verify that the text
   scrolls, the answer stays closed, and **Study progress** remains at `0`. Scroll to the end and
   verify that the last line is visible above the controls.
3. Start the short deck at 1280×800 and then resize to 844×390. Verify that the rating buttons, **Play**,
   **Skip**, and **Show answer** share one row. Swipe up on the first front and down on the next. Verify that
   **Study progress** advances to `1` and then `2`, with a new front after each swipe.

## Gotchas

- Wait for the slider value between ratings; rapid clicks race the save.
- Card order and count follow saved study preferences, which persist across drives in a run.
- `Study complete` ends the session; a second drive must start a new one.
