# Snapshot Firestore Integration テスト仕様書

## 目的

Check initial and changed Card and Deck results, including validation, recovery, authorization and cancellation. [AGENTS](./AGENTS.md#共通前提) [subscriptions](./subscriptions.md) [card-fsrs](./card-fsrs.md) [study-session](./study-session.md) [study-history](./study-history.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-SNAPSHOT-01 | read | 正常系 | [Replaces stale state with an empty initial result](#firestore-snapshot-01) |
| FIRESTORE-SNAPSHOT-02 | read | 正常系 | [Initially exposes only active documents](#firestore-snapshot-02) |
| FIRESTORE-SNAPSHOT-03 | read | 正常系 | [Excludes documents that keep legacy isPublic and are owned by someone else](#firestore-snapshot-03) |
| FIRESTORE-SNAPSHOT-04 | batch | 正常系 | [Removes a deleted document without affecting other items](#firestore-snapshot-04) |
| FIRESTORE-SNAPSHOT-05 | batch | 正常系 | [Receives remote creation and editing through one subscription](#firestore-snapshot-05) |
| FIRESTORE-SNAPSHOT-06 | read | 異常系 | [Preserves the complete previous result after an invalid batch](#firestore-snapshot-06) |
| FIRESTORE-SNAPSHOT-07 | read | 異常系 | [Recovers malformed content without resubscribing](#firestore-snapshot-07) |
| FIRESTORE-SNAPSHOT-08 | read | 異常系 | [Reports forbidden private access without exposing data](#firestore-snapshot-08) |
| FIRESTORE-SNAPSHOT-09 | read | 正常系 | [Ignores delivered remote changes after stopping](#firestore-snapshot-09) |
| FIRESTORE-SNAPSHOT-10 | read | 正常系 | [Receives stopped changes after resubscribing](#firestore-snapshot-10) |
| FIRESTORE-SNAPSHOT-11 | read | 異常系 | [Rejects an invalid initial result without partial completion](#firestore-snapshot-11) |
| FIRESTORE-SNAPSHOT-12 | batch | 異常系 | [Rolls back rejected offline Deck edits despite client clock offsets](#firestore-snapshot-12) |
| FIRESTORE-SNAPSHOT-13 | read | 異常系 | [Receives the complete repaired snapshot after a validation error](#firestore-snapshot-13) |

<a id="empty-initial-snapshot"></a>
<a id="firestore-snapshot-01"></a>

### FIRESTORE-SNAPSHOT-01 Replaces stale state with an empty initial result

カテゴリ: `read`

区分: 正常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- No owned target documents exist, while stale received content remains in memory.

When:

- Subscribe to this previously unsynchronized owner's empty result.

Then:

- Empty results remove the old content and report normal completion without failure.

<a id="active-initial-snapshot"></a>
<a id="firestore-snapshot-02"></a>

### FIRESTORE-SNAPSHOT-02 Initially exposes only active documents

カテゴリ: `read`

区分: 正常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- Owned A and B are active while C is logically deleted.

When:

- Receive the owner's first result.

Then:

- Only A and B are visible, with their saved display values and no error.

<a id="owner-isolation"></a>
<a id="firestore-snapshot-03"></a>

### FIRESTORE-SNAPSHOT-03 Excludes documents that keep legacy isPublic and are owned by someone else

カテゴリ: `read`

区分: 正常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- A belongs to this owner. B belongs to another owner whose Deck keeps legacy isPublic: true.

When:

- Subscribe to this owner's data using their real non-anonymous authentication.

Then:

- Legacy isPublic does not add another owner's B to the owner-scoped result.

<a id="physical-deletion"></a>
<a id="firestore-snapshot-04"></a>

### FIRESTORE-SNAPSHOT-04 Removes a deleted document without affecting other items

カテゴリ: `batch`

区分: 正常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- The owner has received A and optionally B from the real subscription.

| Initial data | Deleted | Remaining |
| --- | --- | --- |
| A and B | A | B |
| A | A | None |

When:

- Another authenticated client logically deletes A.

Then:

- A disappears after delivery and surviving B retains its saved display value.

<a id="remote-client-updates"></a>
<a id="firestore-snapshot-05"></a>

### FIRESTORE-SNAPSHOT-05 Receives remote creation and editing through one subscription

カテゴリ: `batch`

区分: 正常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- The initial subscription has completed before A exists.

| Initial data | Remote operation | Expected result |
| --- | --- | --- |
| Missing A | Create A with Before | A with Before |
| A with Before | Update A to After | A with After only |

When:

- An independent owner client creates A with Before content.

Then:

- The existing subscription receives A exactly once.

When:

- The same independent client changes A to After.

Then:

- A has its new value without restarting the subscription or duplicating its identity.

<a id="invalid-document"></a>
<a id="firestore-snapshot-06"></a>

### FIRESTORE-SNAPSHOT-06 Preserves the complete previous result after an invalid batch

カテゴリ: `read`

区分: 異常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- A with Before content has been received and the subscription remains active.

When:

- The data source atomically changes A and adds malformed B.

Then:

- Validation identifies B, preserves the entire previous result, and reports no normal completion.

<a id="validation-recovery"></a>
<a id="firestore-snapshot-07"></a>

### FIRESTORE-SNAPSHOT-07 Recovers malformed content without resubscribing

カテゴリ: `read`

区分: 異常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- The live subscription has rejected B's malformed stored content.

When:

- Another client repairs B to a valid empty tag list or Recovered name.

Then:

- The same subscription becomes ready with B and emits no new validation error for that result.

<a id="permission-denied"></a>
<a id="firestore-snapshot-08"></a>

### FIRESTORE-SNAPSHOT-08 Reports forbidden private access without exposing data

カテゴリ: `read`

区分: 異常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- Another owner has private data that this fresh receiving client has never cached.

When:

- The authenticated receiver subscribes to the other owner's private scope.

Then:

- Rules report permission-denied and no private display content is exposed.

<a id="unsubscribe"></a>
<a id="firestore-snapshot-09"></a>

### FIRESTORE-SNAPSHOT-09 Ignores delivered remote changes after stopping

カテゴリ: `read`

区分: 正常系

関連仕様: [FIRESTORE-SUBSCRIPTIONS-03](./subscriptions.md#firestore-subscriptions-03)

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- A Before result has been received and its subscription is then stopped.

When:

- Another client edits A, and an independent listener on the receiver observes the server result.

Then:

- The stopped subscription preserves Before and emits no completion or failure for that delivered change.

<a id="resubscribe"></a>
<a id="firestore-snapshot-10"></a>

### FIRESTORE-SNAPSHOT-10 Receives stopped changes after resubscribing

カテゴリ: `read`

区分: 正常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- A and B have been received before stopping the subscription.

When:

- Resubscribe to the same owner's current server result.

Then:

- Saved A and C replace old A and deleted B, with no subscription failure.

<a id="firestore-snapshot-11"></a>

### FIRESTORE-SNAPSHOT-11 Rejects an invalid initial result without partial completion

カテゴリ: `read`

区分: 異常系

Given:

- Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
- Valid A and malformed B exist, with no previously received successful result.

When:

- Start the owner's first subscription.

Then:

- B is identified as invalid, neither partial A nor B is exposed, and loading does not complete successfully.

<a id="firestore-snapshot-12"></a>

### FIRESTORE-SNAPSHOT-12 Rolls back rejected offline Deck edits despite client clock offsets

カテゴリ: `batch`

区分: 異常系

Given:

- Two independent clients have access to the same account.
- An active subscription has received confirmed data.

When:

- Edit the Deck name to pending while offline with the client clock shifted by -31536000000 or +31536000000 milliseconds, in independent cases.

Then:

- The local pending Deck name is visible before server rejection.

When:

- Change the remote owner and reconnect so Rules reject the pending edit.

Then:

- Rejected changes are rolled back.

<a id="firestore-snapshot-13"></a>

### FIRESTORE-SNAPSHOT-13 Receives the complete repaired snapshot after a validation error

カテゴリ: `read`

区分: 異常系

Given:

- Two independent clients have access to the same account.
- An active subscription has received a valid Deck.

When:

- Save the existing Deck's change together with a malformed Deck, written without Rules because they reject it.

Then:

- Report validation errors and retain the preceding complete valid result.

When:

- Repair the invalid document.

Then:

- All changes in the repaired result are reflected together.
