# Card Replica Firestore Integration テスト仕様書

## 目的

Check that regular accounts restore confirmed card data and anonymous accounts use local data with invalid cards isolated. [AGENTS](./AGENTS.md#共通前提)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-CARD-REPLICA-01 | read | 正常系 | [Regular: resumes inclusively with stopped edits, creates and tombstones](#firestore-card-replica-01) |
| FIRESTORE-CARD-REPLICA-02 | read | 異常系 | [Rebuilds missing, damaged or incompatible local replicas from confirmed Cards](#firestore-card-replica-02) |
| FIRESTORE-CARD-REPLICA-03 | read | 異常系 | [Preserves confirmed Cards across pending and rejected creates, edits and deletions](#firestore-card-replica-03) |
| FIRESTORE-CARD-REPLICA-04 | read | 異常系 | [Regular: restores confirmed state after pending, stop, reject, restart](#firestore-card-replica-04) |
| FIRESTORE-CARD-REPLICA-05 | read | 異常系 | [Recovers the complete unapplied Card window after malformed data is repaired](#firestore-card-replica-05) |
| FIRESTORE-CARD-REPLICA-06 | read | 正常系 | [Regular: cancels a restoring owner before switching UID](#firestore-card-replica-06) |
| FIRESTORE-CARD-REPLICA-07 | read | 異常系 | [Regular: aborts Card and checkpoint changes together](#firestore-card-replica-07) |
| FIRESTORE-CARD-REPLICA-08 | read | 正常系 | [Processes one changed Card while preserving the other 999 Cards](#firestore-card-replica-08) |
| FIRESTORE-CARD-REPLICA-09 | read | 正常系 | [Regular: keeps the checkpoint unchanged for cached and pending snapshots](#firestore-card-replica-09) |
| FIRESTORE-CARD-REPLICA-10 | read | 正常系 | [Regular: applies FSRS only after the server acknowledgement](#firestore-card-replica-10) |
| FIRESTORE-CARD-REPLICA-11 | batch | 正常系 | [Anonymous: creates, edits, restores and tombstones Card A offline without a replica](#firestore-card-replica-11) |
| FIRESTORE-CARD-REPLICA-12 | read | 異常系 | [Completes anonymous readiness while isolating all unreadable Cards](#firestore-card-replica-12) |
| FIRESTORE-CARD-REPLICA-13 | batch | 異常系 | [Repairs and re-isolates anonymous Card data without reverting another Card](#firestore-card-replica-13) |
| FIRESTORE-CARD-REPLICA-14 | batch | 異常系 | [Clears unreadable-Card diagnostics when repaired Cards are logically deleted](#firestore-card-replica-14) |
| FIRESTORE-CARD-REPLICA-15 | batch | 異常系 | [Clears anonymous Cards and unreadable-data diagnostics after physical deletion](#firestore-card-replica-15) |
| FIRESTORE-CARD-REPLICA-16 | read | 正常系 | [Anonymous: switches from UID A to UID B without old Cards, diagnostics or notifications](#firestore-card-replica-16) |
| FIRESTORE-CARD-REPLICA-17 | read | 正常系 | [Anonymous: calls ready without reprocessing Card A on metadata-only notifications](#firestore-card-replica-17) |

<a id="firestore-card-replica-01"></a>

### FIRESTORE-CARD-REPLICA-01 Regular: resumes inclusively with stopped edits, creates and tombstones

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- A regular account has a confirmed local copy.

When:

- Stop, deliver same-boundary additions, edits and tombstones, then clear memory and resume.

Then:

- Restore the complete current set, retaining boundary and untouched Cards.

<a id="firestore-card-replica-02"></a>

### FIRESTORE-CARD-REPLICA-02 Rebuilds missing, damaged or incompatible local replicas from confirmed Cards

カテゴリ: `read`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- Confirmed Cards old and new have checkpoint 2000. Independent replica defects are a missing database, a missing old Card, non-string old frontText, metadata version 99, owner UID foreign, or checkpoint 9000 beyond all stored Cards.

When:

- Subscribe again.

Then:

- Both old and new Cards are recovered, checkpoint 2000 is restored, and no subscription error is reported for any replica defect.

<a id="firestore-card-replica-03"></a>

### FIRESTORE-CARD-REPLICA-03 Preserves confirmed Cards across pending and rejected creates, edits and deletions

カテゴリ: `read`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- A regular account has confirmed Cards old and boundary with checkpoint 2000. Independent cases attempt a pending edit, creation, or tombstone before server rejection.

When:

- Issue an offline create, edit, or tombstone that Rules will reject.

Then:

- Neither the pending nor rejected state replaces confirmed data.

When:

- Reconnect so Rules evaluate the pending write.

Then:

- Rules reject the write and both original Cards remain loaded.

When:

- Stop the subscription and restore its confirmed replica.

Then:

- The restored replica contains only the original confirmed Cards.

<a id="firestore-card-replica-04"></a>

### FIRESTORE-CARD-REPLICA-04 Regular: restores confirmed state after pending, stop, reject, restart

カテゴリ: `read`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- A change is awaiting server confirmation.

When:

- Stop the subscription and reconnect while the invalid edit is pending.

Then:

- Rules reject the edit before the subscription restarts.

When:

- Resume after discarding the in-memory Cards.

Then:

- Restore the previously confirmed Card in both memory and replica.

<a id="firestore-card-replica-05"></a>

### FIRESTORE-CARD-REPLICA-05 Recovers the complete unapplied Card window after malformed data is repaired

カテゴリ: `read`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- An update includes an invalid card.

When:

- Resume into the malformed window, reconnecting after the cached result for that row.

Then:

- Validation reports the malformed Card while the preceding data and checkpoint remain intact.

When:

- Repair the invalid document online, while the device is offline, or while a write that Rules reject is pending.

Then:

- All previously unapplied changes become visible together.

<a id="firestore-card-replica-06"></a>

### FIRESTORE-CARD-REPLICA-06 Regular: cancels a restoring owner before switching UID

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- A previous owner's card data is still being restored.

When:

- Cancel a restoring subscription and switch to a different owner.

Then:

- Load only the new owner's Card without completing the canceled owner's readiness.

<a id="firestore-card-replica-07"></a>

### FIRESTORE-CARD-REPLICA-07 Regular: aborts Card and checkpoint changes together

カテゴリ: `read`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- Confirmed cards and their last update time are saved together.

When:

- Save confirmed Cards while the metadata transaction is forced to abort.

Then:

- Reject the save and retain the previous replica and checkpoint.

When:

- Clear memory and restore the replica after the aborted transaction.

Then:

- The previous data and timestamp remain consistent.

<a id="firestore-card-replica-08"></a>

### FIRESTORE-CARD-REPLICA-08 Processes one changed Card while preserving the other 999 Cards

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- Independent regular-account and anonymous-account cases load Card A, Card B, and 998 other Cards.

When:

- Deliver a confirmed remote edit to Card A only.

Then:

- Only Card A is parsed and applied while the other 999 Cards retain their identities.

<a id="firestore-card-replica-09"></a>

### FIRESTORE-CARD-REPLICA-09 Regular: keeps the checkpoint unchanged for cached and pending snapshots

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- A confirmed update time exists.

When:

- Clear memory, restore the cached subscription and request an offline edit.

Then:

- Keep the confirmed checkpoint and Card values while the edit is pending.

When:

- Reconnect and await confirmation of the offline edit.

Then:

- The newly confirmed edit becomes visible.

<a id="firestore-card-replica-10"></a>

### FIRESTORE-CARD-REPLICA-10 Regular: applies FSRS only after the server acknowledgement

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- A regular account has an unrated Card and a confirmed local checkpoint.

When:

- Go offline and request an FSRS update before reconnecting below.

Then:

- Memory and replica retain the unrated confirmed state while the write is pending.

When:

- Reconnect and await acknowledgment of the FSRS write.

Then:

- Only the confirmed rating changes the card's learning state.

<a id="firestore-card-replica-11"></a>

### FIRESTORE-CARD-REPLICA-11 Anonymous: creates, edits, restores and tombstones Card A offline without a replica

カテゴリ: `batch`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- An anonymous user is offline.

When:

- Start the Card subscription and wait for initial readiness.

Then:

- The initial subscription contains no Cards.

When:

- Create Card A while the anonymous SDK is offline.

Then:

- Display Card A with the created text.

When:

- Edit Card A without reconnecting.

Then:

- Card A displays its edited local text.

When:

- Stop the subscription, clear memory and restore from the anonymous SDK cache.

Then:

- The anonymous SDK cache restores the edited Card text.

When:

- Logically delete Card A offline.

Then:

- Hide Card A without creating a replica database.

<a id="firestore-card-replica-12"></a>

### FIRESTORE-CARD-REPLICA-12 Completes anonymous readiness while isolating all unreadable Cards

カテゴリ: `read`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- The only cached anonymous Card either omits fsrs or stores fsrs as an empty object. Each malformed state is an independent input.

When:

- Load the initial result.

Then:

- Loading completes with no valid cards and reports the invalid data.

<a id="firestore-card-replica-13"></a>

### FIRESTORE-CARD-REPLICA-13 Repairs and re-isolates anonymous Card data without reverting another Card

カテゴリ: `batch`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- Anonymous Card A either omits fsrs or stores an empty FSRS object. Each unreadable state is tested independently while Card B has valid content.

When:

- Repair Card A and add Card B in the same notification.

Then:

- Display A and B without an invalid-Card diagnostic.

When:

- Re-isolate Card A while publishing Card B's update.

Then:

- Display only changed B and diagnose only A without repairing its saved FSRS.

When:

- Repair Card A a second time.

Then:

- Restore A without reverting B or retaining diagnostics.

<a id="firestore-card-replica-14"></a>

### FIRESTORE-CARD-REPLICA-14 Clears unreadable-Card diagnostics when repaired Cards are logically deleted

カテゴリ: `batch`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- Anonymous Card A either omits fsrs or stores an empty FSRS object, while Card B is valid. Each unreadable A state is an independent input.

When:

- Logically delete Card B.

Then:

- Hide B, preserve its tombstone and retain A's diagnostic.

When:

- Repair Card A.

Then:

- Display A and clear its diagnostic.

When:

- Re-isolate Card A with the same damaged FSRS.

Then:

- Hide A and restore its diagnostic.

When:

- Replace the re-isolated Card A with a valid tombstone.

Then:

- Clear A's diagnostic while keeping it hidden and preserving its tombstone.

<a id="firestore-card-replica-15"></a>

### FIRESTORE-CARD-REPLICA-15 Clears anonymous Cards and unreadable-data diagnostics after physical deletion

カテゴリ: `batch`

区分: 異常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- Anonymous Card A either omits fsrs or stores an empty FSRS object, while Card B is valid. Each invalid state is tested independently.

When:

- Physically delete A and B together through the external Rules-disabled setup context.

Then:

- The removed cards and their diagnostics disappear.

<a id="firestore-card-replica-16"></a>

### FIRESTORE-CARD-REPLICA-16 Anonymous: switches from UID A to UID B without old Cards, diagnostics or notifications

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- Two anonymous users have different cached cards.

When:

- Change the active user.

Then:

- Display only UID B's Card and clear UID A's diagnostics.

When:

- Deliver a late update for UID A and wait for arrival on its old receiving SDK.

Then:

- Only the new account's cards and warnings remain.

<a id="firestore-card-replica-17"></a>

### FIRESTORE-CARD-REPLICA-17 Anonymous: calls ready without reprocessing Card A on metadata-only notifications

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts with a saved Deck and no Cards in memory.
- A valid anonymous card is already visible.

When:

- Receive a metadata-only update.

Then:

- Readiness is signaled and card content remains unchanged.
