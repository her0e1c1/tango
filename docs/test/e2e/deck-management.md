# Deck Management E2E テスト仕様書

## 目的

Check creating, editing and deleting decks and the visibility of their cards.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| DECK-MANAGEMENT-05 | write | 正常系 | [Creates one empty remote Deck without a local duplicate](#deck-management-05) |
| DECK-MANAGEMENT-07 | write | 正常系 | [Creates one empty local-only Deck without a remote duplicate](#deck-management-07) |
| DECK-MANAGEMENT-01 | write | 正常系 | [Persists edited fields across reload without changing legacy settings](#deck-management-01) |
| DECK-MANAGEMENT-02 | batch | 正常系 | [Deletes one Deck and preserves unrelated Deck data](#deck-management-02) |
| DECK-MANAGEMENT-08 | batch | 正常系 | [Keeps an anonymous Deck deleted across an immediate reload](#deck-management-08) |
| DECK-MANAGEMENT-06 | write | 異常系 | [Rolls back a rejected remote create without locking the form](#deck-management-06) |
| DECK-MANAGEMENT-04 | batch | 異常系 | [Retries the same Deck deletion after Firestore rollback](#deck-management-04) |

<a id="deck-management-05"></a>

### DECK-MANAGEMENT-05 Creates one empty remote Deck without a local duplicate

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- A linked account ready to create a deck

When:

- Enter a new deck name and category

Then:

- Legacy settings are not offered

When:

- Create the remote deck

Then:

- An empty deck opens with creation feedback

When:

- Return home and reload

Then:

- Exactly one empty deck is saved with the requested category

When:

- Reopen the created deck editor

Then:

- Its saved name and category are restored

<a id="deck-management-07"></a>

### DECK-MANAGEMENT-07 Creates one empty local-only Deck without a remote duplicate

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous account ready to create a deck

When:

- Enter a new deck name and category

Then:

- No per-deck storage mode is offered

When:

- Create the local deck

Then:

- One empty deck opens with creation feedback

When:

- Return home and reload

Then:

- The empty deck appears once

When:

- Open the created deck

Then:

- It stays empty without a remote duplicate

<a id="deck-management-01"></a>

### DECK-MANAGEMENT-01 Persists edited fields across reload without changing legacy settings

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A saved deck with legacy settings and cards

When:

- Edit its name and category

Then:

- Legacy settings are not offered for editing

When:

- Save the deck changes

Then:

- Updated-deck feedback appears on the deck list

When:

- Reload and reopen the deck editor

Then:

- Edited fields persist while legacy settings and cards stay intact

<a id="deck-management-02"></a>

### DECK-MANAGEMENT-02 Deletes one Deck and preserves unrelated Deck data

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`multi-study-sessions`](./fixture/multi-study-sessions.yaml)
- Two decks with independent cards and study sessions

When:

- Confirm deletion of the first deck

Then:

- The delete dialog closes with success feedback

When:

- Reload the deck list

Then:

- The deleted deck remains absent

When:

- Open its old deck route

Then:

- The deleted deck cannot be opened

When:

- Return to the deck list

Then:

- The other deck and its study session remain available

When:

- Open the other deck's cards

Then:

- Only its original cards are listed with unchanged front and back text

<a id="deck-management-08"></a>

### DECK-MANAGEMENT-08 Keeps an anonymous Deck deleted across an immediate reload

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous account with a deck created in this browser

When:

- Delete the deck and reload as soon as success is reported

Then:

- The deck stays deleted

<a id="deck-management-06"></a>

### DECK-MANAGEMENT-06 Rolls back a rejected remote create without locking the form

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- A linked account ready for a rejected deck creation

When:

- Enter the new deck details with a write failure prepared

Then:

- Legacy settings remain unavailable

When:

- Submit deck creation

Then:

- The injected write rejection completes
- The form explains the failure, keeps the input and can be submitted again

When:

- Remove the injected fault

Then:

- No matching remote deck was created

When:

- Return to the deck list

Then:

- The loaded list shows no failed deck creation

<a id="deck-management-04"></a>

### DECK-MANAGEMENT-04 Retries the same Deck deletion after Firestore rollback

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- A deck deletion dialog with an injected write failure

When:

- Confirm deck deletion

Then:

- The injected rejection completes after the dialog closes

When:

- Remove the fault and retry deletion of the same deck

Then:

- Deletion succeeds with no error

When:

- Open the deleted deck route

Then:

- The deck is unavailable

When:

- Return to the deck list

Then:

- The deleted session cannot be continued
