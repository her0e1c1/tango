# Deck Import E2E テスト仕様書

## 目的

Check CSV and example imports, previews, failures, retries and the availability of saved cards.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| DECK-IMPORT-03 | batch | 正常系 | [A remote CSV import survives reload](#deck-import-03) |
| DECK-IMPORT-04 | batch | 正常系 | [A local-only CSV import survives reload and can be studied](#deck-import-04) |
| DECK-IMPORT-07 | batch | 正常系 | [Sample Deck is initialized once](#deck-import-07) |
| DECK-IMPORT-08 | batch | 正常系 | [A local Sample deck preserves every card and can be studied after reload](#deck-import-08) |
| DECK-IMPORT-09 | batch | 正常系 | [A linked account syncs every Sample deck card without duplicates](#deck-import-09) |
| DECK-IMPORT-10 | batch | 正常系 | [A fresh anonymous session keeps the imported Sample deck local](#deck-import-10) |
| DECK-IMPORT-21 | batch | 正常系 | [Keeps every example Deck and its Cards in the anonymous browser after reload](#deck-import-21) |
| DECK-IMPORT-05 | batch | 異常系 | [A rejected queued import rolls back without automatic replay](#deck-import-05) |

<a id="deck-import-03"></a>

### DECK-IMPORT-03 A remote CSV import survives reload

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- A linked account with a valid CSV ready to import

When:

- Select the CSV file

Then:

- Two valid cards are previewed

When:

- Confirm the remote CSV import

Then:

- One saved deck opens with both cards and success feedback

When:

- Reload the imported deck

Then:

- Both cards remain associated with the imported deck

<a id="deck-import-04"></a>

### DECK-IMPORT-04 A local-only CSV import survives reload and can be studied

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous import page with a UTF-8 CSV ready

When:

- Select the valid UTF-8 CSV

Then:

- Unicode card text is previewed correctly

When:

- Confirm the local CSV import

Then:

- The new deck's card list opens with import success feedback

When:

- Return to the deck list and reload

Then:

- One local deck retains every imported field without remote writes

When:

- Start studying the imported deck

Then:

- An imported card is available for study

<a id="deck-import-07"></a>

### DECK-IMPORT-07 Sample Deck is initialized once

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`sample-bootstrap`](./fixture/sample-bootstrap.yaml)
- Sample Deck initialization is enabled with its initial cards loaded

When:

- Reload the initialized Sample Deck

Then:

- The same cards and contents are restored without reinitialization

<a id="deck-import-08"></a>

### DECK-IMPORT-08 A local Sample deck preserves every card and can be studied after reload

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous session with a Sample deck preview

When:

- Leave the preview and open it again

Then:

- Leaving the preview creates no deck

When:

- Preview the Sample deck again

Then:

- Previewing creates no remote data

When:

- Confirm the Sample deck import

Then:

- The imported deck's card list opens with success feedback

When:

- Reload the imported deck

Then:

- Every imported card is restored locally without a remote duplicate

When:

- Start studying the imported deck and reveal its answer

Then:

- The imported answer can be studied

<a id="deck-import-09"></a>

### DECK-IMPORT-09 A linked account syncs every Sample deck card without duplicates

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- A linked account ready to import the Sample deck

When:

- Preview and confirm the Sample deck import

Then:

- The linked import finishes on the imported deck's card list with success feedback

When:

- Reload the imported deck

Then:

- All Sample deck fields sync once without duplicate cards

<a id="deck-import-10"></a>

### DECK-IMPORT-10 A fresh anonymous session keeps the imported Sample deck local

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- A fresh browser without an authenticated account

When:

- Preview and confirm the Sample deck import

Then:

- The imported deck's card list opens with success feedback

When:

- Open the account screen

Then:

- The account is anonymous and every imported card stays local

When:

- Return to the deck list

Then:

- The deck list opens

When:

- Reload and open the imported deck

Then:

- All imported cards survive reload

<a id="deck-import-21"></a>

### DECK-IMPORT-21 Keeps every example Deck and its Cards in the anonymous browser after reload

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous browser has none of the example Decks

| Example label | Deck | Expected cards |
| --- | --- | --- |
| Basic | basic-sample.csv | 3 |
| Math | math-sample.csv | 2 |
| Markdown | markdown-sample.csv | 2 |
| Sample deck | deck-sample.csv | Every sample card |

When:

- Preview and import the `{label}` example

Then:

- The `{label}` Deck survives reload with unique card keys, both sides populated and no cloud writes

<a id="deck-import-05"></a>

### DECK-IMPORT-05 A rejected queued import rolls back without automatic replay

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- A linked account with a valid import preview and write failure prepared

When:

- Confirm the import with the queued card write rejected

Then:

- Permission feedback is shown and importing remains available

When:

- Remove the injected fault

Then:

- No card was saved while the deck remains

When:

- Reload the import page

Then:

- The rejected card write is not replayed
