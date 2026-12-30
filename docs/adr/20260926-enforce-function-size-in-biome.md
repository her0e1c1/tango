Biome の noExcessiveLinesPerFunction を error・maxLines: 50 とし、対象の長い関数は責務に沿った小さな関数へ分割する。
`*.spec.ts` と `*.spec.tsx` だけを Biome lint の対象外とする。`*.tsx` には recommended と noExcessiveCognitiveComplexity を適用し、行数の上限は適用しない。整形・型検査・ESLint による検証は維持する。
