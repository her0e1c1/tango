# Navigation E2E テスト仕様書

## 目的

Check navigation, deep links, shortcuts, history and recovery from invalid routes.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| NAVIGATION-04 | read | 異常系 | [Recovers after an unhandled browser error without clearing saved preferences](#navigation-04) |
| NAVIGATION-05 | read | 異常系 | [Corrupt PWA cache shows manual recovery guidance without deleting data](#navigation-05) |
| NAVIGATION-03 | write | 異常系 | [Generic recovery offers only reload and preserves anonymous data](#navigation-03) |
| NAVIGATION-22 | batch | 異常系 | [Clears anonymous local data after storage initialization fails](#navigation-22) |

<a id="navigation-04"></a>

### NAVIGATION-04 Recovers after an unhandled browser error without clearing saved preferences

カテゴリ: `read`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- the full application is running with saved preferences

When:

- an unhandled browser error interrupts the application

Then:

- recovery offers Reload and preserves the saved preferences

When:

- choose Reload

Then:

- Settings becomes usable again

<a id="navigation-05"></a>

### NAVIGATION-05 Corrupt PWA cache shows manual recovery guidance without deleting data

カテゴリ: `read`

区分: 異常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A remote deck with saved data and a corrupted cached startup asset

When:

- Reload the corrupted application from its service worker

Then:

- Startup recovery replaces the deck list

When:

- Choose Reload while the corrupt cached asset remains

Then:

- Manual recovery guidance preserves cached assets and saved user data

<a id="navigation-03"></a>

### NAVIGATION-03 Generic recovery offers only reload and preserves anonymous data

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous account with saved cards and recovery URL context

When:

- Trigger a render failure after selecting Japanese

Then:

- Localized recovery offers reload and explains anonymous-data risk

When:

- Choose Reload on the recovery screen

Then:

- Settings and both storage markers survive with the same URL

When:

- Open the account screen

Then:

- The same anonymous identity remains

When:

- Open the anonymous deck

Then:

- Its saved card remains available

<a id="navigation-22"></a>

### NAVIGATION-22 Clears anonymous local data after storage initialization fails

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous account with saved study data and recovery URL context

When:

- Select Japanese, prepare storage markers and trigger a storage initialization failure

Then:

- Localized recovery offers local-data clearing

When:

- Remove the injected storage fault

Then:

- Anonymous-data loss guidance remains visible

When:

- Choose Clear local data and reload

Then:

- Storage and preferences reset while URL, service worker and cached assets remain

When:

- Open the account screen after recovery

Then:

- A new anonymous identity replaces the previous account

When:

- Return to the deck list

Then:

- The previous local deck is absent

When:

- Reload the recovered deck list

Then:

- The fresh deck list remains usable without the old data
