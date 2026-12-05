# Decks

A deck groups flashcards. Users create, rename, change the display format, and delete decks from the deck list.

## Sub-features

- `deck-create` creates an empty deck and opens it.
- `deck-edit` saves a new name or display format.
- `deck-delete` removes a deck after confirmation.

## How to get to it (user POV)

- Create: `Add` then `Create deck` on the deck list, or open `/deck/new`.
- Edit and delete: `Open actions for <deck>` on the deck list, then `Edit` or `Delete`.

## Driving it with Playwright

Preconditions: baseline. Define ``const name = `Verify ${Date.now()}`;`` and `const renamed = name + " renamed";`.

- **Create.** `await page.goto("/"); await page.getByRole("button", { name: "Add", exact: true }).click(); await page.getByRole("menuitem", { name: "Create deck" }).click(); await page.getByRole("textbox", { name: "Name", exact: true }).fill(name); await page.getByRole("button", { name: "Create deck", exact: true }).click();` A status reads ``Created deck “${name}”.``, the URL is `/deck/<id>`, and `0 cards` shows.
- **Persist.** `await page.goto("/"); await page.reload();` Exactly one button `Open cards in ${name}` exists.
- **Side effect.** After the reload, check `(await listDocuments("deck")).filter((d) => d.fields.name?.stringValue === name)`.
  The result is empty while anonymous and has one item when signed in.
- **Direct entry.** `await page.goto("/deck/new");` The `Name` textbox is shown.
- **Edit.** `` await page.goto("/"); await page.getByRole("button", { name: `Open actions for ${name}` }).click(); await page.getByRole("menuitem", { name: "Edit" }).click(); await page.getByRole("textbox", { name: "Name", exact: true }).fill(renamed); await page.getByRole("combobox", { name: "Display format" }).selectOption("typescript"); await page.getByRole("button", { name: "Save changes" }).click(); `` A status reads ``Updated deck “${renamed}”.``.
- **Persist edit.** `` await page.goto("/"); await page.reload(); await page.getByRole("button", { name: `Open actions for ${renamed}` }).click(); await page.getByRole("menuitem", { name: "Edit" }).click(); `` The `Name` textbox holds `renamed` and the `Display format` combobox holds `typescript`.
- **Delete.** `` await page.goto("/"); await page.getByRole("button", { name: `Open actions for ${renamed}` }).click(); await page.getByRole("menuitem", { name: "Delete" }).click(); await page.getByRole("alertdialog", { name: "Delete deck?" }).getByRole("button", { name: "Delete deck" }).click(); `` A status reads ``Deleted deck “${renamed}”.``; after reload the deck is gone.

## Gotchas

- Reload immediately after the `Deleted deck` status; this guards anonymous deletes against being reported before they
  are stored. Do not add a wait.
- Toasts dismiss themselves. Assert them right after the action.
- `Sample Deck` appears on a fresh profile, so the list is never empty at baseline.
- Signing in syncs the anonymous profile's data, so emulator counts include `Sample Deck`. Filter by name.
