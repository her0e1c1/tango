# Settings E2E テスト仕様書

## 目的

Check preference changes across navigation and reloads.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| SETTINGS-01 | write | 正常系 | [Dark mode is auto-saved across reload](#settings-01) |
| SETTINGS-04 | write | 正常系 | [Explicit Japanese language is auto-saved across reload](#settings-04) |
| SETTINGS-07 | read | 正常系 | [Saved dark mode applies before the app script loads](#settings-07) |
| SETTINGS-06 | read | 異常系 | [Recovers current defaults from invalid persisted preferences](#settings-06) |
| SETTINGS-08 | write | 正常系 | [Browser theme color follows the Tango theme instead of the system theme](#settings-08) |

<a id="settings-01"></a>

### SETTINGS-01 Dark mode is auto-saved across reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- Dark mode matches the saved appearance preference

When:

- Toggle dark mode

Then:

- The changed appearance preference saves automatically

When:

- Reload settings

Then:

- The checkbox and page theme restore the saved mode

<a id="settings-04"></a>

### SETTINGS-04 Explicit Japanese language is auto-saved across reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- Settings initially use English

When:

- Choose explicit Japanese

Then:

- The interface and saved language switch to Japanese

When:

- Reload settings

Then:

- Japanese remains the saved interface language

When:

- Return to the deck list

Then:

- The deck list is translated

When:

- Open the Add menu

Then:

- Deck creation is translated

<a id="settings-07"></a>

### SETTINGS-07 Saved dark mode applies before the app script loads

カテゴリ: `read`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- Dark mode is saved and app scripts cannot load

When:

- Open the app

Then:

- The page uses the dark theme

<a id="settings-06"></a>

### SETTINGS-06 Recovers current defaults from invalid persisted preferences

カテゴリ: `read`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- Settings contain an invalid persisted preferences value

When:

- Reload settings

Then:

- Current defaults recover the preferences screen

<a id="settings-08"></a>

### SETTINGS-08 Browser theme color follows the Tango theme instead of the system theme

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- Tango and the system use their light themes

When:

- Switch Tango to dark mode

Then:

- The browser theme color is dark

When:

- Reload settings

Then:

- The browser theme color is still dark

When:

- The system becomes dark and Tango returns to light mode

Then:

- The browser theme color is light
