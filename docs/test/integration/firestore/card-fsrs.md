# Card Fsrs Firestore Integration テスト仕様書

## 目的

Check that subscriptions deliver the correct learning state and reject unreadable records.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-CARD-FSRS-01 | write | 正常系 | [Restores null and rated Cards through one subscription](#firestore-card-fsrs-01) |
| FIRESTORE-CARD-FSRS-02 | read | 正常系 | [Restores only the active UID and clears Cards on stop](#firestore-card-fsrs-02) |
| FIRESTORE-CARD-FSRS-03 | read | 異常系 | [Rejects unreadable persisted FSRS without exposing partial Card data](#firestore-card-fsrs-03) |
| FIRESTORE-CARD-FSRS-04 | write | 正常系 | [Hides deleted Card state without changing other Cards](#firestore-card-fsrs-04) |
| FIRESTORE-CARD-FSRS-05 | read | 異常系 | [Surfaces a denied subscription](#firestore-card-fsrs-05) |
| FIRESTORE-CARD-FSRS-06 | write | 正常系 | [Preserves offline deletion after reconnect](#firestore-card-fsrs-06) |

<a id="firestore-card-fsrs-01"></a>

### FIRESTORE-CARD-FSRS-01 Restores null and rated Cards through one subscription

カテゴリ: `write`

区分: 正常系

Given:

- Reset the project, authenticate a unique owner and seed that owner's Deck with Rules disabled.
- The owner has a saved unrated Card.

When:

- Subscribe to Cards for the active owner.

Then:

- The initial Card has no FSRS state.

When:

- Save a rated FSRS state through the Card API.

Then:

- The existing subscription delivers the saved rating and update time.

<a id="firestore-card-fsrs-02"></a>

### FIRESTORE-CARD-FSRS-02 Restores only the active UID and clears Cards on stop

カテゴリ: `read`

区分: 正常系

Given:

- Reset the project, authenticate a unique owner and seed that owner's Deck with Rules disabled.
- Two owners have distinct learning states.

When:

- Subscribe to Cards for the active owner.

Then:

- Only the active owner's Card and FSRS state are visible.

When:

- Stop the active Card subscription.

Then:

- The stopped subscription clears its received Cards.

<a id="firestore-card-fsrs-03"></a>

### FIRESTORE-CARD-FSRS-03 Rejects unreadable persisted FSRS without exposing partial Card data

カテゴリ: `read`

区分: 異常系

Given:

- Reset the project, authenticate a unique owner and seed that owner's Deck with Rules disabled.
- Independent persisted FSRS inputs are an empty object, an extra field, difficulty 0 or 11, state new, stability 0, Infinity or NaN, dueAt -1 or 253402300800000, lastReviewedAt 1.5, reps 0, lapses greater than reps, learningSteps 0.5, or scheduledDays 36501.

When:

- Start a subscription with the invalid persisted FSRS fixture.

Then:

- Report the invalid state and leave Cards empty.

<a id="firestore-card-fsrs-04"></a>

### FIRESTORE-CARD-FSRS-04 Hides deleted Card state without changing other Cards

カテゴリ: `write`

区分: 正常系

Given:

- Reset the project, authenticate a unique owner and seed that owner's Deck with Rules disabled.
- An active card and a card marked as deleted have learning state.

When:

- Logically delete the first Card through the Card API.

Then:

- The deleted card is absent and the other state is unchanged.

<a id="firestore-card-fsrs-05"></a>

### FIRESTORE-CARD-FSRS-05 Surfaces a denied subscription

カテゴリ: `read`

区分: 異常系

Given:

- Reset the project, authenticate a unique owner and seed that owner's Deck with Rules disabled.
- The current user cannot read another owner's cards.

When:

- Subscribe using an unauthorized owner.

Then:

- Report the denied subscription.

<a id="firestore-card-fsrs-06"></a>

### FIRESTORE-CARD-FSRS-06 Preserves offline deletion after reconnect

カテゴリ: `write`

区分: 正常系

Given:

- Reset the project, authenticate a unique owner and seed that owner's Deck with Rules disabled.
- A card is available before the connection is lost.

When:

- Go offline and request deletion of the subscribed Card.

Then:

- The confirmed Card remains visible and deletion has not completed offline.

When:

- Reconnect and await the server-confirmed deletion.

Then:

- The deletion is retained and the card stays hidden.
