# Card View E2E テスト仕様書

## 目的

Check reading both sides of a card and its memory state, including offline access.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| CARD-VIEW-06 | write | 正常系 | [Shows FSRS memory after a rating, reload, and offline navigation](#card-view-06) |

<a id="card-view-06"></a>

### CARD-VIEW-06 Shows FSRS memory after a rating, reload, and offline navigation

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck with unrated cards

When:

- Start study and rate the current card Good

Then:

- Study advances to the other card

When:

- Open the rated card

Then:

- FSRS memory and its timestamp are visible

When:

- Reload the rated card

Then:

- FSRS memory survives reload

When:

- Go offline and open the unrated card from cache

Then:

- The unrated card has no FSRS memory

When:

- Return to the rated card offline

Then:

- Cached FSRS memory remains visible

When:

- Reconnect the browser

Then:

- The same rated card still displays its memory estimate
