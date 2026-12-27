# Deck インポート画面 Playwright 結合テスト仕様書

## 目的

Deck インポート画面を入口とした Playwright テストで、CSV とサンプルの選択から解析・プレビュー・確定までの画面内の振る舞いを確認する。検証境界と実行前提は [AGENTS.md](./AGENTS.md) に従う。

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-IMPORT-01 | render | 正常系 | [初期画面に保存先選択を表示しない](#playwright-import-01) |
| PLAYWRIGHT-IMPORT-02 | interaction | 正常系 | [CSV を読み込んでプレビューする](#playwright-import-02) |
| PLAYWRIGHT-IMPORT-03 | interaction | 異常系 | [日本語の診断と無効な確定操作を表示する](#playwright-import-03) |
| PLAYWRIGHT-IMPORT-04 | interaction | 異常系 | [プレビュー失敗を安全な日本語にする](#playwright-import-04) |
| PLAYWRIGHT-IMPORT-05 | interaction | 異常系 | [診断を翻訳してユーザー入力を保持する](#playwright-import-05) |
| PLAYWRIGHT-IMPORT-06 | interaction | 正常系 | [CSV 形式の説明を開く](#playwright-import-06) |
| PLAYWRIGHT-IMPORT-07 | render | 正常系 | [インポート処理中の選択を無効にする](#playwright-import-07) |
| PLAYWRIGHT-IMPORT-08 | interaction | 正常系 | [選んだサンプルを試す](#playwright-import-08) |
| PLAYWRIGHT-IMPORT-09 | interaction | 正常系 | [プレビュー後もファイルを選び直す](#playwright-import-09) |
| PLAYWRIGHT-IMPORT-10 | interaction | 正常系 | [内容確認とインポート確定を区別する](#playwright-import-10) |
| PLAYWRIGHT-IMPORT-11 | interaction | 異常系 | [不正な行があれば確定を止める](#playwright-import-11) |
| PLAYWRIGHT-IMPORT-12 | interaction | 異常系 | [準備失敗後もファイルを選び直す](#playwright-import-12) |
| PLAYWRIGHT-DECK-IMPORT-01 | interaction | 正常系 | [ファイル選択へキーボードで移動し保存前にプレビューする](#playwright-deck-import-01) |
| PLAYWRIGHT-DECK-IMPORT-02 | interaction | 正常系 | [選択を取り消してもプレビューと診断を保持する](#playwright-deck-import-02) |
| PLAYWRIGHT-DECK-IMPORT-03 | interaction | 正常系 | [4種類の例の全内容を CSV で出力する](#playwright-deck-import-03) |
| PLAYWRIGHT-DECK-IMPORT-04 | interaction | 正常系 | [4種類の例を追加確定前に保存しない](#playwright-deck-import-04) |
| PLAYWRIGHT-DECK-IMPORT-05 | interaction | 正常系 | [CSV と各例の追加成功を件数と一覧へ反映する](#playwright-deck-import-05) |
| PLAYWRIGHT-DECK-IMPORT-06 | interaction | 正常系 | [新たに選んだ同名の CSV や例を別の Deck として追加する](#playwright-deck-import-06) |
| PLAYWRIGHT-DECK-IMPORT-07 | interaction | 正常系 | [アカウント変更後に以前の選択を追加できない](#playwright-deck-import-07) |
| PLAYWRIGHT-DECK-IMPORT-08 | interaction | 異常系 | [不正な UTF-8 を拒否し同名の修正ファイルを再検証する](#playwright-deck-import-08) |
| PLAYWRIGHT-DECK-IMPORT-09 | interaction | 異常系 | [複数行 CSV の診断を論理レコードと元列値で示す](#playwright-deck-import-09) |
| PLAYWRIGHT-DECK-IMPORT-10 | interaction | 異常系 | [引用符エラーに論理レコード番号と元列値を示す](#playwright-deck-import-10) |
| PLAYWRIGHT-DECK-IMPORT-11 | interaction | 異常系 | [空白だけの CSV をファイル全体のエラーにする](#playwright-deck-import-11) |
| PLAYWRIGHT-DECK-IMPORT-12 | interaction | 異常系 | [保存失敗後に同じプレビューで再試行する](#playwright-deck-import-12) |
| PLAYWRIGHT-DECK-IMPORT-13 | interaction | 異常系 | [不正な必須列の CSV 全体を追加不可にする](#playwright-deck-import-13) |
| PLAYWRIGHT-DECK-IMPORT-14 | interaction | 異常系 | [System 言語変更でも CSV の診断と入力を保持する](#playwright-deck-import-14) |
| PLAYWRIGHT-DECK-IMPORT-15 | interaction | 正常系 | [System 言語変更でも有効な CSV の選択を保つ](#playwright-deck-import-15) |
| PLAYWRIGHT-DECK-IMPORT-16 | interaction | 異常系 | [System 言語変更でも再試行内容と通知期限を保つ](#playwright-deck-import-16) |
| PLAYWRIGHT-DECK-IMPORT-17 | interaction | 正常系 | [取り込み中の離脱と再入場でも競合操作と古い遷移を防ぐ](#playwright-deck-import-17) |
| PLAYWRIGHT-DECK-IMPORT-18 | interaction | 正常系 | [ファイル名から Deck 名を提案し、編集した名前と表示形式で追加する](#playwright-deck-import-18) |
| PLAYWRIGHT-DECK-IMPORT-19 | interaction | 異常系 | [空白だけの Deck 名を Deck フォームと同じ文言で拒否する](#playwright-deck-import-19) |
| PLAYWRIGHT-DECK-IMPORT-20 | interaction | 異常系 | [保存失敗後の再試行で入力した名前と表示形式を保つ](#playwright-deck-import-20) |
| PLAYWRIGHT-DECK-IMPORT-21 | interaction | 正常系 | [例は従来の Deck 名を提案して追加する](#playwright-deck-import-21) |
| PLAYWRIGHT-DECK-IMPORT-22 | interaction | 正常系 | [選んだ表示形式でカードのプレビューを表示し直す](#playwright-deck-import-22) |
| PLAYWRIGHT-DECK-IMPORT-23 | interaction | 正常系 | [最後の改行を空行として数えず、0件の件数を表示しない](#playwright-deck-import-23) |
| PLAYWRIGHT-DECK-IMPORT-24 | render | 正常系 | [選んだファイル名を読める幅で示し、選び直す操作を1つにする](#playwright-deck-import-24) |
| PLAYWRIGHT-DECK-IMPORT-25 | render | 正常系 | [ファイルの選択欄の枠線を背景から見分けられる](#playwright-deck-import-25) |
| PLAYWRIGHT-DECK-IMPORT-26 | render | 正常系 | [長いプレビューのどこからでも追加を確定できる](#playwright-deck-import-26) |

<a id="playwright-import-01"></a>

### PLAYWRIGHT-IMPORT-01 初期画面に保存先選択を表示しない

カテゴリ: `render`

区分: 正常系

Given:

- Deck インポート画面でファイルをまだ選択していない。

When:

- 初期表示を確認する。

Then:

- Add a deck とファイル選択が表示され、保存先を選ぶ radio は表示されない。

<a id="playwright-import-02"></a>

### PLAYWRIGHT-IMPORT-02 CSV を読み込んでプレビューする

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck インポート画面でファイルが未選択で、有効な4列1行の CSV ファイルがある。

When:

- ファイル入力で CSV を選択する。

Then:

- 選択前には Review import と保存先の radio がなく、選択後は Review import、有効1件、CSV の解答が表示される。

<a id="playwright-import-03"></a>

### PLAYWRIGHT-IMPORT-03 日本語の診断と無効な確定操作を表示する

カテゴリ: `interaction`

区分: 異常系

Given:

- 日本語の Deck インポート画面で、有効0件・無効1件となる3列の行を含む CSV がある。

When:

- CSV を選択する。

Then:

- 日本語の診断と有効0件が表示され、追加操作は無効になる。

<a id="playwright-import-04"></a>

### PLAYWRIGHT-IMPORT-04 プレビュー失敗を安全な日本語にする

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck インポート画面で認証失敗、アカウント変更、権限不足、接続不可、容量不足、未知の失敗を独立した入力例として表示する。

When:

- 表示言語を日本語へ変更する。

Then:

- 各原因に応じた日本語の案内へ変わり、未知の例外の内部情報は表示されない。

<a id="playwright-import-05"></a>

### PLAYWRIGHT-IMPORT-05 診断を翻訳してユーザー入力を保持する

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck インポート画面でキー重複、列数不足、空 CSV、不正な引用符、未知の解析エラーを独立した入力例として表示する。

When:

- 英語から日本語へ変更する。

Then:

- 診断は日本語へ変わり、診断に含まれる「自作キー」「ユーザー入力」などの入力文字列は変更されない。

<a id="playwright-import-06"></a>

### PLAYWRIGHT-IMPORT-06 CSV 形式の説明を開く

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck インポート画面でファイルをまだ選択していない。

When:

- CSV format を開く。

Then:

- 隠れていたヘッダーなし4列の説明が表示される。ファイル選択は有効なままで、プレビューはまだ表示されない。

<a id="playwright-import-07"></a>

### PLAYWRIGHT-IMPORT-07 インポート処理中の選択を無効にする

カテゴリ: `render`

区分: 正常系

Given:

- Deck インポート画面で確定した処理がまだ完了していない。

When:

- 選択操作を確認する。

Then:

- ファイル選択と Try this example は無効になり、保存先の選択領域は表示されない。

<a id="playwright-import-08"></a>

### PLAYWRIGHT-IMPORT-08 選んだサンプルを試す

カテゴリ: `interaction`

区分: 正常系

Given:

- Basic（basic-sample.csv、apple-001）、Math（math-sample.csv、circle-area）、Markdown（markdown-sample.csv、markdown-source）、Sample deck（deck-sample.csv、test/binarysearch/test_bisect_left.py）を独立した入力例とする。

When:

- サンプルを選び、Try this example から Tab で Download CSV へ移動して Enter で出力する。その後 Try this example を選ぶ。

Then:

- 選んだサンプルが押下状態になり、対応するファイル名とキーを含む CSV を出力する。
- 実際の CSV 解析後に選んだサンプルのキーと有効な追加操作をプレビューへ表示する。確定前に Deck や Card を追加しない。

<a id="playwright-import-09"></a>

### PLAYWRIGHT-IMPORT-09 プレビュー後もファイルを選び直す

カテゴリ: `interaction`

区分: 正常系

Given:

- deck.csv の表面 front・裏面 back・キー key-1 をプレビューしている。置き換え先は different.csv の表面 different・裏面 answer・キー key-2 である。

When:

- ファイル・例を選び直し、異なる内容の different.csv を選ぶ。

Then:

- ファイル名 different.csv、Deck 名の初期値 different、裏面 answer、キー key-2 が反映され、以前の key-1 は表示しない。

<a id="playwright-import-10"></a>

### PLAYWRIGHT-IMPORT-10 内容確認とインポート確定を区別する

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck インポート画面に、先頭の空行1行と表面 front、裏面 back、キー key-1 の有効1件を含む CSV のプレビューが表示されている。

When:

- 内容を確認し、選び直しと Add 1 card を独立した操作例として選ぶ。

Then:

- プレビューには両面・キー・スキップ件数が表示される。確認や選び直しだけでは完了表示にならず、確定操作からインポートが始まる。

<a id="playwright-import-11"></a>

### PLAYWRIGHT-IMPORT-11 不正な行があれば確定を止める

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck インポート画面で有効1件と、3行目のキーが空の無効1件を含む CSV がある。

When:

- CSV を選択する。

Then:

- Row 3: Unique key is required. と修正した CSV を選ぶ案内が表示され、有効な行があっても追加操作は無効になる。

<a id="playwright-import-12"></a>

### PLAYWRIGHT-IMPORT-12 準備失敗後もファイルを選び直す

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck インポート画面でファイルの読み取りに失敗する。内部エラーには file read failed が含まれる。

When:

- 失敗表示後に別のファイルを選ぶ。

Then:

- 安全な準備失敗の案内が表示され、内部エラー文は露出しない。ファイル選択とサンプルの試用が利用でき、新しい内容をプレビューできる。

<a id="playwright-deck-import-01"></a>

### PLAYWRIGHT-DECK-IMPORT-01 [TODO] ファイル選択へキーボードで移動し保存前にプレビューする

カテゴリ: `interaction`

区分: 正常系

Given:

- 有効な必須4列と一意な uniqueKey を持つ CSV があり、対応する Deck・Card はまだない。広い画面・狭い画面、明暗テーマを独立した表示条件とする。

When:

- ファイル選択欄へ Tab／Shift+Tab で移動し、CSV を選んで検証結果を待つ。

Then:

- 通常のフォーカス順で移動でき、アップロード領域のフォーカス枠を識別できる。他の操作へ移ると枠が消える。
- Deck 名・検証件数・Card の内容を表示し、追加が可能になる。確定前は Deck・Card を追加しない。

<a id="playwright-deck-import-02"></a>

### PLAYWRIGHT-DECK-IMPORT-02 [TODO] 選択を取り消してもプレビューと診断を保持する

カテゴリ: `interaction`

区分: 正常系

Given:

- CSV のプレビューまたはエラーが表示され、追加可否を確認できる。各表示を独立した条件とする。

When:

- ファイル選択を取り消す。

Then:

- プレビュー・エラー・追加可否を変更しない。

<a id="playwright-deck-import-03"></a>

### PLAYWRIGHT-DECK-IMPORT-03 4種類の例の全内容を CSV で出力する

カテゴリ: `interaction`

区分: 正常系

Given:

- インポート画面で Basic・Math・Markdown・Sample deck を選べる。種類ごとに独立した状態とする。

When:

- 選んだ例の表裏と CSV の記述を確認し、CSV ダウンロードを選ぶ。

Then:

- 表示した種類の全 Card を含む CSV を出力し、表裏・タグ・uniqueKey・数式・Markdown・引用符内の改行を保持する。
- 選択と出力だけで Deck・Card を追加しない。

<a id="playwright-deck-import-04"></a>

### PLAYWRIGHT-DECK-IMPORT-04 [TODO] 4種類の例を追加確定前に保存しない

カテゴリ: `interaction`

区分: 正常系

Given:

- Basic・Math・Markdown・Sample deck の対応 Deck・Card はまだない。種類ごとに独立した状態とする。

When:

- 各例を選んで Try this example を実行し、確定せずプレビューを確認する。

Then:

- Deck 名・件数・全 Card の表裏をプレビューでき、追加確定前は Deck・Card を追加しない。

<a id="playwright-deck-import-05"></a>

### PLAYWRIGHT-DECK-IMPORT-05 [TODO] CSV と各例の追加成功を件数と一覧へ反映する

カテゴリ: `interaction`

区分: 正常系

Given:

- 通常アカウントと匿名利用、CSV と Basic・Math・Markdown・Sample deck を独立した条件とし、有効な内容をプレビューしている。保存先は成功を返し、取り込んだ Deck と全 Card が利用可能な状態になる。

When:

- 追加を確定して処理結果を待つ。

Then:

- 確定後にだけ追加し、保存先の選択肢を表示しない。選んだ Deck と全 Card を一覧から開け、取り込み件数を含む成功通知が表示される。
- CSV とすべての例で同じ確認・確定手順を利用でき、成功後は Deck 一覧へ戻り、プレビューが残らない。
- 表裏・複数タグ・uniqueKey・引用符・改行と日本語、文字として含まれる U+FFFD を保持する。例の追加で自動初期生成設定を変更しない。

<a id="playwright-deck-import-06"></a>

### PLAYWRIGHT-DECK-IMPORT-06 [TODO] 新たに選んだ同名の CSV や例を別の Deck として追加する

カテゴリ: `interaction`

区分: 正常系

Given:

- 同じ名前の CSV または同じ例を追加済みで、その Deck と Card を利用できる。保存先は新しい追加にも成功を返す。

When:

- CSV または例を新たに選び直して追加を確定する。

Then:

- 既存の Deck・Card を上書きせず新しい Deck として表示し、両方の内容を利用できる。保存失敗後の同じプレビューによる再試行とは区別する。

<a id="playwright-deck-import-07"></a>

### PLAYWRIGHT-DECK-IMPORT-07 [TODO] アカウント変更後に以前の選択を追加できない

カテゴリ: `interaction`

区分: 正常系

Given:

- 通常アカウントで例を選択している。読み取り中とプレビュー表示後を独立した条件とする。

When:

- 追加確定前にアカウントを変更する。

Then:

- 以前の選択を解除し、古い選択内容を別のアカウントへ追加できない。新しくファイル・例を選び直せる。

<a id="playwright-deck-import-08"></a>

### PLAYWRIGHT-DECK-IMPORT-08 [TODO] 不正な UTF-8 を拒否し同名の修正ファイルを再検証する

カテゴリ: `interaction`

区分: 異常系

Given:

- 不正な UTF-8 の CSV を、同じ名前・パスのまま修正できる。
- 追加済みの Deck・Card はなく、previous.csv には有効な4列2件がある。有効なプレビューから invalid.csv の不正な UTF-8 へ選び直す条件も確認する。

When:

- 有効2件をプレビューし、選び直しから不正な UTF-8 を選択して、失敗画面を離れ一覧からインポートへ戻る。
- 同じファイルを繰り返し選んで文字コードエラーを確認し、有効な UTF-8、uniqueKey が空の内容、有効な内容の順に修正して選び直す。

Then:

- 有効な入力には2件を追加する操作を表示する。不正な UTF-8 への選び直しで以前のプレビューと追加操作がなくなり、離脱・再入場後も Deck・Card を追加していない。
- 選び直すたびにエラー・プレビュー・追加可否を更新し、ファイル名を維持する。読み取り中は再選択できず、終わるとキーボードで再選択できる。
- 不正な UTF-8 では英語・日本語で UTF-8 での再保存と再選択を案内し、プレビューや以前の選択へ戻らない。確定前に Deck・Card を追加しない。

<a id="playwright-deck-import-09"></a>

### PLAYWRIGHT-DECK-IMPORT-09 [TODO] 複数行 CSV の診断を論理レコードと元列値で示す

カテゴリ: `interaction`

区分: 異常系

Given:

- 入力は `"front\ncontinued","back"," foo,foo, bar "," key "\n\n"bad ""front""","back"," key "\n" "," "," foo,foo, bar "," key "` とし、`\n` は実際の改行である。

When:

- CSV を選んで検証結果を待つ。

Then:

- レコード1は有効で本文改行を保持し、タグは foo・bar、uniqueKey は key とする。空のレコード2は読み飛ばす。3列のレコード3と、表裏が空白でキーが重複するレコード4は不正2件とする。
- 診断は引用符内改行を数えない1始まりの論理レコード番号と正規化前の元列値を示す。レコード3は `["bad \"front\"","back"," key "]`、レコード4は `[" "," "," foo,foo, bar "," key "]` である。
- 追加は無効になり、Deck・Card を追加しない。

<a id="playwright-deck-import-10"></a>

### PLAYWRIGHT-DECK-IMPORT-10 [TODO] 引用符エラーに論理レコード番号と元列値を示す

カテゴリ: `interaction`

区分: 異常系

Given:

- `"front\ncontinued",back,,key\n\n` の後に、閉じ引用符のない `"unterminated`、または `"bad"tail,back,,key` を置いた CSV がある。各エラーを独立した入力例とし、`\n` は実際の改行である。

When:

- CSV を選んで検証結果を待つ。

Then:

- 論理レコード3の引用符エラーを不正1件として示す。元列値はそれぞれ `["unterminated"]` と `["bad\"tail,back,,key"]` である。
- 追加は無効になり、Deck・Card を追加しない。

<a id="playwright-deck-import-11"></a>

### PLAYWRIGHT-DECK-IMPORT-11 [TODO] 空白だけの CSV をファイル全体のエラーにする

カテゴリ: `interaction`

区分: 異常系

Given:

- 空白3文字だけの CSV があり、対応する Deck・Card はまだない。

When:

- CSV を選んで検証結果を待つ。

Then:

- 空の CSV として、レコード番号と元列値を付けずファイル全体のエラーを表示する。追加は無効になり、Deck・Card を追加しない。

<a id="playwright-deck-import-12"></a>

### PLAYWRIGHT-DECK-IMPORT-12 [TODO] 保存失敗後に同じプレビューで再試行する

カテゴリ: `interaction`

区分: 異常系

Given:

- 通常アカウントで CSV または例の有効な内容を確認している。最初の保存先は一部の追加後に失敗を返し、再試行では成功を返す。

When:

- 追加を確定し、失敗の案内後に同じプレビューのまま再試行する。

Then:

- 失敗を通知し、失敗時は成功通知や保存後の遷移をせず同じ入力で再試行できる。
- 再試行成功後は一度の取り込みの内容を利用でき、保存先へ渡す取り込みの対象が変わって Deck・Card が増えることはない。

<a id="playwright-deck-import-13"></a>

### PLAYWRIGHT-DECK-IMPORT-13 不正な必須列の CSV 全体を追加不可にする

カテゴリ: `interaction`

区分: 異常系

Given:

- uniqueKey が空の CSV と、必須4列に足りない CSV があり、入力例ごとに独立した状態で確認する。

When:

- CSV を選んで検証結果を待つ。

Then:

- 不正な行と理由を画面内に表示し、列不足を正常な Card に補完しない。
- 不正な行を含む場合は全体の追加が無効になり、Deck・Card を追加しない。

<a id="playwright-deck-import-14"></a>

### PLAYWRIGHT-DECK-IMPORT-14 [TODO] System 言語変更でも CSV の診断と入力を保持する

カテゴリ: `interaction`

区分: 異常系

Given:

- System 設定でブラウザー言語が英語のインポート画面に、日本語の有効行・必須項目が空の行・閉じ引用符がない行を含む CSV の検証結果がある。重複キー・列数・空ファイル・既知／未知の解析エラーも独立した入力例とする。

When:

- ブラウザー言語を日本語へ変更する。

Then:

- 診断を現在の言語へ更新し、説明できない解析エラーは汎用メッセージとする。
- 複合入力では有効1件・無効2件・診断3件、元の行の文脈、日本語入力、診断の順序と対象を維持する。ファイル選択・プレビューは保持され、再選択不要で追加は無効のままである。

<a id="playwright-deck-import-15"></a>

### PLAYWRIGHT-DECK-IMPORT-15 [TODO] System 言語変更でも有効な CSV の選択を保つ

カテゴリ: `interaction`

区分: 正常系

Given:

- System 設定でブラウザー言語が英語のインポート画面に、有効な CSV のプレビューがあり、追加未確定である。

When:

- ブラウザー言語を日本語へ変更する。

Then:

- 同じファイル選択とプレビューを保持し、言語変更だけで追加を始めない。

<a id="playwright-deck-import-16"></a>

### PLAYWRIGHT-DECK-IMPORT-16 [TODO] System 言語変更でも再試行内容と通知期限を保つ

カテゴリ: `interaction`

区分: 異常系

Given:

- System 設定でブラウザー言語が英語のインポート画面に、認証・権限・接続・容量不足・未知の準備または取り込み失敗を表示している。原因ごとに独立した条件とし、再試行する内容と通知の消去予定時刻を確認できる。

When:

- 画面を開いたままブラウザー言語を日本語へ変更する。

Then:

- 原因別の安全な日本語案内を表示し、未知のエラーの生の内部メッセージを露出しない。
- 再試行する入力・選択を維持し、通知は言語変更で表示期限を延長せず元の消去予定時刻で消える。

<a id="playwright-deck-import-17"></a>

### PLAYWRIGHT-DECK-IMPORT-17 [TODO] 取り込み中の離脱と再入場でも競合操作と古い遷移を防ぐ

カテゴリ: `interaction`

区分: 正常系

Given:

- 有効な CSV または例を選択し、保存先の結果が保留されている。

When:

- 追加を確定し、処理中にファイル・例の選択、再確定を試み、画面を離れて再入場した後に保存を成功させる。

Then:

- CSV 検証・取り込み・例の選択は同時に一つだけ進み、待機中は競合する選択や追加を受け付けない。
- 再入場しても処理中表示を保ち、全結果がそろうと操作可能になり成功を通知する。古い操作の完了で現在の画面から Deck 一覧へ自動遷移しない。

<a id="playwright-deck-import-18"></a>

### PLAYWRIGHT-DECK-IMPORT-18 ファイル名から Deck 名を提案し、編集した名前と表示形式で追加する

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck インポート画面で、有効な1件を含む order.csv を選べる。対応する Deck・Card はまだない。

When:

- order.csv を選び、Deck 名を t と s を含む Python tests に打ち直し、表示形式の選択欄で t・s を押してから python を選んで追加を確定する。

Then:

- 選択直後の Deck 名は末尾の .csv を除いた order、表示形式は Default である。確定前は Deck・Card を追加しない。
- 入力欄・選択欄にフォーカスがある間は、t・s のショートカットで画面を移動しない。
- 保存先へ渡す Deck と Deck 一覧の Deck は、名前 Python tests、表示形式 python である。

<a id="playwright-deck-import-19"></a>

### PLAYWRIGHT-DECK-IMPORT-19 空白だけの Deck 名を Deck フォームと同じ文言で拒否する

カテゴリ: `interaction`

区分: 異常系

Given:

- 英語・日本語を独立した表示言語とし、Deck インポート画面で有効な CSV をプレビューして Deck 名を空白だけにしている。

When:

- 追加を確定する。

Then:

- Deck フォームと同じ `Deck name is required.`／`デッキ名は必須です。` を表示し、名前の入力欄は不正な値としてこのエラーを説明に持ち、フォーカスを受ける。
- インポート画面に留まり、Deck・Card を追加しない。

<a id="playwright-deck-import-20"></a>

### PLAYWRIGHT-DECK-IMPORT-20 保存失敗後の再試行で入力した名前と表示形式を保つ

カテゴリ: `interaction`

区分: 異常系

Given:

- Deck インポート画面で有効な order.csv をプレビューし、Deck 名を Orders 2026、表示形式を math に変更している。最初の Deck 保存は失敗し、再試行では成功する。

When:

- 追加を確定し、失敗の通知後に入力を変えずに画面を離れて戻り、再試行する。

Then:

- 失敗を通知し、インポート画面で Deck 名 Orders 2026・表示形式 math と有効な追加操作を保つ。
- 画面を離れて戻っても、送信した Deck 名 Orders 2026・表示形式 math を表示し、再試行はその名前・表示形式を使う。
- 再試行は最初と同じ Deck ID・名前・表示形式を保存先へ渡し、名前 Orders 2026・表示形式 math の Deck が一つだけ追加される。

<a id="playwright-deck-import-21"></a>

### PLAYWRIGHT-DECK-IMPORT-21 例は従来の Deck 名を提案して追加する

カテゴリ: `interaction`

区分: 正常系

Given:

- 通常アカウントと匿名利用、Basic・Math・Markdown・Sample deck を独立した条件とする。

When:

- 例を選んで Try this example を実行し、Deck 名を変えずに追加を確定する。

Then:

- Deck 名の初期値は basic-sample.csv・math-sample.csv・markdown-sample.csv・deck-sample.csv のように例のファイル名のままであり、その名前の Deck が一つ追加される。

<a id="playwright-deck-import-22"></a>

### PLAYWRIGHT-DECK-IMPORT-22 選んだ表示形式でカードのプレビューを表示し直す

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck インポート画面で、裏面が Python の関数 `def draft():` で始まる有効な1件の CSV をプレビューしている。表示形式は Default で、裏面はコードとして表示していない。

When:

- 表示形式に python を選ぶ。

Then:

- 確定前のプレビューは裏面を python のコードとして強調表示し直す。
- Deck・Card は追加しない。

<a id="playwright-deck-import-23"></a>

### PLAYWRIGHT-DECK-IMPORT-23 最後の改行を空行として数えず、0件の件数を表示しない

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck インポート画面で、最後の行が LF で終わる有効1件の CSV、最後の行が CRLF で終わる有効1件の CSV、有効2件の間に空行1行があり LF で終わる CSV を独立した入力例とする。

When:

- CSV を選んで検証結果を待つ。

Then:

- 最後の改行で終わる CSV の検証結果は `1 valid` だけで、空行のスキップと無効の件数を表示しない。
- 間に空行がある CSV の検証結果は `2 valid` と `1 blank row skipped` で、無効0件は表示しない。

<a id="playwright-deck-import-25"></a>

### PLAYWRIGHT-DECK-IMPORT-25 ファイルの選択欄の枠線を背景から見分けられる

カテゴリ: `render`

区分: 正常系

Given:

- ファイルを選ぶ前の取り込み画面で、表示言語は英語である。
- ライトとダークの配色を独立した表示例とする。

When:

- 「Upload a csv file」の選択欄を表示する。

Then:

- 選択欄の破線の枠線は、その背後の背景に対して 3:1 以上のコントラストを持つ。

<a id="playwright-deck-import-24"></a>

### PLAYWRIGHT-DECK-IMPORT-24 選んだファイル名を読める幅で示し、選び直す操作を1つにする

カテゴリ: `render`

区分: 正常系

Given:

- 英語・日本語と、320×568・390×844・1280×800 の画面を独立した表示条件とし、my-vocabulary-list.csv をプレビューしている。

When:

- 選んだファイルの表示を確認する。

Then:

- ファイル名は1行で表示される。320×568 と 390×844 では選び直す操作がファイル名の下の行にあり、1280×800 では同じ行にある。
- ファイルを選び直す操作は `Choose file or example`／`ファイル・例を選び直す` の1つだけで、プレビュー中はファイル入力を表示しない。

<a id="playwright-deck-import-26"></a>

### PLAYWRIGHT-DECK-IMPORT-26 長いプレビューのどこからでも追加を確定できる

カテゴリ: `render`

区分: 正常系

Given:

- 320×568・375×812・1280×800・812×375 の画面を独立した表示条件とし、有効12件の CSV を用意している。

When:

- CSV を選んでプレビューを開き、5枚目のカードまでスクロールする。

Then:

- 320×568・375×812・1280×800 では、開いた直後もスクロール後も `Add 12 cards` の全体を画面の下端に表示する。5枚目のカードの裏面はボタンに隠れない。
- 812×375 では、開いた直後もスクロール後も `Add 12 cards` を画面内に表示せず、プレビューの末尾に置く。
