# FullScreen

表示領域全体を使う配置。

Storybook: `Shared/Layout/FullScreen`。

[コンポーネント](../../../src/shared/ui/full-screen/FullScreen.tsx) / [Story](../../../src/shared/ui/full-screen/FullScreen.stories.tsx) / [一覧・共通前提](../README.md)

## Story仕様

| Story | 入力・表示条件 | 期待する表示・操作 |
| --- | --- | --- |
| `Default` | 明るいテーマで短い内容を置く。 | 表示領域の高さを使って内容を表示する。 |
| `InContainer` | Story側のコンテナ内に配置する。 | 親の中で全画面領域を使う際の配置を確認できる。 |
| `Mobile` | 320×568の明るい画面に短い内容を表示する。 | 内容が表示領域に収まり、画面外に欠けない。 |
| `Desktop` | 1280×800の画面で短い内容を表示する。 | 広い表示領域でも内容を表示領域に収める。 |
| `MobileDark` | 320×568の暗い画面に短い内容を表示する。 | 領域全体の暗色背景と読める本文を保つ。 |
