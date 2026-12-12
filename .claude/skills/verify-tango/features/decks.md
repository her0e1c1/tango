# Decks

A deck groups flashcards. From the deck list, users can manage decks and browse their cards.

## Sub-features

- `deck-create` creates an empty deck and opens it.
- `deck-add-cards` opens the new card form from an empty deck on the deck list.
- `deck-edit` saves a new name or display format.
- `deck-delete` removes a deck after confirmation.
- `deck-view` browses cards in a deck without starting a study session.

## How to get to it (user POV)

- Create: `Add` then `Create deck` on the deck list, or open `/deck/new`.
- Add a card to an empty deck: `Add cards` on its row in the deck list.
- Edit and delete: `Open actions for <deck>` on the deck list, then `Edit` or `Delete`.
- Browse cards: `Open actions for <deck>` on the deck list, then `View`.

## Driving it with Playwright

Preconditions: baseline. Define ``const name = `Verify ${Date.now()}`;`` and `const renamed = name + " renamed";`.

- **Create.** `await page.goto("/"); await page.getByRole("button", { name: "Add", exact: true }).click(); await page.getByRole("menuitem", { name: "Create deck" }).click(); await page.getByRole("textbox", { name: "Deck name", exact: true }).fill(name); await page.getByRole("button", { name: "Create deck", exact: true }).click();` A status reads ``Created deck “${name}”.``, the URL is `/deck/<id>`, and `0 cards` shows.
- **Persist.** `await page.goto("/"); await page.reload();` Exactly one button `Open cards in ${name}` exists.
- **Side effect.** After the reload, check `(await listDocuments("deck")).filter((d) => d.fields.name?.stringValue === name)`.
  The result is empty while anonymous and has one item when signed in.
- **Direct entry.** `await page.goto("/deck/new");` The `Deck name` textbox is shown.
- **Add cards from the deck list.** Return to `/` while the deck is empty. Click the exact button
  `Add cards to ${name}`. Verify that the URL ends in `/card/new`, the form shows `Add a card to ${name}.`, and the
  `Front text` textbox is visible.
- **Edit.** `` await page.goto("/"); await page.getByRole("button", { name: `Open actions for ${name}` }).click(); await page.getByRole("menuitem", { name: "Edit" }).click(); await page.getByRole("textbox", { name: "Deck name", exact: true }).fill(renamed); await page.getByRole("combobox", { name: "Display format" }).selectOption("typescript"); await page.getByRole("button", { name: "Save changes" }).click(); `` A status reads ``Updated deck “${renamed}”.``.
- **Persist edit.** `` await page.goto("/"); await page.reload(); await page.getByRole("button", { name: `Open actions for ${renamed}` }).click(); await page.getByRole("menuitem", { name: "Edit" }).click(); `` The `Deck name` textbox holds `renamed` and the `Display format` combobox holds `typescript`.
- **Delete.** `` await page.goto("/"); await page.getByRole("button", { name: `Open actions for ${renamed}` }).click(); await page.getByRole("menuitem", { name: "Delete" }).click(); await page.getByRole("alertdialog", { name: "Delete deck?" }).getByRole("button", { name: "Delete deck" }).click(); `` A status reads ``Deleted deck “${renamed}”.``; after reload the deck is gone.

## Save with the keyboard

Press Ctrl+Enter or Cmd+Enter from a focused field to submit either form. For example,
`await page.getByRole("textbox", { name: "Deck name", exact: true }).press("ControlOrMeta+Enter");`
Verify the same status and persistence as with the save button.

## Gotchas

- Reload immediately after the `Deleted deck` status; this guards anonymous deletes against being reported before they
  are stored. Do not add a wait.
- Toasts dismiss themselves. Assert them right after the action.
- `Sample Deck` appears on a fresh profile, so the list is never empty at baseline.
- Signing in syncs the anonymous profile's data, so emulator counts include `Sample Deck`. Filter by name.

## Browse the Sample Deck

Use the default direction. In Settings, enable **Show swipe controls** and **Show playback controls**.

1. On the deck list, open `Open actions for Sample Deck` and select the `View` menu item. The URL ends in `/view`.
2. Click the exact `Card front` button. The `Card answer` region opens and the `Viewing progress` slider stays at `0`.
3. Click the exact `Next card` button while the answer is open. The next `Card front` button appears and the slider advances to `1`.

## Read a long front

Import a deck with one card whose front has 100 short lines. At 390×844, open **View** from the deck list
with **View mode** off. Verify that the first line starts below the toolbar and card details.
Scroll the card to the end and verify that the last line is visible above the playback controls.
