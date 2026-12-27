# Card 一覧画面 Playwright 結合テスト仕様書

## 目的

Card 一覧画面を入口とした Playwright テストで、対象 Deck の一覧、閲覧フィルター、タグ、一行ごとの操作と空状態を確認する。学習条件とは別の閲覧条件を扱う。検証境界と実行前提は [AGENTS.md](./AGENTS.md) に従う。

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-CARD-LIST-01 | interaction | 正常系 | [Deck 名を確かめて一度の操作で Card 作成画面を開く](#playwright-card-list-01) |
| PLAYWRIGHT-CARD-LIST-54 | render | 正常系 | [文字を200%にしても Deck 名と Card の追加操作を読める](#playwright-card-list-54) |
| PLAYWRIGHT-CARD-LIST-02 | render | 正常系 | [Card 未作成の空状態を表示する](#playwright-card-list-02) |
| PLAYWRIGHT-CARD-LIST-03 | render | 正常系 | [フィルターによる0件状態を表示する](#playwright-card-list-03) |
| PLAYWRIGHT-CARD-LIST-55 | render | 正常系 | [保存済みフィルターで表示中の Card 件数を Deck 名の下に表示する](#playwright-card-list-55) |
| PLAYWRIGHT-CARD-LIST-57 | render | 正常系 | [スマートフォンで並び順・タグ・追加を1行に並べる](#playwright-card-list-57) |
| PLAYWRIGHT-CARD-LIST-58 | render | 正常系 | [長い表面を2行まで表示する](#playwright-card-list-58) |
| PLAYWRIGHT-CARD-LIST-04 | render | 正常系 | [学習の復習期限で閲覧を0件にしない](#playwright-card-list-04) |
| PLAYWRIGHT-CARD-LIST-05 | interaction | 正常系 | [選んだ Card を閲覧する](#playwright-card-list-05) |
| PLAYWRIGHT-CARD-LIST-06 | interaction | 正常系 | [選択タグを解除して一覧を更新する](#playwright-card-list-06) |
| PLAYWRIGHT-CARD-LIST-07 | interaction | 正常系 | [Card の拡大表示を閉じる](#playwright-card-list-07) |
| PLAYWRIGHT-CARD-LIST-08 | interaction | 正常系 | [標準順に戻す](#playwright-card-list-08) |
| PLAYWRIGHT-CARD-LIST-09 | interaction | 正常系 | [メニューから Card を編集する](#playwright-card-list-09) |
| PLAYWRIGHT-CARD-LIST-10 | render | 正常系 | [空の理由を断定できない間は誤案内しない](#playwright-card-list-10) |
| PLAYWRIGHT-CARD-LIST-11 | render | 正常系 | [長い選択タグの名前を確認できる](#playwright-card-list-11) |
| PLAYWRIGHT-CARD-LIST-12 | interaction | 正常系 | [タグ解除後に残るタグへフォーカスを移す](#playwright-card-list-12) |
| PLAYWRIGHT-CARD-LIST-13 | interaction | 正常系 | [最後のタグ解除後はフィルターへ戻る](#playwright-card-list-13) |
| PLAYWRIGHT-CARD-LIST-14 | interaction | 正常系 | [Tab 移動だけでは選択を変えない](#playwright-card-list-14) |
| PLAYWRIGHT-CARD-LIST-15 | interaction | 正常系 | [メニューを一つに保ち対象の削除で閉じる](#playwright-card-list-15) |
| PLAYWRIGHT-CARD-LIST-16 | interaction | 正常系 | [並べ替え後も選んだ Card を操作する](#playwright-card-list-16) |
| PLAYWRIGHT-CARD-LIST-17 | interaction | 正常系 | [空状態から Card 作成を始める](#playwright-card-list-17) |
| PLAYWRIGHT-CARD-LIST-18 | interaction | 正常系 | [0件状態からフィルターを解除する](#playwright-card-list-18) |
| PLAYWRIGHT-CARD-LIST-19 | interaction | 正常系 | [行の編集操作で対象を取り違えない](#playwright-card-list-19) |
| PLAYWRIGHT-CARD-LIST-20 | render | 正常系 | [処理中の Card を操作させない](#playwright-card-list-20) |
| PLAYWRIGHT-CARD-LIST-21 | interaction | 正常系 | [選んだ Card の削除を開始する](#playwright-card-list-21) |
| PLAYWRIGHT-CARD-LIST-22 | render | 正常系 | [操作不可の Card にメニューを開かない](#playwright-card-list-22) |
| PLAYWRIGHT-CARD-LIST-23 | interaction | 正常系 | [開いた時点の解答を開き直すまで保持する](#playwright-card-list-23) |
| PLAYWRIGHT-CARD-LIST-24 | interaction | 正常系 | [起点の Card が消えた後は並び順へ戻る](#playwright-card-list-24) |
| PLAYWRIGHT-CARD-LIST-25 | interaction | 正常系 | [解答プレビュー中も通知を確認できる](#playwright-card-list-25) |
| PLAYWRIGHT-DECK-FILTER-01 | interaction | 正常系 | [閲覧タグをまとめて解除する](#playwright-deck-filter-01) |
| PLAYWRIGHT-DECK-FILTER-02 | interaction | 正常系 | [折りたたまれたタグを表示する](#playwright-deck-filter-02) |
| PLAYWRIGHT-DECK-FILTER-03 | interaction | 正常系 | [タグ選択を一覧へ反映する](#playwright-deck-filter-03) |
| PLAYWRIGHT-DECK-FILTER-04 | interaction | 正常系 | [同じタグを重複して表示しない](#playwright-deck-filter-04) |
| PLAYWRIGHT-DECK-FILTER-05 | interaction | 正常系 | [Any と All で絞り込み結果を変える](#playwright-deck-filter-05) |
| PLAYWRIGHT-DECK-FILTER-17 | interaction | 正常系 | [選んだ一致条件を選んでいない側から見分けられる](#playwright-deck-filter-17) |
| PLAYWRIGHT-DECK-FILTER-06 | interaction | 正常系 | [候補から消えた選択タグも解除できる](#playwright-deck-filter-06) |
| PLAYWRIGHT-DECK-FILTER-07 | interaction | 正常系 | [追加表示したタグをキーボードで選ぶ](#playwright-deck-filter-07) |
| PLAYWRIGHT-DECK-FILTER-08 | interaction | 正常系 | [解除で隠れるタグからフォーカスを移す](#playwright-deck-filter-08) |
| PLAYWRIGHT-DECK-FILTER-09 | interaction | 正常系 | [最後の候補外タグを解除する](#playwright-deck-filter-09) |
| PLAYWRIGHT-DECK-FILTER-10 | interaction | 正常系 | [Clear が無効になる前にフォーカスを移す](#playwright-deck-filter-10) |
| PLAYWRIGHT-DECK-FILTER-16 | render | 正常系 | [スマートフォンで Clear と一致条件を指で押せる大きさにする](#playwright-deck-filter-16) |
| PLAYWRIGHT-DECK-FILTER-11 | render | 正常系 | [8件以下では追加表示操作を出さない](#playwright-deck-filter-11) |
| PLAYWRIGHT-DECK-FILTER-12 | render | 正常系 | [タグ候補がなくても一致条件を保持する](#playwright-deck-filter-12) |
| PLAYWRIGHT-DECK-FILTER-13 | render | 正常系 | [大量の選択タグをスクロールして確認する](#playwright-deck-filter-13) |
| PLAYWRIGHT-DECK-FILTER-14 | render | 正常系 | [長い候補タグ名を確認できる](#playwright-deck-filter-14) |
| PLAYWRIGHT-DECK-FILTER-15 | interaction | 正常系 | [言語が変わってもタグの展開を保つ](#playwright-deck-filter-15) |
| PLAYWRIGHT-CARD-LIST-26 | interaction | 正常系 | [Card を追加が新しい順に表示できる](#playwright-card-list-26) |
| PLAYWRIGHT-CARD-LIST-27 | interaction | 正常系 | [Card の表示順を標準へ戻せる](#playwright-card-list-27) |
| PLAYWRIGHT-CARD-LIST-28 | interaction | 正常系 | [並び替え後も選択した Card のプレビューと行操作を利用できる](#playwright-card-list-28) |
| PLAYWRIGHT-CARD-LIST-29 | interaction | 正常系 | [別 Card の変更後も行のフォーカスとメニューを維持できる](#playwright-card-list-29) |
| PLAYWRIGHT-CARD-LIST-30 | interaction | 正常系 | [フィルター保存中も並び替えでき、禁止中の操作は実行できない](#playwright-card-list-30) |
| PLAYWRIGHT-CARD-LIST-31 | interaction | 正常系 | [画面を離れるか Deck を変更すると並び順が標準に戻る](#playwright-card-list-31) |
| PLAYWRIGHT-CARD-LIST-32 | interaction | 正常系 | [フィルター保存中に変更しても最後の選択を維持できる](#playwright-card-list-32) |
| PLAYWRIGHT-CARD-LIST-33 | interaction | 正常系 | [言語やフィルターを変更しても並び順を保持できる](#playwright-card-list-33) |
| PLAYWRIGHT-CARD-LIST-34 | interaction | 異常系 | [フィルター保存失敗後も選択を維持して次の変更を保存できる](#playwright-card-list-34) |
| PLAYWRIGHT-CARD-LIST-35 | interaction | 正常系 | [Card の解答プレビューを開ける](#playwright-card-list-35) |
| PLAYWRIGHT-CARD-LIST-59 | interaction | 正常系 | [Card の表面と裏面を切り替えて片方だけを表示する](#playwright-card-list-59) |
| PLAYWRIGHT-CARD-LIST-60 | interaction | 正常系 | [解答プレビューから Card を編集する](#playwright-card-list-60) |
| PLAYWRIGHT-CARD-LIST-68 | interaction | 正常系 | [解答プレビューから編集した Card に保存後も戻る](#playwright-card-list-68) |
| PLAYWRIGHT-CARD-LIST-61 | render | 正常系 | [スマートフォンで短い Card をスクロールなしで読める](#playwright-card-list-61) |
| PLAYWRIGHT-CARD-LIST-62 | interaction | 正常系 | [解答プレビューを閉じずに前後の Card へ進む](#playwright-card-list-62) |
| PLAYWRIGHT-CARD-LIST-66 | interaction | 正常系 | [解答プレビューの下端から Card の面を切り替える](#playwright-card-list-66) |
| PLAYWRIGHT-CARD-LIST-67 | render | 正常系 | [短い裏面を表面と同じ文字の大きさで読める](#playwright-card-list-67) |
| PLAYWRIGHT-CARD-LIST-63 | render | 正常系 | [解答プレビューで Card のタグをすべて表示する](#playwright-card-list-63) |
| PLAYWRIGHT-CARD-LIST-65 | interaction | 正常系 | [横向きのスマートフォンで本文とタグを一緒にスクロールする](#playwright-card-list-65) |
| PLAYWRIGHT-CARD-LIST-64 | interaction | 正常系 | [解答プレビューで Card の学習状態を確かめる](#playwright-card-list-64) |
| PLAYWRIGHT-CARD-LIST-36 | interaction | 正常系 | [Card の解答プレビューを閉じて一覧へ戻れる](#playwright-card-list-36) |
| PLAYWRIGHT-CARD-LIST-37 | interaction | 正常系 | [解答の文章を選択できる](#playwright-card-list-37) |
| PLAYWRIGHT-CARD-LIST-38 | interaction | 正常系 | [解答のリンクと脚注をたどれる](#playwright-card-list-38) |
| PLAYWRIGHT-CARD-LIST-39 | interaction | 正常系 | [解答の本文をキーボードで縦にスクロールできる](#playwright-card-list-39) |
| PLAYWRIGHT-CARD-LIST-40 | interaction | 正常系 | [解答のコードをキーボードで横にスクロールできる](#playwright-card-list-40) |
| PLAYWRIGHT-CARD-LIST-41 | interaction | 正常系 | [解答の数式をキーボードで横にスクロールできる](#playwright-card-list-41) |
| PLAYWRIGHT-CARD-LIST-42 | render | 正常系 | [Card 一覧に学習情報を表示できる](#playwright-card-list-42) |
| PLAYWRIGHT-CARD-LIST-43 | interaction | 異常系 | [存在しない Deck から復帰できる](#playwright-card-list-43) |
| PLAYWRIGHT-CARD-LIST-44 | interaction | 正常系 | [Card の削除を取り消せる](#playwright-card-list-44) |
| PLAYWRIGHT-CARD-LIST-45 | interaction | 正常系 | [削除成功の応答後に一覧を更新する](#playwright-card-list-45) |
| PLAYWRIGHT-CARD-LIST-46 | interaction | 異常系 | [削除失敗の応答後に同じ Card を再試行する](#playwright-card-list-46) |
| PLAYWRIGHT-CARD-LIST-47 | interaction | 異常系 | [読めない Card の件数と結果の回復を表示する](#playwright-card-list-47) |
| PLAYWRIGHT-CARD-LIST-48 | interaction | 正常系 | [Card 一覧からキーボードで画面を移る](#playwright-card-list-48) |
| PLAYWRIGHT-CARD-LIST-49 | interaction | 正常系 | [フィルター不一致の0件から条件を確認して変更する](#playwright-card-list-49) |
| PLAYWRIGHT-CARD-LIST-50 | render | 正常系 | [同じ Deck のタグだけを重複なく候補にする](#playwright-card-list-50) |
| PLAYWRIGHT-CARD-LIST-51 | interaction | 正常系 | [割り当てがなくなった選択済みタグだけを解除して閲覧する](#playwright-card-list-51) |
| PLAYWRIGHT-CARD-LIST-53 | render | 正常系 | [削除の確認モーダルを画面の中央に表示する](#playwright-card-list-53) |
| PLAYWRIGHT-CARD-LIST-56 | render | 正常系 | [狭い画面でタグの枠と残り件数を欠けずに表示する](#playwright-card-list-56) |

<a id="playwright-card-list-01"></a>

### PLAYWRIGHT-CARD-LIST-01 Deck 名を確かめて一度の操作で Card 作成画面を開く

カテゴリ: `interaction`

区分: 正常系

Given:

- Card が5件ある対象 Deck の Deck View を表示している。

When:

- Card 一覧画面を開く。

Then:

- 対象 Deck の名前がページ見出しとして表示され、Card 件数「5 cards」が表示される。
- メニューを開かずに選べる「Add card」ボタンが表示され、高さは 44px 以上である。

When:

- 「Add card」ボタンを選ぶ。

Then:

- 同じ Deck の Card 作成画面が表示される。

<a id="playwright-card-list-54"></a>

### PLAYWRIGHT-CARD-LIST-54 文字を200%にしても Deck 名と Card の追加操作を読める

カテゴリ: `render`

区分: 正常系

Given:

- 390x844 の画面で、Card のある対象 Deck「Japanese verbs」の Card 一覧画面を表示している。

When:

- ページの基準文字サイズを200%にする。

Then:

- Deck 名の見出しは省略されず全文を表示し、単語の途中で改行しない。
- 「Add card」ボタンは画面内に収まって表示され、高さは 44px 以上である。

<a id="playwright-card-list-02"></a>

### PLAYWRIGHT-CARD-LIST-02 Card 未作成の空状態を表示する

カテゴリ: `render`

区分: 正常系

Given:

- 対象 Deck に Card が一つもない。

When:

- Card 一覧画面を開く。

Then:

- Card がまだないことと、追加する操作が表示される。

<a id="playwright-card-list-03"></a>

### PLAYWRIGHT-CARD-LIST-03 フィルターによる0件状態を表示する

カテゴリ: `render`

区分: 正常系

Given:

- 対象 Deck に Card があるが、閲覧フィルターに一致するものはない。

When:

- Card 一覧画面を開く。

Then:

- 絞り込み結果が0件であることが表示され、Card 未作成の案内とは区別される。

<a id="playwright-card-list-55"></a>

### PLAYWRIGHT-CARD-LIST-55 保存済みフィルターで表示中の Card 件数を Deck 名の下に表示する

カテゴリ: `render`

区分: 正常系

Given:

- 対象 Deck に Card が3件あり、保存済みの閲覧フィルター `shared` は2件に一致する。Deck View を表示している。

When:

- Card 一覧画面を開く。

Then:

- 一覧には2件の Card が表示され、件数は「2 cards」と表示される。
- 件数は Deck 名の見出しの下に表示される。

<a id="playwright-card-list-57"></a>

### PLAYWRIGHT-CARD-LIST-57 スマートフォンで並び順・タグ・追加を1行に並べる

カテゴリ: `render`

区分: 正常系

Given:

- 375x812 の画面で、Card のある対象 Deck の Card 一覧画面を表示している。

When:

- 表示言語を日本語にする。

Then:

- 並び順の選択欄、「タグ」ボタン、「カードを追加」ボタンが重ならずに同じ行へ並び、画面内に収まる。
- 三つの操作の高さはいずれも 44px 以上である。

<a id="playwright-card-list-58"></a>

### PLAYWRIGHT-CARD-LIST-58 長い表面を2行まで表示する

カテゴリ: `render`

区分: 正常系

Given:

- 375x812 の画面を使い、対象 Deck に2行を超える長い表面の Card がある。

When:

- Card 一覧画面を開く。

Then:

- 表面は2行で表示され、続きは省略される。
- Card の操作メニューの起点が画面内で利用できる。

<a id="playwright-card-list-04"></a>

### PLAYWRIGHT-CARD-LIST-04 学習の復習期限で閲覧を0件にしない

カテゴリ: `render`

区分: 正常系

Given:

- 対象 Deck に復習期限が未来の Card だけがあり、閲覧フィルターは未指定である。

When:

- Card 一覧画面を開く。

Then:

- 対象 Deck の Card を全件表示でき、復習対象0件を理由に非表示にしない。

<a id="playwright-card-list-05"></a>

### PLAYWRIGHT-CARD-LIST-05 選んだ Card を閲覧する

カテゴリ: `interaction`

区分: 正常系

Given:

- 内容の異なる二つの Card が一覧にある。

When:

- Enter・Space・ポインターで対象 Card の閲覧を選ぶ。

Then:

- 選んだ Card の名前付きプレビューを裏面から表示し、もう片方の Card の内容と取り違えない。
- プレビュー内へフォーカスが移り、背景操作と画面移動のショートカットは利用できない。

<a id="playwright-card-list-06"></a>

### PLAYWRIGHT-CARD-LIST-06 選択タグを解除して一覧を更新する

カテゴリ: `interaction`

区分: 正常系

Given:

- 二つのタグで絞り込んだ一覧を表示している。

When:

- 片方の選択タグを解除する。

Then:

- 解除したタグが選択表示から消え、残った条件に一致する Card が表示される。

<a id="playwright-card-list-07"></a>

### PLAYWRIGHT-CARD-LIST-07 Card の拡大表示を閉じる

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面から Card の拡大表示を開いている。

When:

- 閉じる操作を選ぶ。

Then:

- 拡大表示が閉じ、接続済みで操作可能な元の表示ボタンへフォーカスが戻る。
- 一覧を再び操作できる。

<a id="playwright-card-list-08"></a>

### PLAYWRIGHT-CARD-LIST-08 標準順に戻す

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面で標準とは異なる順序を選んでいる。

When:

- 標準順を選ぶ。

Then:

- 標準順の選択が表示され、同じ Card 群が標準順に並ぶ。

<a id="playwright-card-list-09"></a>

### PLAYWRIGHT-CARD-LIST-09 メニューから Card を編集する

カテゴリ: `interaction`

区分: 正常系

Given:

- 対象 Card の操作メニューを開いている。

When:

- 編集を選ぶ。

Then:

- メニューが閉じ、同じ Card の編集画面が表示される。

<a id="playwright-card-list-10"></a>

### PLAYWRIGHT-CARD-LIST-10 [TODO] 空の理由を断定できない間は誤案内しない

カテゴリ: `render`

区分: 正常系

Given:

- Card の表示準備中で、空である理由をまだ確定できない。

When:

- Card 一覧画面を確認する。

Then:

- Card 未作成やフィルター不一致と断定した案内は表示されない。

<a id="playwright-card-list-11"></a>

### PLAYWRIGHT-CARD-LIST-11 長い選択タグの名前を確認できる

カテゴリ: `render`

区分: 正常系

Given:

- 長い名前のタグを閲覧フィルターで選択している。

When:

- Card 一覧画面の選択タグを確認する。

Then:

- タグ名が失われず、表示または読み上げ名から名前を確認できる。

<a id="playwright-card-list-12"></a>

### PLAYWRIGHT-CARD-LIST-12 タグ解除後に残るタグへフォーカスを移す

カテゴリ: `interaction`

区分: 正常系

Given:

- 複数の選択タグが表示され、一つの解除操作にフォーカスしている。

When:

- そのタグをキーボードで解除する。

Then:

- 残ったタグの解除操作へフォーカスが移り、続けて操作できる。

<a id="playwright-card-list-13"></a>

### PLAYWRIGHT-CARD-LIST-13 最後のタグ解除後はフィルターへ戻る

カテゴリ: `interaction`

区分: 正常系

Given:

- 選択タグが一つだけあり、その解除操作にフォーカスしている。

When:

- タグを解除する。

Then:

- 選択タグが消え、フィルター操作へフォーカスが戻る。

<a id="playwright-card-list-14"></a>

### PLAYWRIGHT-CARD-LIST-14 Tab 移動だけでは選択を変えない

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面で閲覧タグを選択している。

When:

- Tab でフィルター内を移動する。

Then:

- フォーカスだけが移り、選択タグと絞り込み結果は変わらない。

<a id="playwright-card-list-15"></a>

### PLAYWRIGHT-CARD-LIST-15 メニューを一つに保ち対象の削除で閉じる

カテゴリ: `interaction`

区分: 正常系

Given:

- 複数の Card があり、一つのメニューを開いている。

When:

- 別の Card のメニューを開き、その Card が外部更新で一覧から消える。

Then:

- 二つのメニューは同時に表示されず、消えた Card のメニューも残らない。

<a id="playwright-card-list-16"></a>

### PLAYWRIGHT-CARD-LIST-16 並べ替え後も選んだ Card を操作する

カテゴリ: `interaction`

区分: 正常系

Given:

- 生存する Card の閲覧ボタン、またはその Card のメニュー内の編集操作にフォーカスしている。

When:

- 行を並べ替え、別の Card を削除・再表示した後、フォーカスしていた操作を実行する。

Then:

- 生存する同じ操作へフォーカスを保ち、行の位置ではなく元の Card の閲覧・編集を実行する。

<a id="playwright-card-list-17"></a>

### PLAYWRIGHT-CARD-LIST-17 空状態から Card 作成を始める

カテゴリ: `interaction`

区分: 正常系

Given:

- 対象 Deck に Card がなく、空状態の案内が表示されている。

When:

- 案内から追加を選ぶ。

Then:

- 同じ Deck の Card 作成画面が表示される。

<a id="playwright-card-list-18"></a>

### PLAYWRIGHT-CARD-LIST-18 0件状態からフィルターを解除する

カテゴリ: `interaction`

区分: 正常系

Given:

- Card は存在するが、閲覧フィルターで0件になっている。

When:

- 0件の案内からフィルターを解除する。

Then:

- 選択条件が解除され、対象 Deck の Card が表示される。

<a id="playwright-card-list-19"></a>

### PLAYWRIGHT-CARD-LIST-19 行の編集操作で対象を取り違えない

カテゴリ: `interaction`

区分: 正常系

Given:

- 内容の異なる複数の Card が一覧にある。

When:

- 一つの行の編集操作を選ぶ。

Then:

- その Card の表面・裏面を持つ編集画面が表示される。

<a id="playwright-card-list-20"></a>

### PLAYWRIGHT-CARD-LIST-20 処理中の Card を操作させない

カテゴリ: `render`

区分: 正常系

Given:

- 一覧の一つの Card の削除を確定し、確認モーダルで処理結果を待っている。

When:

- Card 一覧画面を確認する。

Then:

- 削除処理中は対象の再操作と背景の Card 操作を受け付けない。
- 処理が完了するとモーダルが閉じ、残った Card を操作できる。

<a id="playwright-card-list-21"></a>

### PLAYWRIGHT-CARD-LIST-21 選んだ Card の削除を開始する

カテゴリ: `interaction`

区分: 正常系

Given:

- 複数の Card が一覧にある。

When:

- 一つの Card の削除操作を選ぶ。

Then:

- その Card が削除対象として扱われ、別の Card が対象にならない。確認が必要な場合は確定前に一覧から消えない。

<a id="playwright-card-list-22"></a>

### PLAYWRIGHT-CARD-LIST-22 操作不可の Card にメニューを開かない

カテゴリ: `render`

区分: 正常系

Given:

- Card のメニュー操作が無効な状態である。

When:

- メニューを開く操作を試みる。

Then:

- 操作メニューが表示されず、Card の内容も変わらない。

<a id="playwright-card-list-23"></a>

### PLAYWRIGHT-CARD-LIST-23 開いた時点の解答を開き直すまで保持する

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧から長い解答を開き、本文を途中までスクロールしている。対象 Deck には学習中のセッションがある。

When:

- 同じ Card の本文とタグの更新を受け取り、プレビューを閉じて同じ Card を開き直す。

Then:

- 閲覧中は開いた時点の本文とタグによる表示、読み取り位置とフォーカスを維持する。
- 一覧の更新後も同じ起点へ戻り、開き直すと新しい本文とタグによる表示になる。
- プレビューの開閉は Card・Deck・セッション・設定を変更しない。

<a id="playwright-card-list-24"></a>

### PLAYWRIGHT-CARD-LIST-24 起点の Card が消えた後は並び順へ戻る

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧から解答プレビューを開いている。

When:

- 次の Card へ進む操作にフォーカスしている間に、更新により起点の Card を含む一覧の全 Card がなくなり、残っている解答プレビューを閉じる。

Then:

- 一覧にない Card の解答は読めたままで、前後の Card へは進めない。フォーカスは次へ進む操作に残る。
- プレビューが閉じ、別の Card や画面外へ移らず、並び順操作へフォーカスが移る。
- 一覧は Card 未作成の案内を表示する。

<a id="playwright-card-list-25"></a>

### PLAYWRIGHT-CARD-LIST-25 解答プレビュー中も通知を確認できる

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧から解答プレビューを開いている。

When:

- 自動では消えない警告通知を受け取り、通知を消さずに解答プレビューを閉じる。

Then:

- 表示中のプレビュー内で同じ通知の表示と読み上げ領域を一つだけ利用できる。通知はフォーカスを奪わず、背景の通知を消す操作は利用できない。
- プレビューを閉じても通知を失わず、通常の通知表示と通知を消す操作へ戻る。フォーカスは元の Card の表示操作へ戻る。

<a id="playwright-deck-filter-01"></a>

### PLAYWRIGHT-DECK-FILTER-01 閲覧タグをまとめて解除する

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面で複数の閲覧タグを選択している。

When:

- Clear を選ぶ。

Then:

- 選択タグがなくなり、タグで除外されていた Card も表示される。

<a id="playwright-deck-filter-02"></a>

### PLAYWRIGHT-DECK-FILTER-02 折りたたまれたタグを表示する

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面のタグ候補が折りたたまれている。

When:

- 追加のタグを表示する操作を選ぶ。

Then:

- 隠れていたタグが表示され、選択できる。

<a id="playwright-deck-filter-03"></a>

### PLAYWRIGHT-DECK-FILTER-03 タグ選択を一覧へ反映する

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面にタグ A を持つ Card と持たない Card がある。

When:

- タグ A を選ぶ。

Then:

- タグ A が選択済みになり、A を持つ Card だけが表示される。

<a id="playwright-deck-filter-04"></a>

### PLAYWRIGHT-DECK-FILTER-04 同じタグを重複して表示しない

カテゴリ: `interaction`

区分: 正常系

Given:

- 複数の Card が同じタグを持つ Deck の一覧を開いている。
- タグ選択の表示境界では、選択値 one が重複している状態から two を追加する場合と、one を解除する場合も独立して確認する。

When:

- そのタグを選ぶ。

Then:

- 候補と選択表示に同名のタグが重複せず、タグによる絞り込みが適用される。
- 重複した選択の表示件数は1件となる。two の追加では one・two を一つずつ、one の解除では空の選択を通知する。

<a id="playwright-deck-filter-05"></a>

### PLAYWRIGHT-DECK-FILTER-05 Any と All で絞り込み結果を変える

カテゴリ: `interaction`

区分: 正常系

Given:

- タグ A のみ、B のみ、A と B の両方を持つ3枚の Card がある。

When:

- A と B を選び、Any から All へ切り替える。

Then:

- Any では3枚、All では両方のタグを持つ1枚が表示される。

<a id="playwright-deck-filter-17"></a>

### PLAYWRIGHT-DECK-FILTER-17 選んだ一致条件を選んでいない側から見分けられる

カテゴリ: `interaction`

区分: 正常系

Given:

- タグを持つ Card があり、タグの絞り込みを開いて Any が選ばれている。
- ライトとダークの配色を独立した表示例とする。

When:

- Any が選ばれた状態を表示し、次に All を選ぶ。

Then:

- 選ばれた Any の縁は、選ばれていない側が見せる背景に対して 3:1 以上のコントラストを持つ。選ばれていない All の縁は縁取りを持たず、同じ背景に対するコントラストは 1 である。
- All を選んだ後は、選ばれた All の縁が同じ背景に対して 3:1 以上のコントラストを持ち、選ばれていない Any の縁のコントラストは 1 である。

<a id="playwright-deck-filter-06"></a>

### PLAYWRIGHT-DECK-FILTER-06 候補から消えた選択タグも解除できる

カテゴリ: `interaction`

区分: 正常系

Given:

- 閲覧フィルターには選択タグがあるが、その一部を持つ Card がなくなっている。候補や選択に同名値が重複する状態も確認する。

When:

- タグ候補を開く。

Then:

- 選択済みのタグが先頭に重複なく残り、その後に未選択の候補が元の順で並ぶ。候補外になったタグも解除できる。
- 追加表示したタグを選んで折りたたむと、そのタグも選択済みの並びに残り、追加表示の件数から除かれる。

<a id="playwright-deck-filter-07"></a>

### PLAYWRIGHT-DECK-FILTER-07 追加表示したタグをキーボードで選ぶ

カテゴリ: `interaction`

区分: 正常系

Given:

- タグ候補が折りたたまれている。

When:

- 候補を展開し、キーボードで追加表示されたタグへ移動して選ぶ。追加された全候補から折りたたみ操作まで Tab で移動し、Space で折りたたむ場合も確認する。

Then:

- 最初の追加候補にフォーカスが移る。選んだタグが選択済みになり、その条件で一覧が更新される。
- 追加候補を順にキーボードで移動でき、折りたたむと追加表示の操作へフォーカスが戻る。

<a id="playwright-deck-filter-08"></a>

### PLAYWRIGHT-DECK-FILTER-08 解除で隠れるタグからフォーカスを移す

カテゴリ: `interaction`

区分: 正常系

Given:

- 選択中であることによって表示されているタグにフォーカスしている。

When:

- そのタグを解除する。

Then:

- タグが隠れても、表示中の操作へフォーカスが移り、操作を続けられる。

<a id="playwright-deck-filter-09"></a>

### PLAYWRIGHT-DECK-FILTER-09 最後の候補外タグを解除する

カテゴリ: `interaction`

区分: 正常系

Given:

- Card が持たなくなったタグだけを選択している。

When:

- そのタグを解除する。

Then:

- 候補外タグが選択表示から消え、存在しないタグにフォーカスが残らない。

<a id="playwright-deck-filter-10"></a>

### PLAYWRIGHT-DECK-FILTER-10 Clear が無効になる前にフォーカスを移す

カテゴリ: `interaction`

区分: 正常系

Given:

- 選択タグがあり、Clear にフォーカスしている。

When:

- すべてのタグを解除する。

Then:

- Clear が無効になってもフォーカスを失わず、利用可能なフィルター操作へ移る。

<a id="playwright-deck-filter-16"></a>

### PLAYWRIGHT-DECK-FILTER-16 スマートフォンで Clear と一致条件を指で押せる大きさにする

カテゴリ: `render`

区分: 正常系

Given:

- タッチ操作の 390x844 の画面で、タグ付き Card がある Card 一覧を表示している。

When:

- フィルター欄を開き、タグを一つ選ぶ。

Then:

- 有効になった Clear と、一致条件の Any・All の各選択肢の操作範囲が幅・高さとも 44px 以上ある。

<a id="playwright-deck-filter-11"></a>

### PLAYWRIGHT-DECK-FILTER-11 8件以下では追加表示操作を出さない

カテゴリ: `render`

区分: 正常系

Given:

- タグ候補が8件以下である。

When:

- Card 一覧画面のフィルターを開く。

Then:

- すべての候補を表示し、追加表示のためのボタンは表示しない。

<a id="playwright-deck-filter-12"></a>

### PLAYWRIGHT-DECK-FILTER-12 タグ候補がなくても一致条件を保持する

カテゴリ: `render`

区分: 正常系

Given:

- タグ候補がなく、閲覧フィルターの一致条件は All である。

When:

- Card 一覧画面のフィルターを開く。

Then:

- 候補がないことだけでは Any に変更されず、All の選択が保たれる。

<a id="playwright-deck-filter-13"></a>

### PLAYWRIGHT-DECK-FILTER-13 大量の選択タグをスクロールして確認する

カテゴリ: `render`

区分: 正常系

Given:

- 一画面に収まらない80件の閲覧タグを選択している。タグ選択の表示境界では、120件の候補をすべて選択した状態も確認する。

When:

- 選択タグの領域をスクロールする。

Then:

- 選択タグの一覧とタグ候補は高さが制限された縦スクロール領域となり、すべての選択タグを確認・解除できる。
- 120件を選択した場合も選択件数と全候補を保持し、追加表示の操作を出さずに縦スクロールできる。

<a id="playwright-deck-filter-14"></a>

### PLAYWRIGHT-DECK-FILTER-14 長い候補タグ名を確認できる

カテゴリ: `render`

区分: 正常系

Given:

- 長い名前のタグ候補がある。

When:

- Card 一覧画面のフィルターを開く。

Then:

- 候補の名前を表示または読み上げ名で確認でき、選択後も同じ名前を確認できる。

<a id="playwright-deck-filter-15"></a>

### PLAYWRIGHT-DECK-FILTER-15 言語が変わってもタグの展開を保つ

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面で追加のタグ候補を展開している。

When:

- 表示言語を日本語へ変更する。

Then:

- 操作名が日本語へ変わり、展開状態とタグ名と選択内容は保たれる。

<a id="playwright-card-list-26"></a>

### PLAYWRIGHT-CARD-LIST-26 [TODO] Card を追加が新しい順に表示できる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck に追加日時が異なる Card と、追加日時が同じ Card が存在する。絞り込みなしと、一部の Card に一致する閲覧タグを選択した状態を独立した入力例とする。
- Card 一覧は標準の順序で表示され、既存の学習セッションがある。

When:

- キーボードで並び順の「追加が新しい順」を選択する。

Then:

- 追加日時が新しい Card から表示され、同じ追加日時では標準の相対順序を維持する。編集日時は順序に影響しない。
- 件数とタグ候補、フィルターに一致する Card は変わらない。
- Card・Deck の内容や既存の学習の出題順・現在位置は変わらない。
- 新しく始める学習の対象や出題順にも影響しない。

<a id="playwright-card-list-27"></a>

### PLAYWRIGHT-CARD-LIST-27 Card の表示順を標準へ戻せる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck の Card 一覧で「追加が新しい順」を選択している。絞り込みなしと、一部の Card に一致する閲覧タグを選択した状態を独立した入力例とし、確認中は Card を追加・更新・削除しない。
- 対象 Deck に既存の学習セッションがある。

When:

- キーボードで並び順の「標準」を選択する。

Then:

- その時点の標準の順序へ戻り、件数・Card と Deck の内容・学習の出題順と現在位置は変わらない。

<a id="playwright-card-list-28"></a>

### PLAYWRIGHT-CARD-LIST-28 並び替え後も選択した Card のプレビューと行操作を利用できる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck の Card 一覧を「追加が新しい順」で表示している。

When:

- 対象 Card の解答プレビューを開閉するか、行操作を選択する。

Then:

- プレビューと行操作は選択した Card を対象とし、プレビュー開閉後も並び順を保つ。

<a id="playwright-card-list-29"></a>

### PLAYWRIGHT-CARD-LIST-29 [TODO] 別 Card の変更後も行のフォーカスとメニューを維持できる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck の Card 一覧を「追加が新しい順」で表示している。
- 操作可能な行にフォーカスがあるか、対象 Card のメニューを開いている。

When:

- 別 Card が追加・更新・削除されるか、メニュー対象の Card が削除される。

Then:

- 別 Card の変更では、残る行のフォーカスとメニューを保つ。対象 Card が削除された場合はメニューを閉じる。

<a id="playwright-card-list-30"></a>

### PLAYWRIGHT-CARD-LIST-30 [TODO] フィルター保存中も並び替えでき、禁止中の操作は実行できない

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck の Card 一覧を開いている。
- フィルター自動保存中、Card の変更中、またはダイアログ表示中である。

When:

- 並び順や、その状態で禁止されている行の操作を選択しようとする。

Then:

- フィルター自動保存中も並び順を選択できる。
- Card の変更中やダイアログ表示中に禁止されている操作は引き続き実行できない。

<a id="playwright-card-list-31"></a>

### PLAYWRIGHT-CARD-LIST-31 画面を離れるか Deck を変更すると並び順が標準に戻る

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck の Card 一覧で「追加が新しい順」を選択している。

When:

- 一覧画面から離れて戻るか、表示する Deck を変更する。

Then:

- 並び順は標準に戻る。解答プレビューから編集して保存した場合だけは PLAYWRIGHT-CARD-LIST-68 に従う。

<a id="playwright-card-list-32"></a>

### PLAYWRIGHT-CARD-LIST-32 [TODO] フィルター保存中に変更しても最後の選択を維持できる

カテゴリ: `interaction`

区分: 正常系

Given:

- 対象 Deck の Card 一覧でタグフィルターの保存応答を保留している。

When:

- 保存中に条件を続けて変更し、別画面へ移動して戻る。

Then:

- 保存中も変更でき、最後の選択が以前の条件に戻らない。

<a id="playwright-card-list-33"></a>

### PLAYWRIGHT-CARD-LIST-33 [TODO] 言語やフィルターを変更しても並び順を保持できる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck の Card 一覧で「追加が新しい順」を選択している。

When:

- 言語またはフィルターを変更し、フィルターでは結果0件となる条件も選択する。

Then:

- 言語・フィルター変更後や結果0件でも、選択した並び順を保持する。

<a id="playwright-card-list-34"></a>

### PLAYWRIGHT-CARD-LIST-34 [TODO] フィルター保存失敗後も選択を維持して次の変更を保存できる

カテゴリ: `interaction`

区分: 異常系

Given:

- 対象 Deck の Card 一覧を開いており、タグフィルター保存先は失敗、成功の順に応答する。

When:

- 条件を変更し、保存失敗後に再度変更して、保存後に再表示する。

Then:

- 保存失敗を通知し、選択を維持する。次の保存に成功すると選択中の全条件を再表示できる。

<a id="playwright-card-list-35"></a>

### PLAYWRIGHT-CARD-LIST-35 [TODO] Card の解答プレビューを開ける

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck に、両面の本文を持つ Card がある。

When:

- Card 一覧の対象 Card へキーボードで移動し、表示を選ぶ。

Then:

- 対象 Card の名前付き解答プレビューを裏面から表示し、裏面の本文に初期フォーカスを置く。
- 選択中の面のタブ、編集、閉じる操作、本文、タグ、前後の Card へ進む操作、その間にある面を切り替える操作へキーボードで移動でき、Tab と Shift+Tab はプレビュー内を循環する。長い表面も自身のタブの中でキーボードでスクロールできる。
- 本文を読む間は背景の一覧・フィルター・並び順・画面移動の操作へ移らない。

<a id="playwright-card-list-59"></a>

### PLAYWRIGHT-CARD-LIST-59 Card の表面と裏面を切り替えて片方だけを表示する

カテゴリ: `interaction`

区分: 正常系

Given:

- 両面の本文を持つ Card の解答プレビューを開き、裏面を表示している。

When:

- 表面のタブを選び、続けて選択中のタブで左右の矢印キー、End、Home を押す。最後にプレビューを閉じて開き直す。

Then:

- 選んだ面の本文だけを表示し、もう片方の面を同時に表示しない。
- キーで切り替えると、フォーカスも選んだ面のタブへ移る。
- 開き直すと裏面から表示する。

<a id="playwright-card-list-60"></a>

### PLAYWRIGHT-CARD-LIST-60 解答プレビューから Card を編集する

カテゴリ: `interaction`

区分: 正常系

Given:

- 複数の Card がある一覧で、2件目の Card の解答プレビューを開いている。

When:

- プレビューの編集操作を選ぶ。

Then:

- 表示していた Card の編集画面へ移り、別の Card の内容を表示しない。プレビューは残らない。

<a id="playwright-card-list-68"></a>

### PLAYWRIGHT-CARD-LIST-68 解答プレビューから編集した Card に保存後も戻る

カテゴリ: `interaction`

区分: 正常系

Given:

- 320x568 の viewport で5件の Card を「追加が新しい順」で表示し、末尾の Card の解答プレビューから編集画面を開いている。

When:

- 裏面の本文を変更して保存する。プレビューを閉じ、続けて行のメニューから別の Card の編集画面を開いて取り消す。

Then:

- 保存すると、編集した Card の解答プレビューを裏面から表示する。保存後の本文、「追加が新しい順」での何件目か、更新の通知を確認できる。
- 閉じると、編集した Card の行が見え、その表示操作へフォーカスが移る。
- 別の Card の編集を取り消して一覧へ戻っても、プレビューは開かない。

<a id="playwright-card-list-61"></a>

### PLAYWRIGHT-CARD-LIST-61 スマートフォンで短い Card をスクロールなしで読める

カテゴリ: `render`

区分: 正常系

Given:

- 320x568 と 375x812 の各 viewport で Card 一覧を表示している。

When:

- 両面とも短い Card の解答プレビューを開き、裏面と表面を順に表示する。

Then:

- 面のタブ、編集、閉じる操作が1行に並び、それぞれの高さが 44px 以上ある。
- どちらの面にも縦スクロールが生じない。

<a id="playwright-card-list-62"></a>

### PLAYWRIGHT-CARD-LIST-62 解答プレビューを閉じずに前後の Card へ進む

カテゴリ: `interaction`

区分: 正常系

Given:

- 5件の Card を「追加が新しい順」で表示し、先頭の Card の解答プレビューを裏面で開いている。

When:

- 次の Card へ進む操作を末尾まで続け、末尾でもう一度選ぶ。続けて前の Card へ戻る操作を選び、Escape で閉じる。

Then:

- 一覧に表示している並び順で Card が切り替わる。裏面を見ていても、進んだ先の Card は表面から表示する。何件目かと全件数を表示する。
- 先頭では前へ、末尾では次へ進めない。末尾に着いてもフォーカスは次へ進む操作に残る。
- 閉じると、最初に開いた Card ではなく最後に表示した Card の行が見え、その表示操作へフォーカスが移る。

<a id="playwright-card-list-66"></a>

### PLAYWRIGHT-CARD-LIST-66 解答プレビューの下端から Card の面を切り替える

カテゴリ: `interaction`

区分: 正常系

Given:

- 320x568 と 375x812 の各 viewport で、次の Card へ進んだ解答プレビューが表面を表示している。

When:

- 前後の Card へ進む操作の間にある、裏面を見る操作を選ぶ。続けて同じ位置の、表面を見る操作を選ぶ。

Then:

- 裏面だけを表示し、続けて表面だけを表示する。面のタブの選択も合わせて変わる。
- 切り替える操作は高さが 44px 以上あり、前後の Card へ進む操作と1行に並ぶ。切り替えてもフォーカスはその操作に残る。

<a id="playwright-card-list-67"></a>

### PLAYWRIGHT-CARD-LIST-67 短い裏面を表面と同じ文字の大きさで読める

カテゴリ: `render`

区分: 正常系

Given:

- 320x568 と 375x812 の各 viewport で、裏面が60文字の Card、65文字の Card、5行の Card をこの順で一覧に表示している。どの裏面もコードや数式ではない。

When:

- 60文字の Card の解答プレビューを開き、続けて残りの Card へ順に進んで裏面を表示する。

Then:

- 60文字の裏面は、表面と同じ文字の大きさで縦にスクロールせずに読める。
- 60文字または4行を超える裏面は、通常の本文の大きさで表示する。

<a id="playwright-card-list-63"></a>

### PLAYWRIGHT-CARD-LIST-63 解答プレビューで Card のタグをすべて表示する

カテゴリ: `render`

区分: 正常系

Given:

- 320x568 と 375x812 の各 viewport で、一覧の行には収まらない5件のタグを持つ Card を表示している。タグの1件は長い名前である。

When:

- その Card の解答プレビューを開き、裏面と表面を順に表示する。

Then:

- どちらの面でも本文の下に5件すべてのタグを元の順で表示する。
- 5件のタグは、タグの領域を縦にも横にもスクロールせずに見える。

<a id="playwright-card-list-65"></a>

### PLAYWRIGHT-CARD-LIST-65 横向きのスマートフォンで本文とタグを一緒にスクロールする

カテゴリ: `interaction`

区分: 正常系

Given:

- 812x375 の viewport で、画面より長い裏面とタグを持つ Card の解答プレビューを開いている。

When:

- タグまでスクロールし、表面を選んでから裏面へ戻る。

Then:

- 本文の下のタグまでスクロールで届き、その間も面のタブと閉じる操作は同じ位置に残る。
- 裏面へ戻ると本文の先頭から表示する。

<a id="playwright-card-list-64"></a>

### PLAYWRIGHT-CARD-LIST-64 解答プレビューで Card の学習状態を確かめる

カテゴリ: `interaction`

区分: 正常系

Given:

- まだ評価していない Card と、評価した直後で次回の復習日時が翌日の Card を一覧に表示している。

When:

- 評価していない Card の解答プレビューを開き、評価済みの Card へ進む。閉じたあと、復習日時を過ぎてから評価済みの Card を開き直す。

Then:

- 評価していない Card には未学習であることを表示し、推定想起率を表示しない。
- 評価済みの Card には推定想起率と次回の復習日時を表示する。
- 復習日時を過ぎると復習期限が来ていることを表示し、推定想起率は評価した直後より下がる。

<a id="playwright-card-list-36"></a>

### PLAYWRIGHT-CARD-LIST-36 Card の解答プレビューを閉じて一覧へ戻れる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck の Card 一覧で、解答プレビューを開いている。

When:

- 本文とは独立した「カードを閉じる」操作、または Escape でプレビューを閉じる。

Then:

- プレビューが閉じ、接続済みで操作可能な起点へフォーカスが戻る。前後の Card へ進んだ場合は、最後に表示した Card の表示操作を起点とする。起点がなくなっている場合は、別の Card へ移さず一覧の並び順操作へ戻る。
- 一覧の絞り込みと並び順、Card の内容と学習結果は変わらず、一覧を再び操作できる。

<a id="playwright-card-list-37"></a>

### PLAYWRIGHT-CARD-LIST-37 解答の文章を選択できる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Card の解答プレビューに、選択できる文章を表示している。

When:

- ポインターをドラッグして解答の文章を選択する。

Then:

- 文章が選択され、プレビューは開いたままである。

<a id="playwright-card-list-38"></a>

### PLAYWRIGHT-CARD-LIST-38 解答のリンクと脚注をたどれる

カテゴリ: `interaction`

区分: 正常系

Given:

- 解答プレビューに脚注へのリンクと注番号、脚注から本文へ戻るリンクがある。

When:

- 解答のリンクと注番号から脚注へ移動し、それぞれ本文へ戻る。

Then:

- 脚注と元の注番号が表示範囲へ移り、プレビューは開いたままである。

<a id="playwright-card-list-39"></a>

### PLAYWRIGHT-CARD-LIST-39 解答の本文をキーボードで縦にスクロールできる

カテゴリ: `interaction`

区分: 正常系

Given:

- 解答プレビューに縦に長い本文を表示している。

When:

- 解答の本文へフォーカスし、PageDown を押す。

Then:

- 本文の下方へ読み取り位置が移り、プレビューは開いたままである。

<a id="playwright-card-list-40"></a>

### PLAYWRIGHT-CARD-LIST-40 解答のコードをキーボードで横にスクロールできる

カテゴリ: `interaction`

区分: 正常系

Given:

- 解答プレビューに横に長いコードを表示している。

When:

- コードへフォーカスし、右矢印キーを押す。

Then:

- コードの右方へ読み取り位置が移り、プレビューは開いたままである。

<a id="playwright-card-list-41"></a>

### PLAYWRIGHT-CARD-LIST-41 解答の数式をキーボードで横にスクロールできる

カテゴリ: `interaction`

区分: 正常系

Given:

- 解答プレビューに横に長い数式を表示している。

When:

- 数式へフォーカスし、右矢印キーを押す。

Then:

- 数式の右方へ読み取り位置が移り、プレビューは開いたままである。

<a id="playwright-card-list-42"></a>

### PLAYWRIGHT-CARD-LIST-42 [TODO] Card 一覧に学習情報を表示できる

カテゴリ: `render`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Deck に、タグ付きの Card がある。

When:

- 対象 Deck の Card 一覧を開く。

Then:

- 対象 Card の表面の本文とタグを表示する。

<a id="playwright-card-list-43"></a>

### PLAYWRIGHT-CARD-LIST-43 存在しない Deck から復帰できる

カテゴリ: `interaction`

区分: 異常系

Given:

- 開こうとしている URL の Deck は存在しない。

When:

- 存在しない Deck の Card 一覧を直接開き、Deck が利用できない旨の画面からホームへ戻る操作を選ぶ。

Then:

- Deck 一覧が表示される。

<a id="playwright-card-list-44"></a>

### PLAYWRIGHT-CARD-LIST-44 Card の削除を取り消せる

カテゴリ: `interaction`

区分: 正常系

Given:

- ログイン中のアカウントが所有する Card の操作メニューボタンから削除ダイアログを開いている。
- 対象 Card と削除を取り消せない旨が表示されている。

When:

- Cancel を選択する。

Then:

- ダイアログが閉じ、対象 Card の操作メニューボタンにフォーカスが戻る。
- 対象 Card の内容と学習状態を維持する。

<a id="playwright-card-list-45"></a>

### PLAYWRIGHT-CARD-LIST-45 [TODO] 削除成功の応答後に一覧を更新する

カテゴリ: `interaction`

区分: 正常系

Given:

- 対象 Deck に Card が1件あり、削除先は成功応答と対象 Card がなくなった結果を返す。

When:

- 一覧で対象 Card の削除を確定する。

Then:

- 削除成功を通知し、ダイアログを閉じ、Card 件数0の案内を表示する。
- 削除した Card を代わりの Card と取り違えず、他の Deck の内容と学習状態は変わらない。

<a id="playwright-card-list-46"></a>

### PLAYWRIGHT-CARD-LIST-46 [TODO] 削除失敗の応答後に同じ Card を再試行する

カテゴリ: `interaction`

区分: 異常系

Given:

- 対象 Card の削除先は拒否、成功の順に応答する。拒否時には対象 Card が利用できる結果を返す。

When:

- 削除し、失敗後にダイアログを開き直して再試行する。

Then:

- 失敗を通知して対象 Card を操作可能に戻し、再試行成功後にダイアログを閉じて一覧から対象 Card を除く。

<a id="playwright-card-list-47"></a>

### PLAYWRIGHT-CARD-LIST-47 [TODO] 読めない Card の件数と結果の回復を表示する

カテゴリ: `interaction`

区分: 異常系

Given:

- 同じ Deck の2枚のうち1枚、または2枚とも読み込めない結果を受け取っている。正常な Card と Deck は利用できる。

When:

- Card 一覧を開き、読めなかった Card が有効になった結果を順に受け取る。

Then:

- 正常な Card だけを表示し、全件が読めない場合も Deck と一覧の操作を利用できる。
- 読めない件数と保存データを変更していない警告を表示する。結果の回復で同じ本文の Card を再表示して件数を減らし、全件が正常になると警告を消す。
- 未評価として補完した Card を表示せず、画面の復旧操作だけで保存値を変更しない。

<a id="playwright-card-list-48"></a>

### PLAYWRIGHT-CARD-LIST-48 Card 一覧からキーボードで画面を移る

カテゴリ: `interaction`

区分: 正常系

Given:

- Card 一覧画面を開いており、入力欄やダイアログを操作していない。

When:

- t を押して Deck 一覧へ移り、Card 一覧へ戻って s を押す。

Then:

- t は Deck 一覧、s は Settings へそれぞれ一度だけ遷移し、Deck・Card の内容と学習状態は変わらない。

<a id="playwright-card-list-49"></a>

### PLAYWRIGHT-CARD-LIST-49 フィルター不一致の0件から条件を確認して変更する

カテゴリ: `interaction`

区分: 正常系

Given:

- 対象 Deck には Card があり、両方を持つ Card がない二つのタグを AND 条件で選択している。保存先は変更に成功する。

When:

- Card 一覧のフィルターを開いて条件を確認し、一つのタグを解除する。

Then:

- 変更前は0件とフィルター不一致を表示し、Card 未登録や全件表示へ切り替えない。
- 選択タグと AND 条件を確認でき、解除後は残る条件に一致する Card を表示する。

<a id="playwright-card-list-50"></a>

### PLAYWRIGHT-CARD-LIST-50 同じ Deck のタグだけを重複なく候補にする

カテゴリ: `render`

区分: 正常系

Given:

- 同じ Deck の複数 Card がタグを共有し、別 Deck の Card は固有のタグを持つ。

When:

- 対象 Deck の Card 一覧のタグ候補を開く。

Then:

- 同じ Deck のタグは一度ずつ表示し、別 Deck のタグと固定カテゴリを候補へ追加しない。

<a id="playwright-card-list-51"></a>

### PLAYWRIGHT-CARD-LIST-51 割り当てがなくなった選択済みタグだけを解除して閲覧する

カテゴリ: `interaction`

区分: 正常系

Given:

- 同じ Deck に2枚の Card があり、唯一そのタグを持つ Card から最後の割り当てを外した結果を受信済みである。
- Card 一覧では、そのタグの選択条件が残っている。タグが割り当てられた Card は0枚であり、一覧に一致する Card も0枚である。

When:

- 選択済みとして残るそのタグのチェックボックスだけを解除し、同じ Deck の閲覧を開く。全条件を解除する Clear は使わない。

Then:

- 割り当てが0枚でも、選択中はそのタグを解除できる。チェックを外すと選択が解除され、割り当てがないタグは候補から消える。
- Card 一覧では2枚を表示し、Deck 閲覧でも同じ条件で先頭の Card と「1 of 2」の位置を表示する。

<a id="playwright-card-list-53"></a>

### PLAYWRIGHT-CARD-LIST-53 削除の確認モーダルを画面の中央に表示する

カテゴリ: `render`

区分: 正常系

Given:

- Card 一覧画面を 390x844 と 1280x800 の各 viewport で表示している。

When:

- 一つの Card のメニューから削除を選び、確認モーダルを開く。

Then:

- 確認モーダルの左右の余白と上下の余白がそれぞれ 1px 以内で等しく、画面の中央に表示される。

<a id="playwright-card-list-56"></a>

### PLAYWRIGHT-CARD-LIST-56 狭い画面でタグの枠と残り件数を欠けずに表示する

カテゴリ: `render`

区分: 正常系

Given:

- 匿名ユーザーが所有する Deck の Card 一覧を 320x568 と 375x812 の各 viewport で表示している。
- Card のタグは「A」、長い英語の名前、「B」、「Review」、「Later」の5件である。

When:

- 対象 Card のタグの要約表示を確認する。

Then:

- 最初の2件のタグは枠全体が領域内に収まり、長い名前を省略しても枠の途中で切れない。
- 表示しないタグの残り件数を「+3」で表示し、その文字も領域内に収まる。
- タグの領域には横方向のはみ出しがなく、読み上げ名には5件すべての名前が残る。
- 対象 Card の操作メニューの起点が画面内で利用できる。
