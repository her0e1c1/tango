# Card Filter Firestore Integration テスト仕様書

## 目的

Check that tag choices and Any or All matching persist independently per deck and browsing mode. [card-list](../playwright/card-list.md) [deck-view](../playwright/deck-view.md) [CARD-LIST-ACTIONS-01](../../e2e/card-list-actions.md#card-list-actions-01) [AGENTS](./AGENTS.md#共通前提)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-CARD-FILTER-01 | read | 正常系 | [Restores independent empty browsing defaults without changing saved data](#firestore-card-filter-01) |
| FIRESTORE-CARD-FILTER-02 | write | 正常系 | [Persists and restores selected browsing tags and matching modes](#firestore-card-filter-02) |
| FIRESTORE-CARD-FILTER-03 | write | 正常系 | [Replaces selections without changing study data](#firestore-card-filter-03) |
| FIRESTORE-CARD-FILTER-04 | write | 正常系 | [Persists cleared filters without changing study data](#firestore-card-filter-04) |
| FIRESTORE-CARD-FILTER-05 | write | 正常系 | [Changes one Deck filter without changing other Decks](#firestore-card-filter-05) |
| FIRESTORE-CARD-FILTER-06 | write | 正常系 | [Keeps browsing filters when study tags change](#firestore-card-filter-06) |
| FIRESTORE-CARD-FILTER-07 | read | 正常系 | [Delivers independent-client filter changes without changing another Deck](#firestore-card-filter-07) |

<a id="firestore-card-filter-01"></a>

### FIRESTORE-CARD-FILTER-01 Restores independent empty browsing defaults without changing saved data

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts a new Deck subscription with no previously received Decks.
- A deck has no browsing filter, with or without cards.

When:

- Subscribe to the deck.

Then:

- The selection is empty and Any is used independently of study tags.

<a id="firestore-card-filter-02"></a>

### FIRESTORE-CARD-FILTER-02 Persists and restores selected browsing tags and matching modes

カテゴリ: `write`

区分: 正常系

Given:

- The owner starts a new Deck subscription with no previously received Decks.
- The deck has a study filter and the browsing choices in the table.

| Selected tags | Match |
| --- | --- |
| tag-a | Any |
| tag-a, tag-b | All |
| tag-a, tag-b | Any |

When:

- Save the selected browsing tags and matching mode.

Then:

- The saved Deck retains its other fields and contains the selected browsing filter.

When:

- Restore the Deck subscription after clearing previously received Decks.

Then:

- The subscription restores the saved browsing choices.

<a id="firestore-card-filter-03"></a>

### FIRESTORE-CARD-FILTER-03 Replaces selections without changing study data

カテゴリ: `write`

区分: 正常系

Given:

- The owner starts a new Deck subscription with no previously received Decks.
- The deck already has selected browsing tags.

When:

- Replace the selection and read the saved deck.

Then:

- Only the replacement choices are active and study settings are unchanged.

When:

- Restart the Deck subscription after clearing its in-memory state.

Then:

- Related Cards and learning records retain their saved values.

<a id="firestore-card-filter-04"></a>

### FIRESTORE-CARD-FILTER-04 Persists cleared filters without changing study data

カテゴリ: `write`

区分: 正常系

Given:

- The owner starts a new Deck subscription with no previously received Decks.
- A browsing filter and a study filter are active.

When:

- Clear the browsing filter.

Then:

- The saved selection is empty with Any matching and study choices survive.

When:

- Restart the Deck subscription to restore the cleared filter.

Then:

- Related Cards and learning records remain unchanged.

<a id="firestore-card-filter-05"></a>

### FIRESTORE-CARD-FILTER-05 Changes one Deck filter without changing other Decks

カテゴリ: `write`

区分: 正常系

Given:

- The owner starts a new Deck subscription with no previously received Decks.
- Two decks have independent saved filters.

| Change to deck A | Expected filter |
| --- | --- |
| Save tag-c with Any | tag-c, Any |
| Clear | No tags, Any |

When:

- Change or clear the first selection.

Then:

- The changed Deck stores the requested replacement filter.

When:

- Restore subscriptions for the changed and unchanged Decks.

Then:

- Both other Decks retain their original saved data.

<a id="firestore-card-filter-06"></a>

### FIRESTORE-CARD-FILTER-06 Keeps browsing filters when study tags change

カテゴリ: `write`

区分: 正常系

Given:

- The owner starts a new Deck subscription with no previously received Decks.
- The deck has saved browsing and study tags.

When:

- Change the study tags.

Then:

- The browsing filter remains intact.

When:

- Restart the subscription to restore both saved filter types.

Then:

- The changed study tags are restored alongside the unchanged browsing filter.

<a id="firestore-card-filter-07"></a>

### FIRESTORE-CARD-FILTER-07 Delivers independent-client filter changes without changing another Deck

カテゴリ: `read`

区分: 正常系

Given:

- The owner starts a new Deck subscription with no previously received Decks.
- One client is subscribed to a deck.

| Incoming change | Expected filter |
| --- | --- |
| tag-c and tag-d with no matches | tag-c and tag-d, All |
| Clear | No tags, Any |

When:

- Save the browsing filter from an independent client.

Then:

- The subscriber receives the new selection even with zero matches.
