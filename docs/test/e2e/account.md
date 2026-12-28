# Account E2E テスト仕様書

## 目的

Check Google linking, cancellation, sign-out and account isolation while keeping the correct decks and study progress.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| ACCOUNT-01 | batch | 正常系 | [Google linking retains the anonymous UID and announces the linked identity](#account-01) |
| ACCOUNT-03 | batch | 正常系 | [Sign-out announces a new anonymous identity](#account-03) |
| ACCOUNT-06 | batch | 正常系 | [Google linking preserves Decks and Cards after reload and synchronization](#account-06) |
| ACCOUNT-07 | batch | 正常系 | [Google linking preserves the current study card and resume position](#account-07) |
| ACCOUNT-08 | batch | 正常系 | [Retains anonymous learning results after Google linking and synchronization](#account-08) |
| ACCOUNT-10 | batch | 正常系 | [Shows only the existing Google account's data when anonymous linking switches identity](#account-10) |
| ACCOUNT-11 | batch | 正常系 | [Keeps anonymous Cards available after cancelling Google sign-in](#account-11) |
| ACCOUNT-14 | batch | 正常系 | [Sign-out isolates the previous account's Decks, Cards, and study session](#account-14) |
| ACCOUNT-16 | batch | 正常系 | [Hides the old account's data throughout a delayed sign-out transition](#account-16) |
| ACCOUNT-18 | write | 正常系 | [Closing the Google popup ends sign-in silently and a retry succeeds](#account-18) |
| ACCOUNT-04 | read | 異常系 | [Authentication initialization recovers after Reload](#account-04) |
| ACCOUNT-02 | write | 異常系 | [A failed Google sign-in can be retried successfully](#account-02) |
| ACCOUNT-12 | batch | 異常系 | [Keeps anonymous Cards available when Google sign-in fails](#account-12) |
| ACCOUNT-15 | batch | 異常系 | [Refuses sign-out while an offline answer is pending and advises synchronization](#account-15) |
| ACCOUNT-17 | batch | 異常系 | [Recovers interrupted account changes and ignores stale failures after identity changes or cleanup](#account-17) |

<a id="account-01"></a>

### ACCOUNT-01 Google linking retains the anonymous UID and announces the linked identity

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- An anonymous account can link to Google

When:

- Link Google to the anonymous account

Then:

- Announce the linked account with the same UID

<a id="account-03"></a>

### ACCOUNT-03 Sign-out announces a new anonymous identity

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`google-study-session-middle`](./fixture/google-study-session-middle.yaml)
- A linked account can sign out

When:

- Sign out of the Google account

Then:

- Announce sign-out and display a different anonymous UID

<a id="account-06"></a>

### ACCOUNT-06 Google linking preserves Decks and Cards after reload and synchronization

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- Decks and Cards exist only in this anonymous browser

When:

- Link Google to the anonymous account

Then:

- Retain the Deck and Card contents after reload and synchronize them

<a id="account-07"></a>

### ACCOUNT-07 Google linking preserves the current study card and resume position

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- An anonymous study session has a known current card

When:

- Link Google to the anonymous account

Then:

- Resume the same card and position after reload and synchronization

<a id="account-08"></a>

### ACCOUNT-08 Retains anonymous learning results after Google linking and synchronization

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- An anonymous account has answered one Card and can see its saved memory

When:

- Link a new Google account and reload

Then:

- The same account keeps its learning result and syncs it once

When:

- Open the linked account in an independent browser

Then:

- The synchronized Card and its memory are available to the linked identity

<a id="account-10"></a>

### ACCOUNT-10 Shows only the existing Google account's data when anonymous linking switches identity

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- An anonymous browser and a different existing Google account own distinct Decks

When:

- Choose the existing Google identity in the sign-in popup

Then:

- The existing identity owns the displayed data and anonymous data is not transferred

<a id="account-11"></a>

### ACCOUNT-11 Keeps anonymous Cards available after cancelling Google sign-in

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- An anonymous account owns a Deck and Cards before starting Google sign-in

When:

- Cancel Google sign-in by closing its popup

Then:

- Sign-in becomes available without an error and the anonymous Cards survive reload

<a id="account-14"></a>

### ACCOUNT-14 Sign-out isolates the previous account's Decks, Cards, and study session

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`google-study-session-middle`](./fixture/google-study-session-middle.yaml)
- The linked account can view its Cards and continue studying

When:

- Sign out into a new anonymous account

Then:

- Deny access to the previous account's data, including after reload

<a id="account-16"></a>

### ACCOUNT-16 Hides the old account's data throughout a delayed sign-out transition

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`google-study-session-middle`](./fixture/google-study-session-middle.yaml)
- A synchronized Google account can view its Deck and Cards

When:

- Start sign-out while its network preparation is delayed

Then:

- The transition offers no old account data as the next identity

When:

- Let sign-out finish and open the new account's deck list

Then:

- The new account cannot view or resume the old Deck

<a id="account-18"></a>

### ACCOUNT-18 Closing the Google popup ends sign-in silently and a retry succeeds

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous account opens the Account page

When:

- Close the Google popup without signing in

Then:

- End sign-in without an error

When:

- Retry Google sign-in successfully

Then:

- Announce success and the linked account

<a id="account-04"></a>

### ACCOUNT-04 Authentication initialization recovers after Reload

カテゴリ: `read`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- Authentication initialization has failed and offers Reload

When:

- Reload after the failure

Then:

- Recover to one Deck list without stale authentication UI or notifications

<a id="account-02"></a>

### ACCOUNT-02 A failed Google sign-in can be retried successfully

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- A failed Google sign-in leaves sign-in available

When:

- Retry Google sign-in successfully

Then:

- Replace the failure with success and the linked account

<a id="account-12"></a>

### ACCOUNT-12 Keeps anonymous Cards available when Google sign-in fails

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- An anonymous account owns Cards and Google sign-in cannot reach the network

When:

- Attempt Google sign-in

Then:

- The failure keeps the anonymous identity and every Card usable

<a id="account-15"></a>

### ACCOUNT-15 Refuses sign-out while an offline answer is pending and advises synchronization

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`google-study-session-middle`](./fixture/google-study-session-middle.yaml)
- A linked account has an unsynchronized answer and opens Account

When:

- Sign out before the pending answer has synchronized

Then:

- The current Google identity remains available with synchronization guidance

<a id="account-17"></a>

### ACCOUNT-17 Recovers interrupted account changes and ignores stale failures after identity changes or cleanup

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`google-study-session-middle`](./fixture/google-study-session-middle.yaml)
- A synchronized Google account can read data before `{interruption}`

| Interruption | Expected behavior |
| --- | --- |
| Later authentication callback rejects sign-out | Show retry guidance, retain the Google UID and synchronize another edit |
| Network shutdown fails | Keep the original account usable for reading, editing and synchronization |
| A new identity arrives before failure | Keep the anonymous UID and hide the former account's deck |
| The authentication lifecycle ends before failure | Keep recovery visible without showing the previous account |

When:

- Interrupt sign-out through `{interruption}`

Then:

- After `{interruption}`, only the current account or recovery screen remains available
