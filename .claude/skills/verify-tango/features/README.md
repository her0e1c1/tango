# Tango verification map

The maintained source for verifying Tango's user-facing behavior. Read it before driving the app, then use the matching
feature file as the recipe. Behavior contracts and their case IDs live in `docs/test/e2e/`.

## Baseline preconditions

- An instance launched by `control.sh launch` for which `control.sh doctor` prints `OK`.
- A fresh run: anonymous, English, and one bootstrapped `Sample Deck` with the cards from `sample/build/output.json`.
- Never drive an instance this verification run did not start.

## Driving conventions

- Snippets are bodies for the `drive.mjs` scenario shown in `../SKILL.md`; wrap each user action in `step`.
- Prefer roles and accessible names over CSS selectors or DOM position.
- Give every created item a unique name.

## Proof and skip reporting

- Record the feature ID and the entry point used with every artifact.
- Anonymous mutation proof includes a reload and an empty `listDocuments` match; signed-in proof includes the document.
- Report an unreachable path with the attempted command and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Features

- [Decks](./decks.md): create, edit, and delete from the deck list.
- [Cards](./cards.md): add, edit, and delete cards in a deck.
- [Study session](./study-session.md): start, rate, leave, continue, and review history.
- [Deck import](./deck-import.md): CSV and sample import with preview.
- [Settings](./settings.md): appearance and study preferences kept in the browser.

Not yet mapped: account (only sign-in is in `../SKILL.md`), card view and memory state, card list search, sort and
filters, card tags, offline persistence, deck download.
