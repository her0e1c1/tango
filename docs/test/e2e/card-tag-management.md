# Card Tag Management E2E テスト仕様書

## 目的

Check adding, reusing and removing tags while editing cards.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| CARD-TAG-MANAGEMENT-01 | write | 正常系 | [Saves only the current Card text and tags across reload](#card-tag-management-01) |
| CARD-TAG-MANAGEMENT-05 | write | 正常系 | [Keeps offline Card tag edits across reload and reconnect](#card-tag-management-05) |
| CARD-TAG-MANAGEMENT-06 | write | 正常系 | [Keeps anonymous tags locally across offline reload](#card-tag-management-06) |

<a id="card-tag-management-01"></a>

### CARD-TAG-MANAGEMENT-01 Saves only the current Card text and tags across reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`deck-tag-management`](./fixture/deck-tag-management.yaml)
- A saved card and unchanged neighboring cards

When:

- Change both sides and tags and save the Card

Then:

- Only the current card text and normalized tags are saved

When:

- Reload and reopen the card editor

Then:

- The saved front text is restored

When:

- Switch to the back-text editor

Then:

- The saved back text is restored

When:

- Reopen the tag editor

Then:

- Both saved tag names are restored

<a id="card-tag-management-05"></a>

### CARD-TAG-MANAGEMENT-05 Keeps offline Card tag edits across reload and reconnect

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`deck-tag-management`](./fixture/deck-tag-management.yaml)
- A remote card editor with a cached app shell

When:

- Go offline, edit a tag and submit the card

Then:

- The remote edit waits for server acceptance

When:

- Reload offline and reopen the tags

Then:

- The editor restores the previously saved tag

When:

- Reconnect the browser

Then:

- The pending tag edit syncs without leaving the editor

When:

- Open the deck card list

Then:

- The synchronized tag is visible

When:

- Reopen and reload the card tag editor

Then:

- The saved tag survives reload and other cards stay unchanged

<a id="card-tag-management-06"></a>

### CARD-TAG-MANAGEMENT-06 Keeps anonymous tags locally across offline reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`deck-tag-management`](./fixture/deck-tag-management.yaml)
- An anonymous card editor with a cached app shell

When:

- Go offline, edit a local tag and reopen the card

Then:

- Local saving completes without server acceptance

When:

- Reload offline and reopen the tags

Then:

- The local tag edit survives reload

When:

- Reconnect the anonymous browser

Then:

- The deck and card remain absent from remote storage
