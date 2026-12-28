# Deck Firestore Integration テスト仕様書

## 目的

Check deck creation, partial updates and parent-only deletion while preserving child cards. [DECK-MANAGEMENT-01](../../e2e/deck-management.md#deck-management-01) [DECK-MANAGEMENT-02](../../e2e/deck-management.md#deck-management-02) [DECK-MANAGEMENT-05](../../e2e/deck-management.md#deck-management-05) [AGENTS](./AGENTS.md#共通前提)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-DECK-01 | write | 正常系 | [Should create a deck and check if exists](#firestore-deck-01) |
| FIRESTORE-DECK-02 | write | 正常系 | [Should update a deck](#firestore-deck-02) |
| FIRESTORE-DECK-03 | write | 正常系 | [Preserve either legacy line-break setting and both filters through partial Deck edits](#firestore-deck-03) |
| FIRESTORE-DECK-04 | batch | 正常系 | [Tombstones the parent without rewriting child documents](#firestore-deck-04) |
| FIRESTORE-DECK-05 | batch | 正常系 | [Tombstones an empty Deck](#firestore-deck-05) |
| FIRESTORE-DECK-06 | write | 異常系 | [Leaves the parent and children unchanged when deleting the parent is forbidden](#firestore-deck-06) |
| FIRESTORE-DECK-07 | write | 正常系 | [Reads and edits a legacy Deck without exposing or changing isPublic](#firestore-deck-07) |

<a id="firestore-deck-01"></a>

### FIRESTORE-DECK-01 Should create a deck and check if exists

カテゴリ: `write`

区分: 正常系

Given:

- A new deck has a name, owner and obsolete fields.

When:

- Create the deck.

Then:

- The deck exists with valid timestamps, isPublic: false for earlier app versions, and without obsolete fields.

<a id="firestore-deck-02"></a>

### FIRESTORE-DECK-02 Should update a deck

カテゴリ: `write`

区分: 正常系

Given:

- An owned deck already exists.

When:

- Edit its name and category.

Then:

- The changed fields are saved under the original identity.

<a id="firestore-deck-03"></a>

### FIRESTORE-DECK-03 Preserve either legacy line-break setting and both filters through partial Deck edits

カテゴリ: `write`

区分: 正常系

Given:

- Independent Deck inputs set convertToBr false or true, category language, study tags [study] with All matching, and browsing tags [browse] with Any matching.

When:

- Subscribe to the saved Deck before applying the partial edit.

Then:

- The subscription receives the saved false or true convertToBr value, original category, and independent study and browsing filters.

When:

- Partially edit the subscribed Deck name to updated and category to math, omitting convertToBr and both filters.

Then:

- The subscription reflects the new values while preserving the creation time, legacy flag and both filters.

<a id="firestore-deck-04"></a>

### FIRESTORE-DECK-04 Tombstones the parent without rewriting child documents

カテゴリ: `batch`

区分: 正常系

関連仕様: [FIRESTORE-INCREMENTAL-SYNC-02](./incremental-sync.md#firestore-incremental-sync-02)

Given:

- Two active child cards belong to the target deck and another deck also has a card.

When:

- Delete the target deck.

Then:

- Only the parent receives a deletion time and all child and unrelated documents keep their contents.

<a id="firestore-deck-05"></a>

### FIRESTORE-DECK-05 Tombstones an empty Deck

カテゴリ: `batch`

区分: 正常系

Given:

- An existing deck has no cards.

When:

- Delete the deck.

Then:

- The parent document remains with a deletion time.

<a id="firestore-deck-06"></a>

### FIRESTORE-DECK-06 Leaves the parent and children unchanged when deleting the parent is forbidden

カテゴリ: `write`

区分: 異常系

Given:

- Another account owns the active Deck and two active Cards, with every saved value recorded.

When:

- Attempt the public parent-only deletion with the unauthorized account.

Then:

- Rules reject the operation and every original parent and child value remains unchanged.

<a id="firestore-deck-07"></a>

### FIRESTORE-DECK-07 Reads and edits a legacy Deck without exposing or changing isPublic

カテゴリ: `write`

区分: 正常系

Given:

- Two independent clients have access to the same account.
- A Deck saved before visibility was removed still stores isPublic: true.

When:

- Subscribe to the owner's Decks.

Then:

- The application Deck carries no visibility field.

When:

- The owner renames the Deck through the Entity operation.

Then:

- Rules accept the edit and the untouched legacy field stays on the server.
