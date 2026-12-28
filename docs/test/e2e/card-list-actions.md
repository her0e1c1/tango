# Card List Actions E2E テスト仕様書

## 目的

Check card selection, tag filtering, sorting and bulk actions from the card list.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| CARD-LIST-ACTIONS-01 | write | 正常系 | [Restores the selected tag filter and matching cards after reload](#card-list-actions-01) |

<a id="card-list-actions-01"></a>

### CARD-LIST-ACTIONS-01 Restores the selected tag filter and matching cards after reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- a deck with cards carrying different tags

When:

- select the tag to save the filter

Then:

- matching cards appear and the filter is accepted

When:

- reload the deck and open its filters

Then:

- the saved selection still limits the card list
