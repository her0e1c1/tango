# Deck List E2E テスト仕様書

## 目的

Check opening the deck list and choosing a deck or its actions.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| DECK-LIST-13 | write | 正常系 | [Continues the existing session without changing learning data](#deck-list-13) |

<a id="deck-list-13"></a>

### DECK-LIST-13 Continues the existing session without changing learning data

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- An existing session paused at its saved card on the deck list

When:

- Continue studying the deck

Then:

- The same session and card resume without adding answers or changing content
