# Persistence E2E テスト仕様書

## 目的

Check reloads, offline edits and eventual synchronization between independent browsers. [FIRESTORE-RULES-STUDY-SESSION-02](../integration/firestore/rules-study-session.md#firestore-rules-study-session-02) [FIRESTORE-RULES-DECK-01](../integration/firestore/rules-deck.md#firestore-rules-deck-01) [FIRESTORE-RULES-CARD-01](../integration/firestore/rules-card.md#firestore-rules-card-01) [STUDY-SESSION-07](./study-session.md#study-session-07) [STUDY-SESSION-12](./study-session.md#study-session-12) [AGENTS](./AGENTS.md#保存先の用語) [FIRESTORE-INCREMENTAL-SYNC-02](../integration/firestore/incremental-sync.md#firestore-incremental-sync-02) [FIRESTORE-CARD-07](../integration/firestore/card.md#firestore-card-07) [FIRESTORE-DECK-04](../integration/firestore/deck.md#firestore-deck-04)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PERSISTENCE-01 | read | 正常系 | [Keeps remote Decks and Cards isolated by UID across reloads](#persistence-01) |
| PERSISTENCE-08 | read | 正常系 | [Restores study progress from the SDK cache offline](#persistence-08) |
| PERSISTENCE-05 | batch | 正常系 | [Retains one anonymously created Card after an offline reload](#persistence-05) |
| PERSISTENCE-13 | batch | 正常系 | [Retains an anonymous CSV import after an offline reload without changing existing Cards](#persistence-13) |
| PERSISTENCE-02 | batch | 正常系 | [Syncs an offline cached Card edit after reconnecting](#persistence-02) |
| PERSISTENCE-03 | write | 正常系 | [Reflects a remote Card edit in another open client without reload](#persistence-03) |
| PERSISTENCE-19 | write | 正常系 | [Keeps another client's Card edit when an open editor saves a different field](#persistence-19) |
| PERSISTENCE-20 | write | 正常系 | [Keeps another client's display format when an open Deck editor saves only the name](#persistence-20) |
| PERSISTENCE-04 | batch | 正常系 | [Restores anonymous Deck and Card edits after reload](#persistence-04) |
| PERSISTENCE-06 | batch | 正常系 | [Syncs one offline answer after leaving study and resumes its next Card in another browser](#persistence-06) |
| PERSISTENCE-09 | batch | 正常系 | [Receives remote edits and tombstones after reopening](#persistence-09) |
| PERSISTENCE-12 | batch | 正常系 | [Retains an anonymous offline Card deletion after reload and preserves the other Card](#persistence-12) |
| PERSISTENCE-18 | read | 異常系 | [Tells an anonymous second tab that it cannot save](#persistence-18) |
| PERSISTENCE-07 | batch | 異常系 | [Reloads server data after the SDK cache and Card replica are evicted](#persistence-07) |
| PERSISTENCE-10 | batch | 異常系 | [Starts after reopening one malformed local Cards](#persistence-10) |
| PERSISTENCE-17 | batch | 異常系 | [Starts after reopening all malformed local Cards](#persistence-17) |

<a id="persistence-01"></a>

### PERSISTENCE-01 Keeps remote Decks and Cards isolated by UID across reloads

カテゴリ: `read`

区分: 正常系

Given:

- Fixture: [`two-users`](./fixture/two-users.yaml)
- Two accounts see only their own decks before reload

When:

- Reload both account clients

Then:

- Each client still sees only its own deck

When:

- Open each account deck card list

Then:

- Each client sees only its own cards without browser errors

<a id="persistence-08"></a>

### PERSISTENCE-08 Restores study progress from the SDK cache offline

カテゴリ: `read`

区分: 正常系

Given:

- Fixture: [`google-study-session-middle`](./fixture/google-study-session-middle.yaml)
- The current study card is cached before Firestore becomes unreachable

When:

- Reload study without reaching Firestore

Then:

- The current card and saved session position restore offline

<a id="persistence-05"></a>

### PERSISTENCE-05 Retains one anonymously created Card after an offline reload

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck and its existing Cards are cached

When:

- Disconnect and create a Card with both sides

Then:

- The new Card appears once beside the existing Cards

When:

- Reload while the browser remains offline

Then:

- The created Card and every existing Card retain their contents

<a id="persistence-13"></a>

### PERSISTENCE-13 Retains an anonymous CSV import after an offline reload without changing existing Cards

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous account has an existing cached deck and a valid new CSV

When:

- Disconnect and import two distinct CSV Cards

Then:

- Both imported Cards appear exactly once

When:

- Reload the imported deck while still offline

Then:

- Imported contents persist and existing Cards remain intact

<a id="persistence-02"></a>

### PERSISTENCE-02 Syncs an offline cached Card edit after reconnecting

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A remote deck and card cached and reopened offline

When:

- Edit and submit the card while offline

Then:

- Remote saved text remains unchanged while the edit is pending

Given:

- A fresh online client opens the same remote deck

When:

- Reconnect the client with the pending edit

Then:

- The pending edit completes and appears in that client

When:

- Reload the independent verification client

Then:

- The edit syncs once without duplicating decks or cards

<a id="persistence-03"></a>

### PERSISTENCE-03 Reflects a remote Card edit in another open client without reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- Two isolated browser clients seeded with the same remote card
- Both clients display the original card

When:

- Edit and save the card in the first client

Then:

- The second client receives the same card edit without reload or duplication

<a id="persistence-19"></a>

### PERSISTENCE-19 Keeps another client's Card edit when an open editor saves a different field

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- One client edits a card while another client of the same account lists it

When:

- Another client saves a new front, then the open editor saves only a new back

Then:

- Both clients keep the other client's front and the card holds both edits

<a id="persistence-20"></a>

### PERSISTENCE-20 Keeps another client's display format when an open Deck editor saves only the name

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- Two clients of the same account have the same deck open for editing

When:

- Another client saves a new display format, then the open editor saves only a new name

Then:

- Both clients list the new name and the other client keeps its display format

<a id="persistence-04"></a>

### PERSISTENCE-04 Restores anonymous Deck and Card edits after reload

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck and card ready for local edits

When:

- Edit and save the local deck name

Then:

- Local saving returns to the deck list

When:

- Open the renamed deck and save a changed card front

Then:

- Local card saving returns to its deck

When:

- Reload the card list

Then:

- The local card edit is restored

When:

- Return to the deck list

Then:

- Local edits remain visible without remote records

<a id="persistence-06"></a>

### PERSISTENCE-06 Syncs one offline answer after leaving study and resumes its next Card in another browser

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`google-study-session-middle`](./fixture/google-study-session-middle.yaml)
- A cached unfinished study session and an independent client belong to the same account

When:

- Disconnect, rate Good, and try another rating before leaving study

Then:

- The pending save keeps the server position unchanged

When:

- Leave study, reconnect, and close the original client after synchronization

Then:

- The independent client resumes the next Card in the original session with one saved answer

<a id="persistence-09"></a>

### PERSISTENCE-09 Receives remote edits and tombstones after reopening

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A remote deck with all cards loaded before closing the application

When:

- Leave the application and reopen the deck

Then:

- Every saved card is restored

When:

- Close the app, edit and tombstone cards remotely, then reopen

Then:

- The edit appears, the tombstone is hidden and untouched cards remain

When:

- Close the app, tombstone its deck remotely and reopen home

Then:

- The deleted deck and navigation entry are absent

When:

- Reload the deck list

Then:

- Deck and card tombstones remain effective

<a id="persistence-12"></a>

### PERSISTENCE-12 Retains an anonymous offline Card deletion after reload and preserves the other Card

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck has two cached Cards

When:

- Disconnect and delete only the first Card

Then:

- Only the remaining Card is displayed

When:

- Reload without reconnecting

Then:

- The deletion persists and the remaining Card retains its answer

<a id="persistence-18"></a>

### PERSISTENCE-18 Tells an anonymous second tab that it cannot save

カテゴリ: `read`

区分: 異常系

Given:

- Fixture: [`empty`](./fixture/empty.yaml)
- An anonymous tab shows the deck list

When:

- Open Tango in a second tab of the same browser

Then:

- Only the second tab is blocked with a reload hint that also covers a lack of storage space

<a id="persistence-07"></a>

### PERSISTENCE-07 Reloads server data after the SDK cache and Card replica are evicted

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A remote deck whose cards are loaded into cache

When:

- Evict the SDK cache and card replica, then reopen the deck

Then:

- All cards are reloaded from the server

<a id="persistence-10"></a>

### PERSISTENCE-10 Starts after reopening one malformed local Cards

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck whose healthy cards survived their initial reload

When:

- Corrupt the selected cached card states and reopen home

Then:

- Startup preserves the deck and displays a recovery warning

When:

- Open the affected deck

Then:

- Only healthy cards remain available

When:

- Reload the affected card list

Then:

- Healthy cards and the warning restore with non-overlapping layout

When:

- Repair a quarantined card in cache and reopen the deck

Then:

- The repaired card returns and the warning reflects remaining invalid cards

<a id="persistence-17"></a>

### PERSISTENCE-17 Starts after reopening all malformed local Cards

カテゴリ: `batch`

区分: 異常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck whose healthy cards survived their initial reload

When:

- Corrupt the selected cached card states and reopen home

Then:

- Startup preserves the deck and displays a recovery warning

When:

- Open the affected deck

Then:

- Only healthy cards remain available

When:

- Reload the affected card list

Then:

- Healthy cards and the warning restore with non-overlapping layout

When:

- Repair a quarantined card in cache and reopen the deck

Then:

- The repaired card returns and the warning reflects remaining invalid cards
