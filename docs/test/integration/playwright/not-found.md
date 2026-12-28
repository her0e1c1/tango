# Not Found Playwright Integration テスト仕様書

## 目的

Check the explanation and available routes when a page cannot be found. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-NOT-FOUND-01 | render | 異常系 | [Unknown route is explained](#playwright-not-found-01) |
| PLAYWRIGHT-NOT-FOUND-02 | interaction | 異常系 | [Unknown route can return to a usable Deck list](#playwright-not-found-02) |

<a id="playwright-not-found-01"></a>

### PLAYWRIGHT-NOT-FOUND-01 Unknown route is explained

カテゴリ: `render`

区分: 異常系

Given:

- an unknown application route

When:

- Display the not found view.

Then:

- recovery is available

<a id="playwright-not-found-02"></a>

### PLAYWRIGHT-NOT-FOUND-02 Unknown route can return to a usable Deck list

カテゴリ: `interaction`

区分: 異常系

Given:

- an unknown application route

When:

- Go home is selected

Then:

- Deck list and study action are usable
