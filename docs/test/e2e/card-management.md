# Card Management E2E テスト仕様書

## 目的

Check creation, editing and deletion of cards through the deck list and card forms.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| CARD-MANAGEMENT-05 | write | 正常系 | [Creates one remote Card and keeps it across reload](#card-management-05) |
| CARD-MANAGEMENT-06 | write | 正常系 | [Creates one local Card and keeps it across reload](#card-management-06) |
| CARD-MANAGEMENT-01 | write | 正常系 | [Persists edited front, back, and tags across reload](#card-management-01) |
| CARD-MANAGEMENT-02 | write | 正常系 | [Deletes a Card and does not reload it as active](#card-management-02) |
| CARD-MANAGEMENT-07 | write | 異常系 | [Retries a rejected remote Card create without duplicates](#card-management-07) |
| CARD-MANAGEMENT-04 | write | 異常系 | [Retries the same Card edit after Firestore rollback](#card-management-04) |
| CARD-MANAGEMENT-08 | write | 異常系 | [Retries the same Card deletion after Firestore rollback](#card-management-08) |

<a id="card-management-05"></a>

### CARD-MANAGEMENT-05 Creates one remote Card and keeps it across reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A remote deck ready for card creation

When:

- Open card creation and enter both sides and tags

Then:

- Creation completes with success feedback

When:

- Reload the card list

Then:

- Exactly one remote card retains its text, tags and identity

<a id="card-management-06"></a>

### CARD-MANAGEMENT-06 Creates one local Card and keeps it across reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck ready for card creation

When:

- Open card creation and enter both sides

Then:

- Creation completes with success feedback

When:

- Reload the deck card list

Then:

- The local card survives reload

When:

- Open the card editor and export the deck

Then:

- The local card retains its fields without remote persistence

<a id="card-management-01"></a>

### CARD-MANAGEMENT-01 Persists edited front, back, and tags across reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A saved card with text, tags and learning progress

When:

- Edit both sides and tags and save the Card

Then:

- The deck opens with update feedback

When:

- Reload and reopen the card front editor

Then:

- The edited front text is restored

When:

- Switch to the back-text editor

Then:

- The edited back text is restored

When:

- Open the saved tags

Then:

- Tags are restored without changing identity or learning progress

<a id="card-management-02"></a>

### CARD-MANAGEMENT-02 Deletes a Card and does not reload it as active

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-card`](./fixture/remote-deck-with-card.yaml)
- A card with its deletion dialog open

When:

- Confirm card deletion

Then:

- The dialog closes with deletion feedback

When:

- Reload the deck card list

Then:

- The card is absent and its deletion remains saved

<a id="card-management-07"></a>

### CARD-MANAGEMENT-07 Retries a rejected remote Card create without duplicates

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A remote deck ready for a rejected card creation

When:

- Open card creation

Then:

- The deck-specific creation form is active

When:

- Reject the initial Card creation

Then:

- The injected creation rejection completes

When:

- Remove the fault and retry creating the card from a fresh form

Then:

- Creation succeeds with feedback and no error

When:

- Reload the deck card list

Then:

- Exactly one card is saved with the requested contents

<a id="card-management-04"></a>

### CARD-MANAGEMENT-04 Retries the same Card edit after Firestore rollback

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A saved card ready for an edit retry

When:

- Open the card editor

Then:

- The card edit route is active

When:

- Reject the next write while saving changed card text

Then:

- The injected edit rejection completes

When:

- Remove the fault and retry the same text edit

Then:

- The edit saves with success feedback and no error

When:

- Reload the deck card list

Then:

- The changed front text survives reload

When:

- Open the changed card answer

Then:

- The changed back text survives and identity and learning fields are preserved

<a id="card-management-08"></a>

### CARD-MANAGEMENT-08 Retries the same Card deletion after Firestore rollback

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`remote-deck-with-card`](./fixture/remote-deck-with-card.yaml)
- A card deletion dialog with an injected write failure

When:

- Confirm card deletion

Then:

- The injected rejection completes after the dialog closes

When:

- Remove the fault and retry deleting the same card

Then:

- The retry dialog closes after server acceptance

When:

- Reload the card list

Then:

- The card remains deleted
