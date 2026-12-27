# Card Firestore Integration テスト仕様書

## 目的

Check card creation, partial edits, import retries and logical deletion through the persistence adapter. [CARD-MANAGEMENT-01](../../e2e/card-management.md#card-management-01) [CARD-MANAGEMENT-02](../../e2e/card-management.md#card-management-02) [CARD-MANAGEMENT-05](../../e2e/card-management.md#card-management-05) [DECK-IMPORT-03](../../e2e/deck-import.md#deck-import-03) [AGENTS](./AGENTS.md#共通前提)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-CARD-01 | write | 正常系 | [Should create a card](#firestore-card-01) |
| FIRESTORE-CARD-02 | write | 正常系 | [Updates a card through editing](#firestore-card-02) |
| FIRESTORE-CARD-03 | write | 正常系 | [Excludes personal study fields from new Card writes](#firestore-card-03) |
| FIRESTORE-CARD-04 | write | 正常系 | [Preserves a rated Card when retrying a prepared create](#firestore-card-04) |
| FIRESTORE-CARD-05 | batch | 異常系 | [Reports failed imported Cards while persisting valid Cards](#firestore-card-05) |
| FIRESTORE-CARD-06 | write | 異常系 | [Does not recreate an existing Card deleted after import planning](#firestore-card-06) |
| FIRESTORE-CARD-07 | write | 正常系 | [Should logical-remove a card](#firestore-card-07) |
| FIRESTORE-CARD-08 | read | 正常系 | [Should exists a card](#firestore-card-08) |

<a id="firestore-card-01"></a>

### FIRESTORE-CARD-01 Should create a card

カテゴリ: `write`

区分: 正常系

Given:

- An owned deck and a new card with front text, back text, empty tags and a unique key are available.

When:

- Create the card with extra session fields.

Then:

- Content, owner, key and timestamps are saved with null deletion and learning state, excluding session fields.

<a id="firestore-card-02"></a>

### FIRESTORE-CARD-02 Updates a card through editing

カテゴリ: `write`

区分: 正常系

Given:

- An owned rated card has saved content and a creation time.

When:

- Change its front to Updated without supplying learning data.

Then:

- Only the front and server update time change.

<a id="firestore-card-03"></a>

### FIRESTORE-CARD-03 Excludes personal study fields from new Card writes

カテゴリ: `write`

区分: 正常系

Given:

- An owned deck and new card include retired study fields.

When:

- Create the card.

Then:

- Retired personal study fields are omitted.

<a id="firestore-card-04"></a>

### FIRESTORE-CARD-04 Preserves a rated Card when retrying a prepared create

カテゴリ: `write`

区分: 正常系

Given:

- Save the initial Card under the owner's Deck, then rate it before retrying creation.
- Confirm initial creation before preparing the rated Card.

When:

- Retry creation with the same Card ID and original input.

Then:

- Preserve all rated values, including FSRS and timestamps.

<a id="firestore-card-05"></a>

### FIRESTORE-CARD-05 Reports failed imported Cards while persisting valid Cards

カテゴリ: `batch`

区分: 異常系

Given:

- An owned Deck and separate new IDs for valid and invalid imported Cards.

When:

- Create both Cards independently and wait for both outcomes before reporting failure.

Then:

- Report the failure, retain the valid Card, and confirm the invalid ID is absent on the server.

<a id="firestore-card-06"></a>

### FIRESTORE-CARD-06 Does not recreate an existing Card deleted after import planning

カテゴリ: `write`

区分: 異常系

Given:

- A planned import targets a card that has since been deleted.

When:

- Save the planned edit.

Then:

- Read back the owner's Cards and retain the existing deletion marker.

<a id="firestore-card-07"></a>

### FIRESTORE-CARD-07 Should logical-remove a card

カテゴリ: `write`

区分: 正常系

Given:

- A card exists under an owned deck.

When:

- Delete the card.

Then:

- The document remains with a numeric deletion time.

<a id="firestore-card-08"></a>

### FIRESTORE-CARD-08 Should exists a card

カテゴリ: `read`

区分: 正常系

Given:

- Create the owner's Card; getDoc waits for its pending writes before reading.

When:

- Read the created Card by ID inside the following assertion.

Then:

- The document exists.
