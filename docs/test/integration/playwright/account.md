# Account Playwright Integration テスト仕様書

## 目的

Check account identity, authentication outcomes and notifications across changes of account and route. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-ACCOUNT-01 | interaction | 正常系 | [Authentication success and received identity](#playwright-account-01) |
| PLAYWRIGHT-ACCOUNT-02 | interaction | 正常系 | [Authentication success and received identity](#playwright-account-02) |
| PLAYWRIGHT-ACCOUNT-03 | interaction | 正常系 | [Pending authentication is busy and releases on completion](#playwright-account-03) |
| PLAYWRIGHT-ACCOUNT-04 | interaction | 正常系 | [Pending authentication is busy and releases on completion](#playwright-account-04) |
| PLAYWRIGHT-ACCOUNT-05 | render | 正常系 | [Japanese Account retains its profile](#playwright-account-05) |
| PLAYWRIGHT-ACCOUNT-06 | render | 正常系 | [Show the current account type and UID](#playwright-account-06) |
| PLAYWRIGHT-ACCOUNT-07 | interaction | 正常系 | [Concurrent authentication has independent pending state](#playwright-account-07) |
| PLAYWRIGHT-ACCOUNT-08 | interaction | 正常系 | [Changing language preserves profile fields](#playwright-account-08) |
| PLAYWRIGHT-ACCOUNT-09 | interaction | 正常系 | [Home shortcut](#playwright-account-09) |
| PLAYWRIGHT-ACCOUNT-10 | interaction | 異常系 | [Retry a failed authentication attempt](#playwright-account-10) |
| PLAYWRIGHT-ACCOUNT-11 | interaction | 異常系 | [A visible sign-in failure survives leaving Account](#playwright-account-11) |
| PLAYWRIGHT-ACCOUNT-12 | interaction | 異常系 | [Announce authentication failure after leaving Account](#playwright-account-12) |
| PLAYWRIGHT-ACCOUNT-13 | interaction | 正常系 | [Japanese authentication result](#playwright-account-13) |
| PLAYWRIGHT-ACCOUNT-14 | interaction | 正常系 / 異常系 | [Preserve a pending request across navigation](#playwright-account-14) |
| PLAYWRIGHT-ACCOUNT-15 | interaction | 異常系 | [Keep card save and sign-out results independent](#playwright-account-15) |
| PLAYWRIGHT-ACCOUNT-16 | render | 正常系 | [Explain how Google sign-in affects anonymous data](#playwright-account-16) |
| PLAYWRIGHT-ACCOUNT-17 | interaction | 正常系 | [Show Google linking and sign-out identity changes](#playwright-account-17) |
| PLAYWRIGHT-ACCOUNT-18 | interaction | 正常系 | [Pending sign-in uses the language at completion](#playwright-account-18) |
| PLAYWRIGHT-ACCOUNT-19 | interaction | 正常系 | [Retain anonymous data after cancelling sign-in](#playwright-account-19) |
| PLAYWRIGHT-ACCOUNT-20 | interaction | 異常系 | [Keep the original error deadline during sign-in retry](#playwright-account-20) |
| PLAYWRIGHT-ACCOUNT-21 | interaction | 異常系 | [Refused sign-out keeps the linked account editable](#playwright-account-21) |
| PLAYWRIGHT-ACCOUNT-22 | interaction | 正常系 | [Visible notification retains focus and its original deadline across a language change](#playwright-account-22) |
| PLAYWRIGHT-ACCOUNT-24 | interaction | 正常系 | [Block previous data during an account switch](#playwright-account-24) |
| PLAYWRIGHT-ACCOUNT-25 | interaction | 異常系 | [Restore editing only for the current owner after a failed switch](#playwright-account-25) |
| PLAYWRIGHT-ACCOUNT-26 | interaction | 異常系 | [Anonymous data stays usable after auth/internal-error](#playwright-account-26) |
| PLAYWRIGHT-ACCOUNT-27 | interaction | 異常系 | [Explain each sign-in failure and how to retry](#playwright-account-27) |
| PLAYWRIGHT-ACCOUNT-28 | interaction | 正常系 | [Keep the profile and authentication actions visible on narrow screens](#playwright-account-28) |
| PLAYWRIGHT-ACCOUNT-29 | interaction | 正常系 | [Sign-in stays locked until the Google account is shown](#playwright-account-29) |
| PLAYWRIGHT-ACCOUNT-30 | interaction | 異常系 | [Sign-out waits for a connection](#playwright-account-30) |
| PLAYWRIGHT-ACCOUNT-31 | interaction | 正常系 / 異常系 | [Announce a deck save that ends during a refused sign-out](#playwright-account-31) |

<a id="playwright-account-01"></a>

### PLAYWRIGHT-ACCOUNT-01 Authentication success and received identity

カテゴリ: `interaction`

区分: 正常系

Given:

- the account and a successful external operation

When:

- authentication is selected

Then:

- success is announced

When:

- the new identity arrives

Then:

- its opposite operation is available

<a id="playwright-account-02"></a>

### PLAYWRIGHT-ACCOUNT-02 Authentication success and received identity

カテゴリ: `interaction`

区分: 正常系

Given:

- the account and a successful external operation

When:

- authentication is selected

Then:

- success is announced

When:

- the new identity arrives

Then:

- its opposite operation is available

<a id="playwright-account-03"></a>

### PLAYWRIGHT-ACCOUNT-03 Pending authentication is busy and releases on completion

カテゴリ: `interaction`

区分: 正常系

Given:

- a deferred authentication response

When:

- authentication starts

Then:

- the action is disabled and busy

When:

- the response and the new identity arrive

Then:

- the opposite action is available

When:

- a later identity is of the first kind

Then:

- the action is available again

<a id="playwright-account-04"></a>

### PLAYWRIGHT-ACCOUNT-04 Pending authentication is busy and releases on completion

カテゴリ: `interaction`

区分: 正常系

Given:

- a deferred authentication response

When:

- authentication starts

Then:

- the action is disabled and busy

When:

- the response and the new identity arrive

Then:

- the opposite action is available

When:

- a later identity is of the first kind

Then:

- the action is available again

<a id="playwright-account-05"></a>

### PLAYWRIGHT-ACCOUNT-05 Japanese Account retains its profile

カテゴリ: `render`

区分: 正常系

Given:

- Japanese and a linked identity

When:

- Display the account view.

Then:

- the heading and operation are translated

<a id="playwright-account-06"></a>

### PLAYWRIGHT-ACCOUNT-06 Show the current account type and UID

カテゴリ: `render`

区分: 正常系

Given:

- anonymous identity
- linked identity
- the prepared identity

When:

- Display the account view.

Then:

- identity fields and only the relevant operation are displayed

<a id="playwright-account-07"></a>

### PLAYWRIGHT-ACCOUNT-07 Concurrent authentication has independent pending state

カテゴリ: `interaction`

区分: 正常系

Given:

- both responses are deferred

When:

- sign-in starts, linked identity arrives, then sign-out starts

Then:

- sign-in completion leaves sign-out pending

When:

- sign-out completes and a new anonymous identity arrives

Then:

- the new identity can sign in

<a id="playwright-account-08"></a>

### PLAYWRIGHT-ACCOUNT-08 Changing language preserves profile fields

カテゴリ: `interaction`

区分: 正常系

Given:

- the linked English Account

When:

- Japanese is selected

Then:

- only fixed copy is translated

<a id="playwright-account-09"></a>

### PLAYWRIGHT-ACCOUNT-09 Home shortcut

カテゴリ: `interaction`

区分: 正常系

Given:

- the real page

When:

- t is pressed with Ctrl, Meta and Alt

Then:

- the page stays open

When:

- t is pressed

Then:

- Decks is shown

<a id="playwright-account-10"></a>

### PLAYWRIGHT-ACCOUNT-10 Retry a failed authentication attempt

カテゴリ: `interaction`

区分: 異常系

Given:

- failed sign-in can be retried
- failed sign-out can be retried
- failure followed by external success

When:

- authentication fails

Then:

- its failure is visible

When:

- the operation is retried

Then:

- the error is removed and success announced

<a id="playwright-account-11"></a>

### PLAYWRIGHT-ACCOUNT-11 A visible sign-in failure survives leaving Account

カテゴリ: `interaction`

区分: 異常系

Given:

- failed sign-in

When:

- Home is opened

Then:

- Home and the failure remain visible

<a id="playwright-account-12"></a>

### PLAYWRIGHT-ACCOUNT-12 Announce authentication failure after leaving Account

カテゴリ: `interaction`

区分: 異常系

Given:

- late sign-in failure stays on Home
- late sign-out failure stays on Home
- authentication awaits a response

When:

- authentication starts and the user leaves

Then:

- Home is displayed

When:

- the response fails

Then:

- the original failure is announced without navigation

<a id="playwright-account-13"></a>

### PLAYWRIGHT-ACCOUNT-13 Japanese authentication result

カテゴリ: `interaction`

区分: 正常系

Given:

- Japanese Account

When:

- sign-in succeeds

Then:

- the result is announced in Japanese

<a id="playwright-account-14"></a>

### PLAYWRIGHT-ACCOUNT-14 Preserve a pending request across navigation

カテゴリ: `interaction`

区分: 正常系 / 異常系

Given:

- sign-in success survives reentry
- sign-in failure survives reentry
- sign-out success survives reentry
- sign-out failure survives reentry
- a deferred authentication operation

When:

- authentication starts, then Account is left and reopened

Then:

- the original operation is still pending

When:

- the original response finishes and, after a success, the new identity is later replaced by one of the first kind

Then:

- its result is visible and the button releases

When:

- authentication is retried

Then:

- the new operation succeeds

<a id="playwright-account-15"></a>

### PLAYWRIGHT-ACCOUNT-15 Keep card save and sign-out results independent

カテゴリ: `interaction`

区分: 異常系

Given:

- card success and sign-out refusal inline
- card failure and sign-out refusal inline
- card success and sign-out refusal on Home
- card failure and sign-out refusal on Home
- the real Card save action waits for external I/O

When:

- sign-out starts, then Card result precedes sign-out refusal

Then:

- both independent results remain on the user's current page

When:

- dismiss one result just before its four-second deadline

Then:

- the other result remains independently available

When:

- the original deadline passes and the same account is checked again

Then:

- only an inline refusal on the same visit survives

Given:

- inline refusal is limited to its visit
- inline refusal is limited to its identity
- inline sign-out refusal

When:

- the original boundary ends and Account returns

Then:

- the old inline refusal is absent

<a id="playwright-account-16"></a>

### PLAYWRIGHT-ACCOUNT-16 Explain how Google sign-in affects anonymous data

カテゴリ: `render`

区分: 正常系

Given:

- explains what happens to anonymous data in en
- explains what happens to anonymous data in ja
- an anonymous account with local data on a 320×568 phone

When:

- the anonymous Account opens

Then:

- the notice fits the screen and explains local data loss, sync for a new account and no transfer for an existing account

When:

- a linked identity arrives

Then:

- the notice is gone

<a id="playwright-account-17"></a>

### PLAYWRIGHT-ACCOUNT-17 Show Google linking and sign-out identity changes

カテゴリ: `interaction`

区分: 正常系

Given:

- sign-out creates a new anonymous identity
- linking Google preserves the anonymous UID
- Account shows the previous UID and a successful provider is available

When:

- the provider succeeds and delivers the resulting identity

Then:

- success, the resulting UID, account type and next available action agree

<a id="playwright-account-18"></a>

### PLAYWRIGHT-ACCOUNT-18 Pending sign-in uses the language at completion

カテゴリ: `interaction`

区分: 正常系

Given:

- pending sign-in in English

When:

- Japanese is selected on Settings before the response

Then:

- success uses the current language

<a id="playwright-account-19"></a>

### PLAYWRIGHT-ACCOUNT-19 Retain anonymous data after cancelling sign-in

カテゴリ: `interaction`

区分: 正常系

Given:

- anonymous data stays usable after auth/popup-closed-by-user
- anonymous data stays usable after auth/user-cancelled
- anonymous data stays usable after auth/cancelled-popup-request
- an anonymous account with a Deck and Card awaits the Google response

When:

- Google sign-in ends with `{code}`

Then:

- sign-in becomes available again, the anonymous identity is retained, and cancellation produces no notification

When:

- the original Deck and Card are opened from Home

Then:

- the Card is displayed

<a id="playwright-account-20"></a>

### PLAYWRIGHT-ACCOUNT-20 Keep the original error deadline during sign-in retry

カテゴリ: `interaction`

区分: 異常系

Given:

- retry succeeds after the sign-in error deadline
- retry succeeds before the sign-in error deadline
- a failed sign-in with a four-second notification and a deferred retry

When:

- sign-in is retried before the original deadline

Then:

- the error remains while the second attempt is pending

When:

- for the late-success variant, the original four seconds elapse before success

Then:

- for the late-success variant, the error expires while sign-in remains pending

When:

- the deferred success arrives

Then:

- only the success notification is shown

<a id="playwright-account-21"></a>

### PLAYWRIGHT-ACCOUNT-21 Refused sign-out keeps the linked account editable

カテゴリ: `interaction`

区分: 異常系

Given:

- unsynced changes block sign-out for the linked account

When:

- the user tries to sign out

Then:

- Account identifies the same user, explains how to sync and allows a retry

<a id="playwright-account-22"></a>

### PLAYWRIGHT-ACCOUNT-22 Visible notification retains focus and its original deadline across a language change

カテゴリ: `interaction`

区分: 正常系

Given:

- a Japanese success notification with a focused dismiss control

When:

- the visible notification language changes to English

Then:

- its text changes without duplicate, focus loss or renewed lifetime

<a id="playwright-account-24"></a>

### PLAYWRIGHT-ACCOUNT-24 Block previous data during an account switch

カテゴリ: `interaction`

区分: 正常系

Given:

- sign-in blocks old routes through identity and initial data changes
- sign-out blocks old routes through identity and initial data changes
- the previous owner has a deck, cards and a session on the second card

When:

- a provider switch starts at Account

Then:

- the startup gate hides the previous owner's content

When:

- the provider accepts the next identity but its data is still pending

Then:

- no previous content is available while the new stores load

When:

- the next owner's initial data arrives

Then:

- Account and Home show only the new owner and their deck

When:

- the user opens the old deck, card or study URL directly

Then:

- the requested content cannot be viewed or edited

<a id="playwright-account-25"></a>

### PLAYWRIGHT-ACCOUNT-25 Restore editing only for the current owner after a failed switch

カテゴリ: `interaction`

区分: 異常系

Given:

- failed switch preparation with same owner
- failed switch preparation with different owner
- failed switch preparation with stopped
- the linked owner has an editable deck and cards, and the pending-write check is delayed

When:

- sign-out begins and the pending-write check fails

Then:

- only the still-current owner can recover editing, a late failure cannot restore a previous user

<a id="playwright-account-26"></a>

### PLAYWRIGHT-ACCOUNT-26 Anonymous data stays usable after auth/internal-error

カテゴリ: `interaction`

区分: 異常系

Given:

- an anonymous account with a Deck and Card awaits the Google response

When:

- Google sign-in ends with auth/internal-error

Then:

- sign-in becomes available again, the anonymous identity is retained, and the failure is announced

When:

- the original Deck and Card are opened from Home

Then:

- the Card is displayed

When:

- Account is reopened and sign-in is retried

Then:

- the retry succeeds

<a id="playwright-account-27"></a>

### PLAYWRIGHT-ACCOUNT-27 Explain each sign-in failure and how to retry

カテゴリ: `interaction`

区分: 異常系

Given:

- en online sign-in failure auth/popup-blocked is explained
- ja online sign-in failure auth/popup-blocked is explained
- en online sign-in failure auth/network-request-failed is explained
- ja online sign-in failure auth/network-request-failed is explained
- en offline sign-in failure auth/internal-error is explained
- anonymous `{locale}` `{network}` Account and Google sign-in failing with `{code}`

When:

- Google sign-in is selected

Then:

- the cause is explained and sign-in can be retried

<a id="playwright-account-28"></a>

### PLAYWRIGHT-ACCOUNT-28 Keep the profile and authentication actions visible on narrow screens

カテゴリ: `interaction`

区分: 正常系

Given:

- sign-in fits below the profile on a narrow screen in en
- sign-in fits below the profile on a narrow screen in ja
- an anonymous account on a compact phone with a deferred response

When:

- sign-in starts

Then:

- the busy button still fits below the profile description

<a id="playwright-account-29"></a>

### PLAYWRIGHT-ACCOUNT-29 Sign-in stays locked until the Google account is shown

カテゴリ: `interaction`

区分: 正常系

Given:

- an anonymous account awaits the Google response

When:

- the response succeeds before the account changes

Then:

- success is announced, and the anonymous account cannot start another sign-in

When:

- the Google account arrives

Then:

- Account shows it and offers sign-out

<a id="playwright-account-30"></a>

### PLAYWRIGHT-ACCOUNT-30 Sign-out waits for a connection

カテゴリ: `interaction`

区分: 異常系

Given:

- the linked account has no unsynced changes and the browser is offline

When:

- the user tries to sign out

Then:

- Account keeps the same user and asks to check the connection

When:

- the connection returns and sign-out is tried again

Then:

- sign-out succeeds

<a id="playwright-account-31"></a>

### PLAYWRIGHT-ACCOUNT-31 Announce a deck save that ends during a refused sign-out

カテゴリ: `interaction`

区分: 正常系 / 異常系

Given:

- deck save success is announced after a refused sign-out
- deck save failure is announced after a refused sign-out
- a renamed deck is saving while the user is on Account

When:

- the save ends while sign-out checks for pending changes, and sign-out is refused

Then:

- Account shows both the save result and the refused sign-out
