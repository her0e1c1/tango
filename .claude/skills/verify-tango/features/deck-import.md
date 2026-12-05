# Deck import

Users import a CSV file or a bundled example, review it, then add it as a deck.

## Sub-features

- `import-csv` previews and imports a CSV file.
- `import-sample` previews and imports the sample deck.

## How to get to it (user POV)

- `Import decks` in the header, `Add` then `Import decks` on the deck list, or open `/import`.

## Driving it with Playwright

Preconditions: baseline. Define ``const file = `verify-${Date.now()}.csv`;``. Run the sample example once per fresh profile.

- **Select CSV.** `await page.goto("/import"); await page.getByLabel("Upload a csv file").setInputFiles({ name: file, mimeType: "text/csv", buffer: Buffer.from('"front one","back one","","key-1"\n"front two","back two","","key-2"') });` Heading `Review import` and `2 valid` show.
- **Confirm.** `await page.getByRole("button", { name: /^Add \d+ cards?$/ }).click();` A status reads `Imported 2 cards.` and the URL is `/`.
- **Persist.** `` await page.reload(); await page.getByRole("button", { name: `Open cards in ${file}` }).click(); `` `front one` and `front two` are listed.
- **Sample.** `await page.goto("/import"); await page.getByRole("button", { name: "Sample deck", exact: true }).click(); await page.getByRole("button", { name: "Try this example", exact: true }).click();` Heading `Review import` shows with a valid count.
- **Confirm sample.** `await page.getByRole("button", { name: /^Add \d+ cards?$/ }).click();` A status starting `Imported` shows.
- **Persist sample.** `await page.reload();` `Open cards in deck-sample.csv` shows.
- **Side effect.** After reload in an anonymous run, check for the imported deck name in the Firestore `deck` collection.
  Neither the uploaded filename nor `deck-sample.csv` should appear. For the CSV, also check that neither front text
  appears in the `card` collection.
- **Header entry.** `await page.goto("/"); await page.locator("header").getByRole("button", { name: "Import decks", exact: true }).click();` The URL is `/import`.
- **Menu entry.** `await page.goto("/"); await page.getByRole("button", { name: "Add", exact: true }).click(); await page.getByRole("menuitem", { name: "Import decks" }).click();` The URL is `/import`.

## Gotchas

- CSV columns are front text, back text, tags, unique key, with no header row.
- Previewing writes nothing; only confirming creates a deck.
