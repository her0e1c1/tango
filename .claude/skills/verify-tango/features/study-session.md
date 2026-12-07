# Study session

Users study a deck's cards, rate each one, can leave and continue, and review their history.

## Sub-features

- `study-start` starts a session from the study settings.
- `study-rate` rates the current card and advances.
- `study-continue` leaves and resumes at the same card.
- `study-history` shows starts and completions.

## How to get to it (user POV)

- Start: `Study <deck>` on the deck list.
- Continue: `Continue <deck>` on the deck list.
- History: `Study history` in the header.

## Driving it with Playwright

Preconditions: baseline with the 11-card `Sample Deck`, no session in progress. The default maximum is 10 cards.

- **Start.** `await page.goto("/"); await page.getByRole("button", { name: "Study Sample Deck" }).click(); await page.getByRole("button", { name: /^Start \d+ cards?$/ }).click();` The slider `Study progress` has value `0`.
- **Reveal.** Click `page.locator("#frontText")`. The `Study answer` region opens. With the default controls, the
  exact `Swipe right: Good` and `Play` buttons remain visible below the answer. The slider stays at `0`.
- **Rate.** Click the exact `Swipe right: Good` button while the answer is open. The slider advances to `1` and the
  next card front appears.
- **Leave.** `await page.getByRole("button", { name: "Open card actions" }).click(); await page.getByRole("button", { name: "Back to deck list" }).click();` `Continue Sample Deck` shows.
- **Continue.** `await page.reload(); await page.getByRole("button", { name: "Continue Sample Deck" }).click();` The slider value is still `1`.
- **Finish.** Click `Swipe right: Good` once per remaining card. Wait for the slider to advance after each rating until
  the last card. After rating the last card, wait for the `Study complete` heading.
- **History.** `await page.goto("/study-history");` Heading `Study history` shows and region `Recent sessions` lists `Sample Deck` as `Completed`.
- **History counts.** `await page.getByText("Show daily counts · 30 days").click();` The first body row has cells `1` and `1` for one start and one completion on a fresh run.
  The header is row 0, so use `page.getByRole("row").nth(1)` for the first body row.
- **Side effect.** In a fresh anonymous run, `listDocuments("studySession")` and `listDocuments("studyAnswer")` both
  return empty arrays after completion.
- **Header entry.** `await page.goto("/"); await page.getByRole("button", { name: "Study history", exact: true }).click();` Heading `Study history` shows.

## Gotchas

- Wait for the slider value between ratings; rapid clicks race the save.
- Card order and count follow saved study preferences, which persist across drives in a run.
- `Study complete` ends the session; a second drive must start a new one.
