# Deck 編集画面 Playwright 結合テスト仕様書

## 目的

Deck 編集画面を入口とした Playwright テストで、既存 Deck の表示・編集、保存失敗時の入力保持、削除確認と取消しを確認する。検証境界と実行前提は [AGENTS.md](./AGENTS.md) に従う。

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-DECK-FORM-04 | interaction | 正常系 | [確認して Deck を削除する](#playwright-deck-form-04) |
| PLAYWRIGHT-DECK-FORM-05 | interaction | 正常系 | [削除を取り消して編集を続ける](#playwright-deck-form-05) |
| PLAYWRIGHT-DECK-FORM-06 | interaction | 正常系 | [削除処理中は再確定と取消しを受け付けない](#playwright-deck-form-06) |
| PLAYWRIGHT-DECK-EDIT-01 | render | 正常系 | [選んだ Deck の保存済み内容を編集する](#playwright-deck-edit-01) |
| PLAYWRIGHT-DECK-EDIT-02 | interaction | 正常系 | [変更した名前を一覧へ反映する](#playwright-deck-edit-02) |
| PLAYWRIGHT-DECK-EDIT-03 | interaction | 異常系 | [保存失敗後も編集値を保持する](#playwright-deck-edit-03) |
| PLAYWRIGHT-DECK-EDIT-04 | interaction | 異常系 | [空欄と空白のみの名前に現在の言語でエラーを表示する](#playwright-deck-edit-04) |
| PLAYWRIGHT-DECK-EDIT-05 | interaction | 異常系 | [表示中の名前エラーを言語変更に追従させる](#playwright-deck-edit-05) |
| PLAYWRIGHT-DECK-EDIT-06 | interaction | 正常系 | [通知が変わっても未保存の Deck 編集を続ける](#playwright-deck-edit-06) |
| PLAYWRIGHT-DECK-EDIT-07 | interaction | 正常系 | [編集を続けた後の再離脱で変更を破棄する](#playwright-deck-edit-07) |
| PLAYWRIGHT-DECK-EDIT-08 | interaction | 正常系 | [表示形式と名前の変更を反映し非編集の内容を保つ](#playwright-deck-edit-08) |
| PLAYWRIGHT-DECK-EDIT-09 | interaction | 異常系 | [表示形式から Ctrl+Enter を押しても保存ボタンと同じ名前エラーを示す](#playwright-deck-edit-09) |

<a id="playwright-deck-form-04"></a>

### PLAYWRIGHT-DECK-FORM-04 確認して Deck を削除する

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck 編集画面で Japanese verbs と Card 24件を削除する確認画面が開いている。保存先は成功を返す。

When:

- 削除を確定する。

Then:

- 確認画面が閉じ、一覧に戻ると削除対象の Deck が表示されない。他の Deck は残る。

<a id="playwright-deck-form-05"></a>

### PLAYWRIGHT-DECK-FORM-05 削除を取り消して編集を続ける

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck 編集画面で削除確認を開いている。Cancel と Escape は独立した操作例とする。

When:

- 削除を取り消す。

Then:

- 確認画面が閉じ、同じ Deck の編集画面と入力が残り、削除成功の表示は出ない。

<a id="playwright-deck-form-06"></a>

### PLAYWRIGHT-DECK-FORM-06 削除処理中は再確定と取消しを受け付けない

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck 編集画面で削除を確定し、保存先の応答がまだ返っていない。

When:

- 再確定、取消し、Escape による操作を試みる。

Then:

- 処理中の表示と確認画面が保たれ、確定と取消しは操作できない。

<a id="playwright-deck-edit-01"></a>

### PLAYWRIGHT-DECK-EDIT-01 選んだ Deck の保存済み内容を編集する

カテゴリ: `render`

区分: 正常系

Given:

- 名前 Japanese verbs とカテゴリを持つ Deck があり、別の Deck も存在する。

When:

- Japanese verbs の編集画面を開く。

Then:

- 対象の名前とカテゴリが入力欄に表示され、他の Deck の値は混ざらない。

<a id="playwright-deck-edit-02"></a>

### PLAYWRIGHT-DECK-EDIT-02 変更した名前を一覧へ反映する

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck 編集画面で名前を Renamed deck に変更し、保存先は成功を返す。

When:

- 保存し、一覧を開く。

Then:

- 対象の名前が Renamed deck になり、他の Deck の名前は変わらない。

<a id="playwright-deck-edit-03"></a>

### PLAYWRIGHT-DECK-EDIT-03 保存失敗後も編集値を保持する

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck 編集画面で名前を変更し、保存先は失敗を返す。

When:

- 保存する。

Then:

- 失敗が表示され、変更中の名前が残り、再試行できる。

<a id="playwright-deck-edit-04"></a>

### PLAYWRIGHT-DECK-EDIT-04 空欄と空白のみの名前に現在の言語でエラーを表示する

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck 編集画面で英語または日本語を使用し、名前は空文字または空白のみ、表示形式は math にしている。各言語と各入力は独立した操作例とする。

When:

- 変更を保存を選ぶ。

Then:

- 英語では `Deck name is required.`、日本語では `デッキ名は必須です。` が表示され、名前の入力欄は不正な値としてこのエラーを説明に持つ。
- 名前と表示形式の入力が保持され、保存先への操作は開始されない。

<a id="playwright-deck-edit-05"></a>

### PLAYWRIGHT-DECK-EDIT-05 表示中の名前エラーを言語変更に追従させる

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck 編集画面で System 言語設定を使用している。ブラウザー言語は英語、名前は空白のみ、表示形式は math で、変更を保存を選んだ後に名前の必須エラーが表示されている。名前の入力欄にフォーカスがある。

When:

- ブラウザー言語を日本語へ変更し、その後英語へ戻す。再送信はしない。

Then:

- 表示中のエラーと入力欄の説明が、日本語では `デッキ名は必須です。`、英語では `Deck name is required.` に切り替わる。
- 同じ名前入力欄、エラーとの関連付け、フォーカス、名前と表示形式の入力が保持され、保存先への操作は開始されない。

<a id="playwright-deck-edit-06"></a>

### PLAYWRIGHT-DECK-EDIT-06 [TODO] 通知が変わっても未保存の Deck 編集を続ける

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck 編集画面で名前を未保存の値へ変更し、通知が表示されている。

When:

- Header から一覧へ離れる操作を試み、通知の消去・置き換え中に Keep editing を選ぶ。

Then:

- 確認操作は通知に覆われず、通知の変化で Keep editing のフォーカスを失わない。
- 離脱を取り消し、同じ編集画面と変更中の名前を維持する。

<a id="playwright-deck-edit-07"></a>

### PLAYWRIGHT-DECK-EDIT-07 編集を続けた後の再離脱で変更を破棄する

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck の名前を未保存の値へ変更し、一度 Header から離脱を試みて Keep editing で編集を続けている。

When:

- 再び Header から一覧への離脱を試み、Discard changes を選ぶ。

Then:

- 一覧へ一度だけ遷移し、対象 Deck の名前は変更前の値で表示される。

<a id="playwright-deck-edit-08"></a>

### PLAYWRIGHT-DECK-EDIT-08 [TODO] 表示形式と名前の変更を反映し非編集の内容を保つ

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck は旧改行変換値と Card 本文を持ち、編集画面で名前と表示形式を変更できる。保存先は成功を返す。

When:

- 名前と表示形式を変更して保存し、編集画面を開き直す。

Then:

- 成功を通知し、変更した名前と表示形式を表示する。改行変換の操作・説明と空の詳細設定欄は表示しない。
- 旧改行変換値と Card 本文を変更しない。

<a id="playwright-deck-edit-09"></a>

### PLAYWRIGHT-DECK-EDIT-09 表示形式から Ctrl+Enter を押しても保存ボタンと同じ名前エラーを示す

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck 編集画面で名前を空白だけにし、表示形式の選択欄にフォーカスがある。

When:

- Control+Enter を押す。

Then:

- Save changes を選んだ場合と同じく名前の入力欄へフォーカスし、Deck name is required. を関連付けて不正な入力として示す。
- 保存先を呼ばない。
