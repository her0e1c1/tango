# Subscriptions Firestore Integration テスト仕様書

## 目的

Check the initial delivery of decks and cards and the effect of subsequent changes and cancellation. [snapshot](./snapshot.md) [FIRESTORE-SNAPSHOT-09](./snapshot.md#firestore-snapshot-09) [PLAYWRIGHT-CARD-LIST-42](../playwright/card-list.md#playwright-card-list-42) [DECK-MANAGEMENT-01](../../e2e/deck-management.md#deck-management-01) [AGENTS](./AGENTS.md#共通前提) [incremental-sync](./incremental-sync.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-SUBSCRIPTIONS-01 | read | 正常系 | [Loads Card content from the initial snapshot](#firestore-subscriptions-01) |
| FIRESTORE-SUBSCRIPTIONS-02 | batch | 正常系 | [Delivers initial, update, and delete snapshots without a cursor](#firestore-subscriptions-02) |
| FIRESTORE-SUBSCRIPTIONS-03 | read | 正常系 | [Stops changing stores after unsubscribe](#firestore-subscriptions-03) |

<a id="firestore-subscriptions-01"></a>

### FIRESTORE-SUBSCRIPTIONS-01 Loads Card content from the initial snapshot

カテゴリ: `read`

区分: 正常系

Given:

- The client has no Cards or Decks in memory.
- An owned card exists.

When:

- Subscribe to the prepared owner's Card content.

Then:

- The initial result contains the saved card text.

<a id="firestore-subscriptions-02"></a>

### FIRESTORE-SUBSCRIPTIONS-02 Delivers initial, update, and delete snapshots without a cursor

カテゴリ: `batch`

区分: 正常系

Given:

- The client has no Cards or Decks in memory.
- The owner subscribes to decks and cards.

| Initial state | Change | Visible result |
| --- | --- | --- |
| Empty | Create a deck and card | Both IDs appear |
| Both received | Rename the deck and change the card front | Both show Updated |
| Both received | Logically delete both | Both IDs disappear |

When:

- Create the owned Deck.

Then:

- The Deck subscription receives the created Deck.

When:

- Create the Card in the received Deck.

Then:

- The Card subscription receives the created Card.

When:

- Edit both the Deck name and Card front text to Updated.

Then:

- Both subscriptions deliver the Updated display values.

When:

- Logically delete both the Card and its Deck.

Then:

- Both deleted identities disappear without subscription errors.

<a id="firestore-subscriptions-03"></a>

### FIRESTORE-SUBSCRIPTIONS-03 Stops changing stores after unsubscribe

カテゴリ: `read`

区分: 正常系

Given:

- The client has no Cards or Decks in memory.
- A subscription has delivered initial data.

When:

- Stop both subscriptions and edit their saved Deck and Card.

Then:

- Preserve the previously received Before stop values without notifying errors.
