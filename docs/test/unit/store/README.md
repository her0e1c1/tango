# Store 単体テスト仕様書

| ID | 対象 | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-STORE-AUTH-01 | Auth | 正常系 | [Starts a fresh runtime without an identity](./auth.md#unit-store-auth-01) |
| UNIT-STORE-AUTH-02 | Auth | 正常系 / 異常系 | [Replaces a previous session with the current identity](./auth.md#unit-store-auth-02) |
| UNIT-STORE-AUTH-03 | Auth | 正常系 / 異常系 | [Clears identity when authentication becomes unavailable](./auth.md#unit-store-auth-03) |
| UNIT-STORE-CARD-01 | Card | 正常系 | [Receives the latest Card list after starting a fresh subscription](./card.md#unit-store-card-01) |
| UNIT-STORE-CARD-02 | Card | 正常系 | [Clears populated and empty received Card lists](./card.md#unit-store-card-02) |
| UNIT-STORE-CARD-03 | Card | 正常系 | [Updates Card references when the available Deck or owner changes](./card.md#unit-store-card-03) |
| UNIT-STORE-CARD-04 | Card | 正常系 | [Waits for creation notification and preserves another Card](./card.md#unit-store-card-04) |
| UNIT-STORE-CARD-05 | Card | 異常系 | [Preserves received Cards after a subscription failure](./card.md#unit-store-card-05) |
| UNIT-STORE-CARD-06 | Card | 正常系 | [Replaces edited Card content only after its notification](./card.md#unit-store-card-06) |
| UNIT-STORE-CARD-07 | Card | 正常系 | [Removes a deleted Card after its tombstone notification](./card.md#unit-store-card-07) |
| UNIT-STORE-CARD-08 | Card | 正常系 | [Lists row-numbered Cards in row order](./card.md#unit-store-card-08) |
| UNIT-STORE-CARD-09 | Card | 正常系 | [Keeps a Card that leaves a regular account's later result](./card.md#unit-store-card-09) |
| UNIT-STORE-CARD-10 | Card | 正常系 | [Removes a Card that leaves an anonymous account's later result](./card.md#unit-store-card-10) |
| UNIT-STORE-DECK-01 | Deck | 正常系 | [Replaces previous Decks with the latest subscription result](./deck.md#unit-store-deck-01) |
| UNIT-STORE-DECK-02 | Deck | 正常系 | [Clears an empty or populated Deck list](./deck.md#unit-store-deck-02) |
| UNIT-STORE-DECK-03 | Deck | 正常系 | [Waits for the creation notification while preserving another Deck](./deck.md#unit-store-deck-03) |
| UNIT-STORE-DECK-04 | Deck | 異常系 | [Retains received Decks when the subscription reports an error](./deck.md#unit-store-deck-04) |
| UNIT-STORE-DECK-05 | Deck | 正常系 | [Waits for edited Deck content before replacing the received value](./deck.md#unit-store-deck-05) |
| UNIT-STORE-DECK-06 | Deck | 正常系 | [Removes a deleted Deck only after its notification](./deck.md#unit-store-deck-06) |
| UNIT-STORE-PREF-01 | Preference | 正常系 | [Provides standard preferences without saved settings](./preference.md#unit-store-pref-01) |
| UNIT-STORE-PREF-02 | Preference | 正常系 | [Updates individual preferences while preserving unspecified settings](./preference.md#unit-store-pref-02) |
| UNIT-STORE-PREF-03 | Preference | 正常系 | [Toggle the selected setting](./preference.md#unit-store-pref-03) |
| UNIT-STORE-PREF-04 | Preference | 正常系 | [Restores saved preferences in fresh memory](./preference.md#unit-store-pref-04) |
| UNIT-STORE-PREF-05 | Preference | 正常系 / 異常系 | [Validates study limits without discarding valid changes](./preference.md#unit-store-pref-05) |
| UNIT-STORE-PREF-06 | Preference | 正常系 / 異常系 | [Repairs malformed fields without losing valid saved settings](./preference.md#unit-store-pref-06) |
| UNIT-STORE-PREF-07 | Preference | 正常系 | [Migrate legacy swipe defaults and retain custom choices](./preference.md#unit-store-pref-07) |
| UNIT-STORE-PREF-08 | Preference | 異常系 | [Ignore unreadable or incompatible saved preferences](./preference.md#unit-store-pref-08) |
| UNIT-STORE-PREF-09 | Preference | 正常系 | [Keeps a setting that another tab saved when this tab saves another one](./preference.md#unit-store-pref-09) |
| UNIT-STORE-STUDY-01 | Study Session | 正常系 | [Keeps independently received progress for each Deck](./study-session.md#unit-store-study-01) |
| UNIT-STORE-STUDY-02 | Study Session | 正常系 | [Removes sessions missing from a newer subscription result](./study-session.md#unit-store-study-02) |
| UNIT-STORE-STUDY-03 | Study Session | 正常系 | [Clears progress and loading while preserving the old backup](./study-session.md#unit-store-study-03) |
| UNIT-STORE-STUDY-04 | Study Session | 正常系 | [Select the same owner, a different owner or no owner](./study-session.md#unit-store-study-04) |
| UNIT-STORE-STUDY-05 | Study Session | 正常系 | [Replaces old sessions and ends loading](./study-session.md#unit-store-study-05) |
| UNIT-STORE-STUDY-06 | Study Session | 正常系 | [Ends same-owner loading and preserves unchanged progress](./study-session.md#unit-store-study-06) |
| UNIT-STORE-STUDY-07 | Study Session | 正常系 | [Waits for a new session notification before exposing its progress](./study-session.md#unit-store-study-07) |
| UNIT-STORE-STUDY-08 | Study Session | 正常系 | [Applies advance only after its subscription result](./study-session.md#unit-store-study-08) |
| UNIT-STORE-STUDY-09 | Study Session | 正常系 | [Waits for a restarted session before replacing the prior run](./study-session.md#unit-store-study-09) |
| UNIT-STORE-STUDY-10 | Study Session | 正常系 | [Exposes initial loading and isolates sessions by owner](./study-session.md#unit-store-study-10) |
| UNIT-STORE-STUDY-11 | Study Session | 異常系 | [Notify an error before the next result](./study-session.md#unit-store-study-11) |
| UNIT-STORE-STUDY-12 | Study Session | 正常系 | [Applies jump only after its subscription result](./study-session.md#unit-store-study-12) |
| UNIT-STORE-STUDY-13 | Study Session | 正常系 | [Applies touch only after its subscription result](./study-session.md#unit-store-study-13) |
| UNIT-STORE-STUDY-14 | Study Session | 正常系 | [Applies complete only after its subscription result](./study-session.md#unit-store-study-14) |
| UNIT-STORE-STUDY-15 | Study Session | 正常系 | [Applies abandon only after its subscription result](./study-session.md#unit-store-study-15) |
| UNIT-STORE-STUDY-16 | Study Session | 異常系 | [Reopens a stopped subscription on retry and replaces its error with the next result](./study-session.md#unit-store-study-16) |
| UNIT-STORE-STUDY-48 | Study Session | 正常系 | [Reads only the changed sessions of a newer subscription result](./study-session.md#unit-store-study-48) |
| UNIT-STORE-STUDY-47 | Study Session | 正常系 | [Studies a Deck whose ID is also a built-in object property name](./study-session.md#unit-store-study-47) |
