# CardFormHeader

カードの作成・編集フォームの見出し。戻る操作と題名を1行に並べる。遷移は扱わず、戻る操作の通知までとする。

Storybook: `Features/Card Form/CardFormHeader`。

[コンポーネント](../../../src/features/card-form/ui/CardFormHeader.tsx) / [Story](../../../src/features/card-form/ui/CardFormHeader.stories.tsx) / [一覧・共通前提](../README.md)

## Story仕様

| Story | 入力・表示条件 | 期待する表示・操作 |
| --- | --- | --- |
| `Default` | 題名を渡し、説明は渡さない。 | 戻る操作と題名を1行に並べる。戻る操作は矢印だけで表示し、読み上げ名を持つ。 |
| `Disabled` | 操作不可の状態を渡す。 | 戻る操作を薄く表示し、押しても通知しない。 |
| `LongDescription` | 長いデッキ名を含む説明を渡す。 | 題名の下に説明を折り返して表示する。 |
| `MobileDark` | 320×568の暗い画面で長い説明を表示する。 | 矢印・題名・説明を暗い背景で判別でき、横にはみ出さない。 |
