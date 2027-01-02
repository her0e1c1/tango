# Study Session Store Unit テスト仕様書

## 目的

Check resume positions, ownership and loading across changes, errors and subscription updates. [PLAYWRIGHT-STUDY-SESSION-START-04](../../integration/playwright/study-session-start.md#playwright-study-session-start-04) [PLAYWRIGHT-STUDY-SESSION-24](../../integration/playwright/study-session.md#playwright-study-session-24) [ACCOUNT-04](../../e2e/account.md#account-04) [AGENTS](./AGENTS.md) [incremental-sync](../../integration/firestore/incremental-sync.md) [persistence](../../e2e/persistence.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-STORE-STUDY-01 | state-change | 正常系 | [Keeps independently received progress for each Deck](#unit-store-study-01) |
| UNIT-STORE-STUDY-02 | state-change | 正常系 | [Removes sessions missing from a newer subscription result](#unit-store-study-02) |
| UNIT-STORE-STUDY-03 | scope-reset | 正常系 | [Clears progress and loading while preserving the old backup](#unit-store-study-03) |
| UNIT-STORE-STUDY-04 | scope-reset | 正常系 | [Select the same owner, a different owner or no owner](#unit-store-study-04) |
| UNIT-STORE-STUDY-05 | state-change | 正常系 | [Replaces old sessions and ends loading](#unit-store-study-05) |
| UNIT-STORE-STUDY-06 | state-change | 正常系 | [Ends same-owner loading and preserves unchanged progress](#unit-store-study-06) |
| UNIT-STORE-STUDY-07 | state-change | 正常系 | [Waits for a new session notification before exposing its progress](#unit-store-study-07) |
| UNIT-STORE-STUDY-08 | state-change | 正常系 | [Applies advance only after its subscription result](#unit-store-study-08) |
| UNIT-STORE-STUDY-09 | state-change | 正常系 | [Waits for a restarted session before replacing the prior run](#unit-store-study-09) |
| UNIT-STORE-STUDY-10 | state-change | 正常系 | [Exposes initial loading and isolates sessions by owner](#unit-store-study-10) |
| UNIT-STORE-STUDY-11 | state-change | 異常系 | [Notify an error before the next result](#unit-store-study-11) |
| UNIT-STORE-STUDY-12 | state-change | 正常系 | [Applies jump only after its subscription result](#unit-store-study-12) |
| UNIT-STORE-STUDY-13 | state-change | 正常系 | [Applies touch only after its subscription result](#unit-store-study-13) |
| UNIT-STORE-STUDY-14 | state-change | 正常系 | [Applies complete only after its subscription result](#unit-store-study-14) |
| UNIT-STORE-STUDY-15 | state-change | 正常系 | [Applies abandon only after its subscription result](#unit-store-study-15) |
| UNIT-STORE-STUDY-16 | state-change | 異常系 | [Reopens a stopped subscription on retry and replaces its error with the next result](#unit-store-study-16) |
| UNIT-STORE-STUDY-48 | state-change | 正常系 | [Reads only the changed sessions of a newer subscription result](#unit-store-study-48) |
| UNIT-STORE-STUDY-47 | state-change | 正常系 | [Studies a Deck whose ID is also a built-in object property name](#unit-store-study-47) |

<a id="unit-store-study-01"></a>

### UNIT-STORE-STUDY-01 Keeps independently received progress for each Deck

カテゴリ: `state-change`

区分: 正常系

Given:

- The owner's data contains independent sessions with different order, position, identity, and recency.

When:

- The subscription receives both sessions.

Then:

- Each Deck exposes its own exact progress and an unknown Deck has none.

<a id="unit-store-study-02"></a>

### UNIT-STORE-STUDY-02 Removes sessions missing from a newer subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- The subscription has received distinct progress for A and B.

When:

- Only B remains in the next complete result.

Then:

- A disappears and all of B's progress remains unchanged.

<a id="unit-store-study-03"></a>

### UNIT-STORE-STUDY-03 Clears progress and loading while preserving the old backup

カテゴリ: `scope-reset`

区分: 正常系

Given:

- A legacy backup exists, and the model is populated and loading or already empty.

When:

- Clear the session model, including a repeated clear of an empty model.

Then:

- No sessions or loading state remain, and the legacy data is unchanged.

<a id="unit-store-study-04"></a>

### UNIT-STORE-STUDY-04 Select the same owner, a different owner or no owner

カテゴリ: `scope-reset`

区分: 正常系

Given:

- No study sessions or local backup remain at the start.
- The current owner has received distinct sessions A and B from its subscription.
- Observe the received sessions and loading state through the public React hooks.
- Confirm both sessions are available and the initial read has finished.

| Owner | Retained sessions | Loading |
| --- | --- | --- |
| a | A and B unchanged | Yes |
| b | None | Yes |
| None | None | No |

When:

- Select the same owner, a different owner, or no owner.

Then:

- Retain only sessions belonging to the selected owner and set loading according to whether an owner is selected.

<a id="unit-store-study-05"></a>

### UNIT-STORE-STUDY-05 Replaces old sessions and ends loading

カテゴリ: `state-change`

区分: 正常系

Given:

- A and B were received and the same owner is waiting for another subscription result.

| New result | Resumable sessions |
| --- | --- |
| Updated A and new C | Only updated A and C |
| Empty | None |

When:

- Receive the owner's latest complete result.

Then:

- Only incoming progress remains, and empty results also finish loading.

<a id="unit-store-study-06"></a>

### UNIT-STORE-STUDY-06 Ends same-owner loading and preserves unchanged progress

カテゴリ: `state-change`

区分: 正常系

Given:

- The owner previously received sessions or an empty result.

When:

- Resubscribe the same owner and receive the unchanged complete result.

Then:

- Re-subscription retains progress while loading.

When:

- The unchanged snapshot arrives.

Then:

- Loading ends while all progress values remain unchanged.

<a id="unit-store-study-07"></a>

### UNIT-STORE-STUDY-07 Waits for a new session notification before exposing its progress

カテゴリ: `state-change`

区分: 正常系

Given:

- Only B has a resumable session and the owner is subscribed.

When:

- Start A with the chosen Card order before receiving the write's notification.

Then:

- A remains unavailable and B is unchanged.

When:

- Receive the new A and unchanged B.

Then:

- A exposes its notified identity, order, first position, and recency exactly once.

<a id="unit-store-study-08"></a>

### UNIT-STORE-STUDY-08 Applies advance only after its subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- A is at its first Card and B holds distinct independent progress.

When:

- Change A through its public operation while withholding the subscription notification.

Then:

- Previously received A and B are unchanged before the notification.

When:

- Receive A's notified progress or end state, together with unchanged B.

Then:

- A reflects that result while B retains its identity, order, position, and recency.

<a id="unit-store-study-09"></a>

### UNIT-STORE-STUDY-09 Waits for a restarted session before replacing the prior run

カテゴリ: `state-change`

区分: 正常系

Given:

- A is in its second Card and B has independent progress.

When:

- Restart A with a different Card order before its new result arrives.

Then:

- Both previous sessions remain available unchanged.

When:

- Receive the abandoned previous run, restarted A, and unchanged B.

Then:

- Only the new A is resumable and B retains all its original progress.

<a id="unit-store-study-10"></a>

### UNIT-STORE-STUDY-10 Exposes initial loading and isolates sessions by owner

カテゴリ: `state-change`

区分: 正常系

Given:

- The original owner has already received A and B and is no longer loading.

When:

- Subscribe to the selected owner before its first result arrives.

Then:

- Loading begins, retaining only a matching owner's received progress.

When:

- The selected owner's first complete result arrives.

Then:

- Only that result is visible and even an empty result ends loading.

<a id="unit-store-study-11"></a>

### UNIT-STORE-STUDY-11 Notify an error before the next result

カテゴリ: `state-change`

区分: 異常系

Given:

- No study sessions or local backup remain at the start.
- An initial subscription has delivered either no sessions or distinct sessions A and B from cache.
- Start a history reader for the same owner and period.
- Confirm the reader receives the cached records before the next subscription starts.
- Stop the initial session subscription and start a replacement with no result yet.
- Confirm the replacement subscription is loading.

When:

- The replacement session subscription reports an error before its next result.

Then:

- Loading ends, received progress is retained, and the subscription and current history reader receive that error.

When:

- Start another history reader after the subscription failure.

Then:

- The new reader receives the same error immediately without receiving history records.

<a id="unit-store-study-12"></a>

### UNIT-STORE-STUDY-12 Applies jump only after its subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- A is at its first Card and B holds distinct independent progress.

When:

- Change A through its public operation while withholding the subscription notification.

Then:

- Previously received A and B are unchanged before the notification.

When:

- Receive A's notified progress or end state, together with unchanged B.

Then:

- A reflects that result while B retains its identity, order, position, and recency.

<a id="unit-store-study-13"></a>

### UNIT-STORE-STUDY-13 Applies touch only after its subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- A is at its first Card and B holds distinct independent progress.

When:

- Change A through its public operation while withholding the subscription notification.

Then:

- Previously received A and B are unchanged before the notification.

When:

- Receive A's notified progress or end state, together with unchanged B.

Then:

- A reflects that result while B retains its identity, order, position, and recency.

<a id="unit-store-study-14"></a>

### UNIT-STORE-STUDY-14 Applies complete only after its subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- A is at its first Card and B holds distinct independent progress.

When:

- Change A through its public operation while withholding the subscription notification.

Then:

- Previously received A and B are unchanged before the notification.

When:

- Receive A's notified progress or end state, together with unchanged B.

Then:

- A reflects that result while B retains its identity, order, position, and recency.

<a id="unit-store-study-15"></a>

### UNIT-STORE-STUDY-15 Applies abandon only after its subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- A is at its first Card and B holds distinct independent progress.

When:

- Change A through its public operation while withholding the subscription notification.

Then:

- Previously received A and B are unchanged before the notification.

When:

- Receive A's notified progress or end state, together with unchanged B.

Then:

- A reflects that result while B retains its identity, order, position, and recency.

<a id="unit-store-study-16"></a>

### UNIT-STORE-STUDY-16 Reopens a stopped subscription on retry and replaces its error with the next result

カテゴリ: `state-change`

区分: 異常系

Given:

- The subscription received A, then reported an error that stopped its listener.

When:

- Retry the failed subscription.

Then:

- A new listener opens while A's progress stays available and no history is reported until its result.

When:

- The new listener delivers A and B.

Then:

- The store exposes both sessions and the history reader receives records instead of the old error.

When:

- Retry again while the reopened listener is healthy.

Then:

- The healthy listener is kept.

<a id="unit-store-study-48"></a>

### UNIT-STORE-STUDY-48 Reads only the changed sessions of a newer subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- The subscription has received B and an unreadable A whose position is beyond its Cards.

When:

- The next result repairs A and leaves B unchanged.

Then:

- Only A is read again, and both sessions are available.

When:

- A moves to its last Card, and then its run is completed.

Then:

- Each result applies A's change without reading B again.

<a id="unit-store-study-47"></a>

### UNIT-STORE-STUDY-47 Studies a Deck whose ID is also a built-in object property name

カテゴリ: `state-change`

区分: 正常系

Given:

- Only B has a resumable session and the owner is subscribed.

When:

- Move and end the named Deck's study before any run exists.

Then:

- The Deck still has no session and B is unchanged.

When:

- Start the Deck and receive its new run.

Then:

- The Deck exposes its own run, which can move to the next Card.

When:

- End the run and receive the result without it.

Then:

- The Deck has no session again and B is unchanged.
