# Preference Store Unit テスト仕様書

## 目的

Check initial settings, isolated updates, validation and restoration of older saved settings. [PLAYWRIGHT-STUDY-SESSION-15](../../integration/playwright/study-session.md#playwright-study-session-15) [SETTINGS-06](../../e2e/settings.md#settings-06) [PLAYWRIGHT-DECK-VIEW-22](../../integration/playwright/deck-view.md#playwright-deck-view-22) [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-STORE-PREF-01 | initial | 正常系 | [Provides standard preferences without saved settings](#unit-store-pref-01) |
| UNIT-STORE-PREF-02 | state-change | 正常系 | [Updates individual preferences while preserving unspecified settings](#unit-store-pref-02) |
| UNIT-STORE-PREF-03 | state-change | 正常系 | [Toggle the selected setting](#unit-store-pref-03) |
| UNIT-STORE-PREF-04 | persistence | 正常系 | [Restores saved preferences in fresh memory](#unit-store-pref-04) |
| UNIT-STORE-PREF-05 | validation | 正常系 / 異常系 | [Validates study limits without discarding valid changes](#unit-store-pref-05) |
| UNIT-STORE-PREF-06 | persistence | 正常系 / 異常系 | [Repairs malformed fields without losing valid saved settings](#unit-store-pref-06) |
| UNIT-STORE-PREF-07 | compatibility | 正常系 | [Migrate legacy swipe defaults and retain custom choices](#unit-store-pref-07) |
| UNIT-STORE-PREF-08 | persistence | 異常系 | [Ignore unreadable or incompatible saved preferences](#unit-store-pref-08) |
| UNIT-STORE-PREF-09 | persistence | 正常系 | [Keeps a setting that another tab saved when this tab saves another one](#unit-store-pref-09) |

<a id="unit-store-pref-01"></a>

### UNIT-STORE-PREF-01 Provides standard preferences without saved settings

カテゴリ: `initial`

区分: 正常系

Given:

- The preferences store starts with fresh browser storage.
- No saved settings exist.

When:

- Open preferences.

Then:

- All settings have their standard values.

<a id="unit-store-pref-02"></a>

### UNIT-STORE-PREF-02 Updates individual preferences while preserving unspecified settings

カテゴリ: `state-change`

区分: 正常系

Given:

- The preferences store starts with fresh browser storage.
- Each row starts with changed preferences, including settings outside the partial update.

| Setting | Change |
| --- | --- |
| Language | system, en or ja |
| Appearance | Disable swipe feedback |
| Study | Limit to 20 |
| Controls | Hide edit link |
| Sample deck | Enable loading |

When:

- Apply the row's partial update.

Then:

- Only the specified settings change. Unspecified settings retain their previous values.

<a id="unit-store-pref-03"></a>

### UNIT-STORE-PREF-03 Toggle the selected setting

カテゴリ: `state-change`

区分: 正常系

Given:

- The preferences store starts with fresh browser storage.
- View mode and each display control start both enabled and disabled in separate rows.
- Controls include view mode visibility, back, edit, help, skip, swipe buttons, playback and card details.

When:

- Toggle the selected setting.

Then:

- The selected setting is inverted and every other preference keeps its value.

Given:

- The preferences store starts with fresh browser storage.
- Dark mode starts enabled or disabled and other settings have non-default values.

When:

- Set dark mode to the opposite value.

Then:

- Only dark mode changes.

<a id="unit-store-pref-04"></a>

### UNIT-STORE-PREF-04 Restores saved preferences in fresh memory

カテゴリ: `persistence`

区分: 正常系

Given:

- The preferences store starts with fresh browser storage.
- Save preferences with system, English or Japanese language and toggled controls, and confirm saved data exists.

When:

- Restart with fresh memory using only the saved preferences.

Then:

- The restored settings match their values before the restart.

<a id="unit-store-pref-05"></a>

### UNIT-STORE-PREF-05 Validates study limits without discarding valid changes

カテゴリ: `validation`

区分: 正常系 / 異常系

Given:

- The preferences store starts with fresh browser storage.
- The study limit, interval and theme have non-default values.

| Setting | Valid | Invalid | Default |
| --- | --- | --- | --- |
| Card limit | 0, 100 | -1, 101, 1.5 | 10 |
| Interval | 0, 60, 0.5 | -1, 61 | 60 |

When:

- Set the language to Japanese together with the card limit in this row.

Then:

- Only an invalid number falls back to its default.

Given:

- The preferences store starts with fresh browser storage.
- The study limit, interval and theme have non-default values.

When:

- Set the language to Japanese together with the card interval in this row.

Then:

- Only an invalid number falls back to its default.

<a id="unit-store-pref-06"></a>

### UNIT-STORE-PREF-06 Repairs malformed fields without losing valid saved settings

カテゴリ: `persistence`

区分: 正常系 / 異常系

Given:

- The preferences store starts with fresh browser storage.
- The saved version-1 preferences contain this row's extra, missing or invalid fields.

| Persisted settings | Restored settings |
| --- | --- |
| Retired appearance and study fields | Keep only supported fields |
| Missing language, view, help, edit, skip and answer overlays | Default each missing setting |
| Limit 101 | Limit 10 |
| Unsupported language | System |
| Empty language | System |
| Missing appearance | Dark mode and swipe feedback off, hide answer on card change on |

When:

- Restart with the saved preferences.

Then:

- Only supported settings remain, with all valid values preserved.

<a id="unit-store-pref-07"></a>

### UNIT-STORE-PREF-07 Migrate legacy swipe defaults and retain custom choices

カテゴリ: `compatibility`

区分: 正常系

Given:

- The preferences store starts with fresh browser storage.
- Versioned preferences include a saved direction mapping.

| Saved up / down / left / right | Restored up / down / left / right |
| --- | --- |
| GoToNextCardMastered / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | RateEasy / RateHard / RateAgain / RateGood |
| GoBack / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | GoBack / RateHard / RateAgain / GoToNextCard |
| RateHard / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | RateHard / RateHard / RateAgain / GoToNextCard |
| RateGood / RateAgain / RateEasy / RateHard | RateGood / RateAgain / RateEasy / RateHard |

When:

- Migrate legacy swipe defaults and retain custom choices.

Then:

- Supported custom choices survive and legacy defaults migrate to the four current grades.

Given:

- The preferences store starts with fresh browser storage.
- Versioned preferences include a saved direction mapping.

When:

- Migrate legacy swipe defaults and retain custom choices.

Then:

- Supported custom choices survive and legacy defaults migrate to the four current grades.

<a id="unit-store-pref-08"></a>

### UNIT-STORE-PREF-08 Ignore unreadable or incompatible saved preferences

カテゴリ: `persistence`

区分: 異常系

Given:

- The preferences store starts with fresh browser storage.
- Stored settings are unreadable.

When:

- Open preferences.

Then:

- Standard settings are available.

<a id="unit-store-pref-09"></a>

### UNIT-STORE-PREF-09 Keeps a setting that another tab saved when this tab saves another one

カテゴリ: `persistence`

区分: 正常系

Given:

- The preferences store starts with fresh browser storage.
- This tab has read the settings before another tab limits study to 20 Cards.

When:

- This tab switches to dark mode.

Then:

- The saved settings hold both changes.
