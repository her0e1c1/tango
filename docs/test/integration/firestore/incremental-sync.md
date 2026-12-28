# Incremental Sync Firestore Integration テスト仕様書

## 目的

Check that successive updates and resumed subscriptions retain every unaffected document. [AGENTS](./AGENTS.md#共通前提) [persistence](../../e2e/persistence.md) [snapshot](./snapshot.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-INCREMENTAL-SYNC-01 | read | 正常系 | [Merges consecutive snapshots without losing unchanged or same-timestamp documents](#firestore-incremental-sync-01) |
| FIRESTORE-INCREMENTAL-SYNC-02 | batch | 正常系 | [Hides remotely deleted Cards or their parent Deck while preserving unrelated Cards](#firestore-incremental-sync-02) |
| FIRESTORE-INCREMENTAL-SYNC-03 | read | 正常系 | [Receives stopped changes when subscribing again](#firestore-incremental-sync-03) |

<a id="firestore-incremental-sync-01"></a>

### FIRESTORE-INCREMENTAL-SYNC-01 Merges consecutive snapshots without losing unchanged or same-timestamp documents

カテゴリ: `read`

区分: 正常系

Given:

- Two independent clients have access to the same account.
- Start with empty subscriptions, then load Decks and Cards created in one remote batch.

When:

- Remotely edit Card A after receiving the same-timestamp batch.

Then:

- Card A receives its first edit.

When:

- Remotely edit Card B in the next snapshot.

Then:

- Both Card identities and A's preceding edit survive B's update.

<a id="firestore-incremental-sync-02"></a>

### FIRESTORE-INCREMENTAL-SYNC-02 Hides remotely deleted Cards or their parent Deck while preserving unrelated Cards

カテゴリ: `batch`

区分: 正常系

Given:

- Two independent clients have access to the same account.
- Save two Decks with one Card each and receive both Cards before deleting either row's target.

When:

- Delete a card or its parent on another client.

Then:

- Deleted content disappears while unrelated data remains.

<a id="firestore-incremental-sync-03"></a>

### FIRESTORE-INCREMENTAL-SYNC-03 Receives stopped changes when subscribing again

カテゴリ: `read`

区分: 正常系

Given:

- Two independent clients have access to the same account.
- Receive Cards A, B and unchanged before stopping their subscription.

When:

- Stop, edit A, tombstone B and add C remotely, then subscribe again.

Then:

- Current cards are delivered without duplicates or lost edits.
