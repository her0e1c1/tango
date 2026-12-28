# Study Answer Firestore Integration テスト仕様書

## 目的

Check recorded answers, learning state and session progress, including partial write failures. [STUDY-ACTIONS-01](../../e2e/study-actions.md#study-actions-01) [STUDY-SESSION-03](../../e2e/study-session.md#study-session-03) [AGENTS](./AGENTS.md#共通前提)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-STUDY-ANSWER-01 | batch | 正常系 | [Save each recall grade with an answer, FSRS, and one session advance](#firestore-study-answer-01) |
| FIRESTORE-STUDY-ANSWER-02 | batch | 異常系 | [Rejects stale positions without another answer](#firestore-study-answer-02) |
| FIRESTORE-STUDY-ANSWER-03 | batch | 正常系 | [Preserves Card content and creation time when rating](#firestore-study-answer-03) |
| FIRESTORE-STUDY-ANSWER-04 | batch | 正常系 | [Records ten answers and completes](#firestore-study-answer-04) |
| FIRESTORE-STUDY-ANSWER-05 | batch | 正常系 | [Preserves answers across abandonment and restart](#firestore-study-answer-05) |
| FIRESTORE-STUDY-ANSWER-06 | batch | 正常系 / 異常系 | [Skips without a state or answer](#firestore-study-answer-06) |
| FIRESTORE-STUDY-ANSWER-07 | batch | 正常系 | [Completes a final skip without an answer](#firestore-study-answer-07) |
| FIRESTORE-STUDY-ANSWER-08 | write | 正常系 | [Saves despite an offline browser flag](#firestore-study-answer-08) |
| FIRESTORE-STUDY-ANSWER-09 | batch | 異常系 | [Preserves earlier writes when session saving fails and rejects changed authentication](#firestore-study-answer-09) |
| FIRESTORE-STUDY-ANSWER-10 | batch | 異常系 | [Keeps the answer and position when the Card write is denied](#firestore-study-answer-10) |
| FIRESTORE-STUDY-ANSWER-11 | read | 正常系 / 異常系 | [Query answers by session, Card, or Deck with required owner scoping](#firestore-study-answer-11) |
| FIRESTORE-STUDY-ANSWER-12 | write | 異常系 | [Rejects an answer owned by another UID](#firestore-study-answer-12) |
| FIRESTORE-STUDY-ANSWER-13 | write | 正常系 | [Leaves payload and references to the application](#firestore-study-answer-13) |
| FIRESTORE-STUDY-ANSWER-14 | batch | 正常系 | [Allows standalone answers without transitions](#firestore-study-answer-14) |
| FIRESTORE-STUDY-ANSWER-15 | batch | 正常系 | [Persist the calculated FSRS state for every supported recall grade](#firestore-study-answer-15) |
| FIRESTORE-STUDY-ANSWER-16 | write | 正常系 / 異常系 | [Enforces session ownership and deletion restrictions across SDK progress writes](#firestore-study-answer-16) |
| FIRESTORE-STUDY-ANSWER-17 | write | 異常系 | [Denies answer updates, overwrites and deletion](#firestore-study-answer-17) |
| FIRESTORE-STUDY-ANSWER-18 | read | 異常系 | [Denies reading missing answer IDs](#firestore-study-answer-18) |
| FIRESTORE-STUDY-ANSWER-19 | batch | 異常系 | [Deny private answer access by foreign, anonymous, and unauthenticated requesters](#firestore-study-answer-19) |
| FIRESTORE-STUDY-ANSWER-20 | batch | 正常系 | [Restores FSRS across edits and skips and advances it after another rating](#firestore-study-answer-20) |
| FIRESTORE-STUDY-ANSWER-21 | batch | 異常系 | [Reject negative, fractional, and out-of-range answer timestamps before persistence](#firestore-study-answer-21) |

<a id="firestore-study-answer-01"></a>

### FIRESTORE-STUDY-ANSWER-01 Save each recall grade with an answer, FSRS, and one session advance

カテゴリ: `batch`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The owner has an active session at its first Card. Independent inputs grade that Card again, hard, good, or easy.

When:

- Save the operation using the selected again, hard, good, or easy grade.

Then:

- One answer is recorded and progress advances once.

<a id="firestore-study-answer-02"></a>

### FIRESTORE-STUDY-ANSWER-02 Rejects stale positions without another answer

カテゴリ: `batch`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- Save this operation once so its original session position is stale.

When:

- Retry the same saved operation inside the rejection assertion.

Then:

- Reject the stale position without adding an answer or increasing FSRS reps.

<a id="firestore-study-answer-03"></a>

### FIRESTORE-STUDY-ANSWER-03 Preserves Card content and creation time when rating

カテゴリ: `batch`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- An existing card has saved content and a creation timestamp.

When:

- Grade it.

Then:

- Study state changes but content and creation time remain intact.

<a id="firestore-study-answer-04"></a>

### FIRESTORE-STUDY-ANSWER-04 Records ten answers and completes

カテゴリ: `batch`

区分: 正常系

関連仕様: [FIRESTORE-STUDY-ANSWER-09](#firestore-study-answer-09) [FIRESTORE-STUDY-ANSWER-10](#firestore-study-answer-10)

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- beforeEach provides the owner's ten-Card session at position zero.

When:

- Answer all ten Cards in order with their corresponding positions and answer times.

Then:

- Ten answers exist and the session is complete.

<a id="firestore-study-answer-05"></a>

### FIRESTORE-STUDY-ANSWER-05 Preserves answers across abandonment and restart

カテゴリ: `batch`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- Save the first answer, abandon its session and prepare a new session with the same Cards.

When:

- Answer the same Card in the new session using its previously saved FSRS.

Then:

- Previous answers are retained.

<a id="firestore-study-answer-06"></a>

### FIRESTORE-STUDY-ANSWER-06 Skips without a state or answer

カテゴリ: `batch`

区分: 正常系 / 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The current card has a following card.

When:

- Skip the current card.

Then:

- Progress advances without an answer or a learning-state change.

When:

- Try rating from the position that preceded the skip.

Then:

- Reject the stale operation.

<a id="firestore-study-answer-07"></a>

### FIRESTORE-STUDY-ANSWER-07 Completes a final skip without an answer

カテゴリ: `batch`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- Only the last card remains.

When:

- Skip it.

Then:

- Study ends without a new answer.

<a id="firestore-study-answer-08"></a>

### FIRESTORE-STUDY-ANSWER-08 Saves despite an offline browser flag

カテゴリ: `write`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The browser reports offline but the storage connection is available.

When:

- Save a rating.

Then:

- Save one answer despite the browser's offline flag.

<a id="firestore-study-answer-09"></a>

### FIRESTORE-STUDY-ANSWER-09 Preserves earlier writes when session saving fails and rejects changed authentication

カテゴリ: `batch`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- Earlier writes can succeed before a session save fails.

When:

- Persist an operation for the locally restored but missing remote session.

Then:

- Report the failure while retaining the successful Card and answer writes.

When:

- Switch the authenticated owner and attempt the previous owner's operation.

Then:

- Completed writes persist and the foreign operation is refused.

<a id="firestore-study-answer-10"></a>

### FIRESTORE-STUDY-ANSWER-10 Keeps the answer and position when the Card write is denied

カテゴリ: `batch`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- A card write is denied.

When:

- Save the operation after the parent Deck's owner has changed.

Then:

- Reject the Card write while retaining its answer and advanced session position.

When:

- Restore the parent owner and retry the same operation.

Then:

- Reject its stale session position without adding another answer.

<a id="firestore-study-answer-11"></a>

### FIRESTORE-STUDY-ANSWER-11 Query answers by session, Card, or Deck with required owner scoping

カテゴリ: `read`

区分: 正常系 / 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The owner has one saved answer. Independent queries filter its sessionId, cardId, or deckId. Card and Deck queries also order answeredAt descending.

When:

- Query answers with uid equal to the owner and the selected sessionId, cardId, or deckId equal to the saved answer's value.

Then:

- The authorized query returns exactly the saved answer ID.

When:

- Attempt the same field query without its required owner constraint.

Then:

- Rules reject the query without the required owner constraint.

<a id="firestore-study-answer-12"></a>

### FIRESTORE-STUDY-ANSWER-12 Rejects an answer owned by another UID

カテゴリ: `write`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The submitted answer belongs to another UID.

When:

- Attempt to create it.

Then:

- The write is refused.

<a id="firestore-study-answer-13"></a>

### FIRESTORE-STUDY-ANSWER-13 Leaves payload and references to the application

カテゴリ: `write`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- An owner provides an answer with application-level payload or reference differences.

When:

- Write the document through the SDK.

Then:

- Authorization does not enforce application-specific sequencing or references.

<a id="firestore-study-answer-14"></a>

### FIRESTORE-STUDY-ANSWER-14 Allows standalone answers without transitions

カテゴリ: `batch`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The current owner supplies an independent answer.

When:

- Create it without changing a session.

Then:

- The write is allowed.

<a id="firestore-study-answer-15"></a>

### FIRESTORE-STUDY-ANSWER-15 Persist the calculated FSRS state for every supported recall grade

カテゴリ: `batch`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- An owned unrated Card is ready for independent again, hard, good, and easy rating inputs.

When:

- Save each selected rating through the application operation.

Then:

- The persisted FSRS exactly matches the operation's calculated state and records one review.

<a id="firestore-study-answer-16"></a>

### FIRESTORE-STUDY-ANSWER-16 Enforces session ownership and deletion restrictions across SDK progress writes

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- A linked owner has an existing session from the shared setup.

When:

- Attempt to transfer its ownership to another UID.

Then:

- Rules reject the ownership change.

When:

- Mark the owned session complete at index one through the SDK.

Then:

- Rules allow the owner's write without enforcing the application's completion sequence.

When:

- Reset the owned session to index zero and an open end reason through the SDK.

Then:

- Rules allow the owner's write without enforcing the application's lifecycle transitions.

When:

- A different linked account attempts to change the session position.

Then:

- Rules reject the foreign account's update.

When:

- The owner attempts to delete the session document.

Then:

- Rules reject physical deletion.

<a id="firestore-study-answer-17"></a>

### FIRESTORE-STUDY-ANSWER-17 Denies answer updates, overwrites and deletion

カテゴリ: `write`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The owner has saved an immutable answer document.

When:

- Attempt to change the recorded answer's rating.

Then:

- Rules reject the update.

When:

- Attempt to overwrite the existing answer document.

Then:

- Rules reject the replacement.

When:

- Attempt to delete the recorded answer document.

Then:

- Rules reject deletion.

<a id="firestore-study-answer-18"></a>

### FIRESTORE-STUDY-ANSWER-18 Denies reading missing answer IDs

カテゴリ: `read`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The requested answer does not exist.

When:

- Read its ID directly.

Then:

- The read is denied.

<a id="firestore-study-answer-19"></a>

### FIRESTORE-STUDY-ANSWER-19 Deny private answer access by foreign, anonymous, and unauthenticated requesters

カテゴリ: `batch`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- An answer belongs to a linked owner and this row selects another user, the anonymous owner, or an unauthenticated caller.

When:

- Read the existing answer directly by ID.

Then:

- Rules reject the unauthorized document read.

When:

- Query the answer collection using the owner's UID.

Then:

- Rules reject the unauthorized collection query.

When:

- Create a new answer document containing that owner's UID.

Then:

- Rules reject the unauthorized write.

<a id="firestore-study-answer-20"></a>

### FIRESTORE-STUDY-ANSWER-20 Restores FSRS across edits and skips and advances it after another rating

カテゴリ: `batch`

区分: 正常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- The owner has an unrated Card and a valid first rating operation.

When:

- Save the first rating and restore its Card document through persistence parsing.

Then:

- The restored learning state matches the saved rating and produces the same next review calculation.

When:

- Edit the Card content, reset the session position, and skip the same Card.

Then:

- The saved learning state is unchanged and no second answer is recorded.

When:

- Parse the saved Card with a malformed FSRS state.

Then:

- Reject the malformed state instead of restoring it.

When:

- Reset the session and save another rating at time 602000.

Then:

- The second rating increments reviews to two while preserving creation time and updating its modification timestamp.

<a id="firestore-study-answer-21"></a>

### FIRESTORE-STUDY-ANSWER-21 Reject negative, fractional, and out-of-range answer timestamps before persistence

カテゴリ: `batch`

区分: 異常系

Given:

- Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
- Independent answer inputs use answeredAt -1, 0.5, or 253402300800000 Unix milliseconds, covering a negative value, a fractional millisecond, and the excluded upper limit.

When:

- Submit the operation with the selected invalid answeredAt value.

Then:

- Reject validation before changing the Card, answer collection, or session.
