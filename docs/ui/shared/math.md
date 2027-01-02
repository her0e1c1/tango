# MathContent

数式を含む本文の読み取り表示。数式の計算結果は扱わない。

Storybook: `Shared/Content/Math`。

[コンポーネント](../../../src/shared/ui/content/Math.tsx) / [Story](../../../src/shared/ui/content/Math.stories.tsx) / [一覧・共通前提](../README.md)

## Story仕様

| Story | 入力・表示条件 | 期待する表示・操作 |
| --- | --- | --- |
| `Inline` | 文中に数式を含む本文を渡す。 | 数式を文章と同じ流れで表示する。 |
| `Block` | `$$`だけの行で上下を囲んだ表示数式を、前後の文章とともに渡す。 | 数式を文章とは別の行に、独立したブロックとして中央に表示する。 |
| `Markdown` | Markdownと数式を組み合わせた本文を渡す。 | Markdownの構造と数式を併せて表示する。箇条書きの項目には記号を付け、タスクリストの項目には付けない。 |
| `WideMobile` | 320×568の画面に、総和と分数を含む表示数式を渡す。 | 本文をブロックとして表示し、数式を画面幅の中に表示する。本文が画面全体を横に押し広げない。 |
| `Mistyped` | 文中と独立した行に、書きかけの数式を含む本文を渡す。 | 書きかけの数式は入力した記法のままエラー色で表示し、前後の文章も省かずに表示する。 |
| `Dark` | Markdownと数式を暗いテーマで表示する。 | 暗い背景で本文・数式・リンク・表の罫線を判別できる。 |
| `Tablet` | 768×1024の画面で文章、表示数式、Markdownの表を表示する。 | 文章を折り返し、数式と表の全内容を領域内で確認できる。 |
| `Desktop` | 1280×800の画面で長い本文と複数の数式を表示する。 | 文章と数式が重ならず、インラインと独立した数式を区別できる。 |
| `MobileDark` | 320×568の暗い画面で表示数式とMarkdownの表を表示する。 | 数式・本文・罫線が暗い背景に埋もれず、画面幅の中で全内容を読める。 |

`$$x$$`のように1行で書いた数式は、文中の数式として表示する。

画面幅を超える表示数式は数式だけを横にスクロールして右端まで読める。この操作は[PLAYWRIGHT-CARD-VIEW-50](../../test/integration/playwright/card-view.md#playwright-card-view-50)、書きかけの数式の周りの文章は[PLAYWRIGHT-CARD-VIEW-51](../../test/integration/playwright/card-view.md#playwright-card-view-51)、書きかけの数式の色は[PLAYWRIGHT-CARD-PLAYER-53](../../test/integration/playwright/deck-view.md#playwright-card-player-53)で、明暗両方のテーマを検証する。
