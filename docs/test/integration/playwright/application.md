# Application Playwright Integration テスト仕様書

## 目的

Check startup, language selection, recovery actions and data loss warnings at the application boundary. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-APPLICATION-01 | interaction | 異常系 | [Report the original error in the current language](#playwright-application-01) |
| PLAYWRIGHT-APPLICATION-02 | interaction | 異常系 | [Retain the first unexpected error and one recovery action](#playwright-application-02) |
| PLAYWRIGHT-APPLICATION-03 | interaction | 異常系 | [Explain manual cleanup and data loss after startup failure](#playwright-application-03) |
| PLAYWRIGHT-APPLICATION-04 | interaction | 異常系 | [Local data reset and startup: ready](#playwright-application-04) |
| PLAYWRIGHT-APPLICATION-05 | render | 異常系 | [Show startup recovery in English before saved language is available](#playwright-application-05) |
| PLAYWRIGHT-APPLICATION-06 | interaction | 異常系 | [Keep handled failures local to the affected operation](#playwright-application-06) |
| PLAYWRIGHT-APPLICATION-07 | interaction | 異常系 | [Local data reset and startup: deletion failure](#playwright-application-07) |
| PLAYWRIGHT-APPLICATION-08 | interaction | 異常系 | [Local data reset and startup: loading failure](#playwright-application-08) |
| PLAYWRIGHT-APPLICATION-09 | interaction | 異常系 | [Describe initial authentication failure in the current language](#playwright-application-09) |
| PLAYWRIGHT-APPLICATION-10 | interaction | 異常系 | [The reason on the recovery screen can be selected for copying](#playwright-application-10) |
| PLAYWRIGHT-APPLICATION-11 | interaction | 異常系 | [Explain how to start when the browser blocks site data](#playwright-application-11) |
| PLAYWRIGHT-APPLICATION-72 | interaction | 異常系 | [Ask to check the connection when startup cannot reach the server](#playwright-application-72) |
| PLAYWRIGHT-APPLICATION-71 | interaction | 正常系 / 異常系 | [IDs, the version and import review text can be selected for copying](#playwright-application-71) |
| PLAYWRIGHT-APPLICATION-73 | interaction | 異常系 | [Ask to free up space when the browser storage is full at startup](#playwright-application-73) |

<a id="playwright-application-01"></a>

### PLAYWRIGHT-APPLICATION-01 Report the original error in the current language

カテゴリ: `interaction`

区分: 異常系

Given:

- Japanese recovery after a render failure
- Japanese recovery after a route failure
- Japanese recovery after a authentication failure
- Settings is open in Japanese

When:

- a temporary failure interrupts the page

Then:

- the Japanese recovery screen retains the reason and offers only Reload

When:

- the user reloads

Then:

- the same URL and saved settings are retained

<a id="playwright-application-02"></a>

### PLAYWRIGHT-APPLICATION-02 Retain the first unexpected error and one recovery action

カテゴリ: `interaction`

区分: 異常系

Given:

- handles native unhandled timer without deleting held data
- handles native unhandled promise without deleting held data
- handles native unhandled string without deleting held data
- handles native unhandled null without deleting held data
- handles native unhandled undefined without deleting held data
- real application data and Settings inside the production error boundary

When:

- the browser receives the source failure

Then:

- recovery retains data and exactly the deliberate browser diagnostic

When:

- another error arrives during recovery

Then:

- the original diagnostic and the single recovery action remain

When:

- Reload is chosen

Then:

- the prepared application becomes usable again with its preferences

<a id="playwright-application-03"></a>

### PLAYWRIGHT-APPLICATION-03 Explain manual cleanup and data loss after startup failure

カテゴリ: `interaction`

区分: 異常系

Given:

- startup failures offer English recovery before preferences load in en-US
- startup failures offer English recovery before preferences load in ja-JP
- application loading fails before saved preferences are available

When:

- the application starts
- on the retry attempt, reload is selected

Then:

- the initial and retry failures explain manual deletion and data loss in English without changing saved data

<a id="playwright-application-04"></a>

### PLAYWRIGHT-APPLICATION-04 Local data reset and startup: ready

カテゴリ: `interaction`

区分: 異常系

Given:

- storage initialization failed and recovery warns about losing unsynced and anonymous data

When:

- clear local data is selected

Then:

- only the startup status is available during deletion

When:

- the deletion response arrives

Then:

- the startup status remains while the application loads

When:

- application loading completes

Then:

- successful application loading restores Account after authentication

<a id="playwright-application-05"></a>

### PLAYWRIGHT-APPLICATION-05 Show startup recovery in English before saved language is available

カテゴリ: `render`

区分: 異常系

Given:

- startup failures offer English recovery before preferences load in en-US
- startup failures offer English recovery before preferences load in ja-JP
- application loading fails before saved preferences are available

When:

- the application starts
- on the retry attempt, reload is selected

Then:

- the initial and retry failures explain manual deletion and data loss in English without changing saved data

<a id="playwright-application-06"></a>

### PLAYWRIGHT-APPLICATION-06 Keep handled failures local to the affected operation

カテゴリ: `interaction`

区分: 異常系

Given:

- ignores a resource-style error event and a handled promise rejection
- Settings inside the real application error boundary

When:

- the source resource-style event and handled rejection are delivered

Then:

- Settings remains usable and held data remains unchanged

Given:

- a handled sign-in failure stays on Account
- Account can report a sign-in error

When:

- sign-in is declined

Then:

- local feedback and a retry remain available

<a id="playwright-application-07"></a>

### PLAYWRIGHT-APPLICATION-07 Local data reset and startup: deletion failure

カテゴリ: `interaction`

区分: 異常系

Given:

- storage initialization failed and recovery warns about losing unsynced and anonymous data

When:

- clear local data is selected

Then:

- only the startup status is available during deletion

When:

- the deletion response arrives

Then:

- closing other tabs and retrying is offered without starting the application

<a id="playwright-application-08"></a>

### PLAYWRIGHT-APPLICATION-08 Local data reset and startup: loading failure

カテゴリ: `interaction`

区分: 異常系

Given:

- storage initialization failed and recovery warns about losing unsynced and anonymous data

When:

- clear local data is selected

Then:

- only the startup status is available during deletion

When:

- the deletion response arrives

Then:

- the startup status remains while the application loads

When:

- application loading completes

Then:

- failed application loading returns to recovery with its original reason

<a id="playwright-application-09"></a>

### PLAYWRIGHT-APPLICATION-09 Describe initial authentication failure in the current language

カテゴリ: `interaction`

区分: 異常系

Given:

- initial authentication failure uses the selected language ja
- initial authentication failure uses the selected language en
- the Account route is waiting for its first identity

When:

- anonymous sign-in fails

Then:

- one localized explanation and the original reason appear before Account loads

When:

- on the retry attempt, reload is selected

Then:

- the Account route restarts without duplicate recovery controls

<a id="playwright-application-10"></a>

### PLAYWRIGHT-APPLICATION-10 The reason on the recovery screen can be selected for copying

カテゴリ: `interaction`

区分: 異常系

Given:

- an authentication failure interrupted Settings

When:

- the explanation is triple-clicked

Then:

- the selection holds the reason

When:

- the selection is cleared and everything is selected

Then:

- the selection holds the reason again

<a id="playwright-application-11"></a>

### PLAYWRIGHT-APPLICATION-11 Explain how to start when the browser blocks site data

カテゴリ: `interaction`

区分: 異常系

Given:

- blocked site data asks to allow saving in en-US
- blocked site data asks to allow saving in ja-JP
- the browser does not allow this site to save data

When:

- the application starts

Then:

- recovery asks to allow saving and reload in the browser's language, without suggesting deletion or showing the browser's message

When:

- saving is allowed and reload is selected

Then:

- the application starts as usual

<a id="playwright-application-72"></a>

### PLAYWRIGHT-APPLICATION-72 Ask to check the connection when startup cannot reach the server

カテゴリ: `interaction`

区分: 異常系

Given:

- a failed connection at startup asks to check it in ja
- a failed connection at startup asks to check it in en
- the Account route is waiting for its first identity

When:

- anonymous sign-in cannot reach the server

Then:

- one localized explanation asks to check the connection and reload, without suggesting deletion or showing the original error

When:

- the connection returns and reload is selected

Then:

- the Account route starts again

<a id="playwright-application-71"></a>

### PLAYWRIGHT-APPLICATION-71 IDs, the version and import review text can be selected for copying

カテゴリ: `interaction`

区分: 正常系 / 異常系

Given:

- text to copy can be selected on Account
- text to copy can be selected on Card editing
- text to copy can be selected on Deck editing
- text to copy can be selected on Settings
- text to copy can be selected on Import preview
- text to copy can be selected on Import of an unreadable file
- the screen with its collapsed details expanded

| Screen | Selectable text | Unselectable control |
| --- | --- | --- |
| Account | User ID | Sign in with Google |
| Card editing | Unique key and Card ID | Save changes |
| Deck editing | Deck ID | Save changes |
| Settings | Version | Advanced |
| Import preview | Both sides and key of a Card, an expanded long answer, and a CSV diagnostic | Show the full answer |
| Import of an unreadable file | The reason | CSV format |

When:

- a text to copy is triple-clicked

Then:

- the selection holds that text
- the text of a control stays unselectable

<a id="playwright-application-73"></a>

### PLAYWRIGHT-APPLICATION-73 Ask to free up space when the browser storage is full at startup

カテゴリ: `interaction`

区分: 異常系

Given:

- a full browser storage at startup asks to free up space in ja
- a full browser storage at startup asks to free up space in en
- the Account route is waiting for the saved data

When:

- the browser has no space left to save the cards

Then:

- one localized explanation names the browser storage and how to continue, and both recovery actions are offered

When:

- space is freed and reload is selected

Then:

- the Account route starts again without clearing data
