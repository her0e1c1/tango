# Study Session Firestore Integration テスト仕様書

## 目的

Check saved position and order, restart, completion, abandonment and recovery across subscriptions. [PLAYWRIGHT-STUDY-SESSION-START-04](../playwright/study-session-start.md#playwright-study-session-start-04) [STUDY-SESSION-03](../../e2e/study-session.md#study-session-03) [STUDY-SESSION-05](../../e2e/study-session.md#study-session-05) [PERSISTENCE-02](../../e2e/persistence.md#persistence-02) [AGENTS](./AGENTS.md#共通前提) [rules-study-session](./rules-study-session.md) [study-answer](./study-answer.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-STUDY-SESSION-01 | batch | 正常系 | [Restores saved order and cursor after resubscribing](#firestore-study-session-01) |
| FIRESTORE-STUDY-SESSION-02 | batch | 正常系 | [Abandons the previous session only on explicit restart](#firestore-study-session-02) |
| FIRESTORE-STUDY-SESSION-03 | write | 正常系 | [Completes the final Card once and preserves lifecycle metadata](#firestore-study-session-03) |
| FIRESTORE-STUDY-SESSION-04 | batch | 正常系 | [Syncs offline progress and abandonment without duplicating the session](#firestore-study-session-04) |
| FIRESTORE-STUDY-SESSION-05 | batch | 正常系 | [Restarts offline while another Deck has pending writes](#firestore-study-session-05) |
| FIRESTORE-STUDY-SESSION-06 | read | 異常系 | [Ignores malformed documents without blocking study](#firestore-study-session-06) |
| FIRESTORE-STUDY-SESSION-07 | write | 正常系 | [Advances one Card without applying an old interaction twice](#firestore-study-session-07) |
| FIRESTORE-STUDY-SESSION-08 | write | 正常系 | [Refreshes recency without changing the saved run](#firestore-study-session-08) |
| FIRESTORE-STUDY-SESSION-09 | read | 正常系 | [Restores the newest run per Deck despite updates to older runs](#firestore-study-session-09) |
| FIRESTORE-STUDY-SESSION-10 | read | 正常系 | [Keep older open sessions inactive after the latest run completes or is abandoned](#firestore-study-session-10) |
| FIRESTORE-STUDY-SESSION-11 | read | 正常系 | [Reflects saved progress through the existing subscription](#firestore-study-session-11) |
| FIRESTORE-STUDY-SESSION-12 | read | 正常系 | [Remove completed and abandoned resume targets without changing another Deck](#firestore-study-session-12) |
| FIRESTORE-STUDY-SESSION-13 | batch | 正常系 | [Syncs offline completion without duplicating or restoring the run](#firestore-study-session-13) |
| FIRESTORE-STUDY-SESSION-14 | write | 正常系 | [Reject an empty new session while preserving absent or existing progress](#firestore-study-session-14) |
| FIRESTORE-STUDY-SESSION-15 | write | 異常系 | [Reject duplicate or empty Card IDs without replacing the saved run](#firestore-study-session-15) |
| FIRESTORE-STUDY-SESSION-16 | write | 異常系 | [Reject start, position, answer, abandonment, and touch operations after the owner changes](#firestore-study-session-16) |
| FIRESTORE-STUDY-SESSION-17 | read | 正常系 | [Shares ended sessions with history while preserving event times](#firestore-study-session-17) |
| FIRESTORE-STUDY-SESSION-18 | batch | 正常系 | [Restart offline without overwriting a run that another device completed](#firestore-study-session-18) |
| FIRESTORE-STUDY-SESSION-19 | batch | 正常系 | [Start a new run after a completed run created by a device whose clock was ahead](#firestore-study-session-19) |
| FIRESTORE-STUDY-SESSION-49 | write | 正常系 | [Studies, restores and ends a Deck whose ID is also a built-in object property name](#firestore-study-session-49) |

<a id="firestore-study-session-01"></a>

### FIRESTORE-STUDY-SESSION-01 Restores saved order and cursor after resubscribing

カテゴリ: `batch`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The authenticated owner has a Deck and three ordered Cards from the shared setup.

When:

- Subscribe, start a new session and advance to its second Card.

Then:

- The server document records the selected order and second position with valid lifecycle timestamps.

When:

- Stop and resume the subscription.

Then:

- The same order and current position return.

<a id="firestore-study-session-02"></a>

### FIRESTORE-STUDY-SESSION-02 Abandons the previous session only on explicit restart

カテゴリ: `batch`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The subscribed owner has advanced an open session to its second Card.

| Point in time | Old session | New session |
| --- | --- | --- |
| Unsubscribed | Index 1, no end time or reason | Absent |
| Restarted | Index 1, abandoned with end time | Distinct ID, three ordered cards, index 0, open |

When:

- Stop the subscription.

Then:

- The existing session stays open at index one and no new session is created.

When:

- Resume the subscription and explicitly start a new session for the same Deck.

Then:

- The previous session is abandoned at index one and a distinct open session starts at index zero.

<a id="firestore-study-session-03"></a>

### FIRESTORE-STUDY-SESSION-03 Completes the final Card once and preserves lifecycle metadata

カテゴリ: `write`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The session is at the final card.
- Confirm the prepared session is on its final Card.

When:

- Submit the final Card operation inside the following assertion.

Then:

- Complete this session without changing its original lifecycle timestamps.

When:

- Retry the already applied final Card operation.

Then:

- Reject the stale operation and preserve the completed document.

<a id="firestore-study-session-04"></a>

### FIRESTORE-STUDY-SESSION-04 Syncs offline progress and abandonment without duplicating the session

カテゴリ: `batch`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- An existing subscribed session is loaded before its Firestore connection is disabled.

When:

- Advance to the second Card while offline.

Then:

- The local subscription advances to index one while the save remains pending.

When:

- Reconnect the Firestore client.

Then:

- The pending position save succeeds.

When:

- Disconnect again and abandon the session.

Then:

- The local subscription removes the abandoned run from active study.

When:

- Stop the subscription before reconnecting.

Then:

- The SDK cache retains index one and the abandoned state.

When:

- Clear the in-memory sessions and reconnect to finish the pending abandonment.

Then:

- The server contains exactly the same session at index one with an abandoned end reason.

<a id="firestore-study-session-05"></a>

### FIRESTORE-STUDY-SESSION-05 Restarts offline while another Deck has pending writes

カテゴリ: `batch`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- Two Decks have distinct Card orders and the selected Deck has a saved session at index one.
- Stop the subscription, disconnect, and discard the in-memory sessions.
- Confirm no session remains in memory before restoring the cached run.
- Resume the subscription while offline to reload the selected Deck from the SDK cache.
- Confirm its previous position has been restored.
- Start a session for the other Deck while its server write remains pending.
- Confirm the other Deck has its independent Card order in the local subscription.

When:

- Restart the selected Deck while both Decks are offline.

Then:

- A distinct session becomes locally available at index zero while its save stays pending.

When:

- Reconnect and wait for both Decks' pending writes to finish.

Then:

- The restart succeeds, the new run remains open, and the previous run is abandoned.

<a id="firestore-study-session-06"></a>

### FIRESTORE-STUDY-SESSION-06 Ignores malformed documents without blocking study

カテゴリ: `read`

区分: 異常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- Valid and malformed sessions coexist.

When:

- Subscribe again with a valid run and a malformed document present.

Then:

- Only valid sessions become available for study.

When:

- Start a new session while the malformed document remains stored.

Then:

- The new valid session is saved without reporting a subscription error.

<a id="firestore-study-session-07"></a>

### FIRESTORE-STUDY-SESSION-07 Advances one Card without applying an old interaction twice

カテゴリ: `write`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- A previous interaction refers to an older position.

When:

- Submit the prepared skip operation inside the following assertion.

Then:

- Advance exactly one Card and preserve the saved session lifecycle.

When:

- Submit the same operation with its stale session again.

Then:

- Reject the duplicate interaction and leave progress unchanged.

<a id="firestore-study-session-08"></a>

### FIRESTORE-STUDY-SESSION-08 Refreshes recency without changing the saved run

カテゴリ: `write`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- An open run has a saved position.

When:

- Resume study.

Then:

- Change only recency and updatedAt in the saved session.

When:

- Stop, clear in-memory sessions, and resume the subscription.

Then:

- The same session, Card order, and position are restored with the refreshed recency.

<a id="firestore-study-session-09"></a>

### FIRESTORE-STUDY-SESSION-09 Restores the newest run per Deck despite updates to older runs

カテゴリ: `read`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- An older run has been updated more recently than the newest run.

| Session | Deck | Start and creation | Last studied | Position | State |
| --- | --- | --- | --- | --- | --- |
| Earlier | Selected | 1000 | 3000 | 1 | Open |
| Later | Selected | 2000 | 2000 | 2 | Open |
| Other | Other | 1000 | 3000 | 1 | Open |

When:

- Receive all sessions.

Then:

- The most recently created session wins independently per deck.

<a id="firestore-study-session-10"></a>

### FIRESTORE-STUDY-SESSION-10 Keep older open sessions inactive after the latest run completes or is abandoned

カテゴリ: `read`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The newest session is at its final Card and an older open run also exists.

| Final action | Reason |
| --- | --- |
| Finish last card | completed |
| Stop explicitly | abandoned |

When:

- Complete or abandon the latest run.

Then:

- Persist its terminal state and remove it from active sessions.

When:

- Deliver a delayed position write for the ended run.

Then:

- Preserve the terminal state and leave the older run untouched.

When:

- Clear local sessions and resubscribe to the saved runs.

Then:

- Do not restore either the ended latest run or its older predecessor.

<a id="firestore-study-session-11"></a>

### FIRESTORE-STUDY-SESSION-11 Reflects saved progress through the existing subscription

カテゴリ: `read`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The current session is subscribed.

When:

- Save progress.

Then:

- The existing subscription receives the new position.

<a id="firestore-study-session-12"></a>

### FIRESTORE-STUDY-SESSION-12 Remove completed and abandoned resume targets without changing another Deck

カテゴリ: `read`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- Two decks have independent sessions.

| End reason | Selected deck | Other deck |
| --- | --- | --- |
| completed | No resume target | Same open session at 0 |
| abandoned | No resume target | Same open session at 0 |

When:

- Receive the remote completion or abandonment of this session.

Then:

- Remove only the ended session and preserve the other Deck's session.

<a id="firestore-study-session-13"></a>

### FIRESTORE-STUDY-SESSION-13 Syncs offline completion without duplicating or restoring the run

カテゴリ: `batch`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- An existing session has reached its final Card before the client disconnects.
- Confirm the final Card is active in the offline subscription.

When:

- Complete the final Card while offline.

Then:

- The local run disappears from active study and the SDK cache records completion while saving stays pending.

When:

- Stop the subscription, clear in-memory sessions, and reconnect to finish saving.

Then:

- The server contains one completed session and the pending completion succeeds.

When:

- Subscribe again to the synchronized sessions.

Then:

- The completed session is not restored as an active run.

<a id="firestore-study-session-14"></a>

### FIRESTORE-STUDY-SESSION-14 Reject an empty new session while preserving absent or existing progress

カテゴリ: `write`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The new Card order is empty. Independent cases have no prior session or an existing open session at position 1.

| Prior session | Persisted state |
| --- | --- |
| None | No sessions |
| Existing | One open session at 1 |

When:

- Attempt to start a session with an empty Card selection.

Then:

- Return no session and leave the existing documents and visible session unchanged.

<a id="firestore-study-session-15"></a>

### FIRESTORE-STUDY-SESSION-15 Reject duplicate or empty Card IDs without replacing the saved run

カテゴリ: `write`

区分: 異常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- An existing run has a valid order. Invalid replacement orders are [first, first] and [an empty string].

When:

- Start a new session using the duplicate-ID order or the order containing an empty Card ID.

Then:

- Reject the invalid order without replacing or changing the saved run.

<a id="firestore-study-session-16"></a>

### FIRESTORE-STUDY-SESSION-16 Reject start, position, answer, abandonment, and touch operations after the owner changes

カテゴリ: `write`

区分: 異常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- A session owned by uid is saved. Independent attempts cover start, index, save, abandon, and touch.
- Switch to a different authenticated owner before attempting the operation.

When:

- Attempt to start a new session for uid, move its existing session to index 1, save its current skip operation, abandon it, or update its last-study time after authentication changes to other.

Then:

- Reject the owner mismatch and preserve all saved and visible session data.

<a id="firestore-study-session-17"></a>

### FIRESTORE-STUDY-SESSION-17 Shares ended sessions with history while preserving event times

カテゴリ: `read`

区分: 正常系

Given:

- Two independent clients have access to the same account.
- Started and completed history subscriptions observe the owner's Deck.

When:

- Start a study session at time 1000.

Then:

- Started history contains the session and its active position uses time 1000.

When:

- Stop start-history delivery, try a foreign owner and complete the session at time 2000.

Then:

- Completion removes the active session and preserves event time 2000 without exposing foreign history.

<a id="firestore-study-session-18"></a>

### FIRESTORE-STUDY-SESSION-18 Restart offline without overwriting a run that another device completed

カテゴリ: `batch`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The owner has a saved open session at index one.
- This device goes offline while another device completes the session at 2000.

When:

- Restart the Deck offline, which still shows the open session, and advance the new run to index one.
- Reconnect and wait for the pending writes to finish.

Then:

- The restart and the progress succeed, the new run stays open at index one, and the previous run stays completed at 2000.

<a id="firestore-study-session-19"></a>

### FIRESTORE-STUDY-SESSION-19 Start a new run after a completed run created by a device whose clock was ahead

カテゴリ: `batch`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- Another device with a clock one day ahead saved a completed run of the Deck, and this device has received it.

When:

- Start the Deck on this device.

Then:

- The new run is the active session at its first Card, and the completed run stays completed.

When:

- Clear local sessions and resubscribe to the saved runs.

Then:

- The new run is restored as the active session.

<a id="firestore-study-session-49"></a>

### FIRESTORE-STUDY-SESSION-49 Studies, restores and ends a Deck whose ID is also a built-in object property name

カテゴリ: `write`

区分: 正常系

Given:

- Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
- The Deck's ID is "constructor", and the subscribed owner has no run of it.

When:

- Start a run, advance to its second Card, and resume the subscription.

Then:

- The same run, Card order and position return for that Deck.

When:

- Abandon the run.

Then:

- The Deck has no run again, and the saved run is marked as abandoned.
