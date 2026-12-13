# Focus on Tango

This file is the backlog for quality, code, and documentation work, plus two planned features.
Check an item (`- [x]`) in the pull request that finishes it. Follow the rules in [AGENTS.md](AGENTS.md#focus-backlog).

## Quality

- [ ] Write the 204 `[TODO]` cases in `docs/test/**`. Recount with `grep -rc "\[TODO\]" docs/test`.
  - [ ] Playwright integration specs in `docs/test/integration/playwright/`, starting with `deck-list`, `study-session`, and `deck-import`.
  - [ ] Unit store specs in `docs/test/unit/store/`, starting with `study-session.md`.
  - [ ] Firestore specs, starting with `docs/test/integration/firestore/snapshot.md`.
  - [ ] E2E specs `docs/test/e2e/account.md` and `docs/test/e2e/study-session.md`.
- [ ] Implement the `it.todo` for `[FIRESTORE-DECK-06]` in `test/integration/firestore/deck.spec.ts`.
- [ ] Raise the unit coverage threshold for branches in `vitest.config.ts`. It is 85, while statements and functions are 91.
- [ ] Add unit specs for the small Feature actions that have none: `src/features/card-form/model/actions/*CardTag.ts`, `src/features/deck-deletion/model/actions/`, and `src/features/deck-filter/model/actions/`.
- [ ] Decide how `src/entities/card/api/replica.ts` is tested. Other Entity `api/` modules are covered by Firestore integration tests.
- [ ] Remove the `biome-ignore` in `src/shared/ui/button-interaction/buttonInteraction.ts` after biomejs/biome#11174 ships.

## Code

- [ ] Split `src/features/card-player/ui/CardPlayer.tsx` (893 lines). Move `BackTextEdgeOverlay` and `BackTextOverlays` to their own files.
- [ ] Review the next largest UI files: `src/features/card-form/ui/CardFields.tsx`, `src/pages/deck-import/ui/DeckImportView.tsx`, and `src/pages/settings/ui/SettingsForm.tsx`.
- [ ] Merge the autoplay timer loops in `src/pages/study-session/model/actions/useAutoPlay.ts` and `src/pages/deck-view/model/actions/useDeckViewAutoPlay.ts`. Text-to-speech needs the same timer.
- [ ] Move the `window` focus listener out of `src/entities/card/model/hooks.ts`. Entity models should not own browser events.

## Documentation

- [ ] Move the "Card FSRS" rules out of `README.md` into an ADR or `docs/test/integration/firestore/card-fsrs.md`.
- [ ] Find overlapping rules in the 18 `AGENTS.md` files, mainly between `docs/test/**` and `test/**`. Keep each rule in one file.
- [ ] Record the language policy in one place. `docs/` is Japanese, and `README.md` and `CONTRIBUTING.md` are English.

## Feature: text-to-speech

The app has no speech code. Card text renders through `src/entities/card/ui/FrontText.tsx` and `BackText.tsx`, which `CardPlayer.tsx` receives as slots.

- [ ] Write an ADR that picks the engine (Web Speech API `speechSynthesis` first) and the text language source. Decks and cards have no language field yet.
- [ ] Add a plain-text conversion for `Card.frontText` and `Card.backText`. Markdown, math, and code must not be read as raw markup.
- [ ] Add a `study` preference in `src/entities/preference/model/schema.ts` and a toggle in `src/pages/settings/ui/SettingsForm.tsx`.
- [ ] Add a speak control to the study and deck-view card players.
- [ ] Make autoplay wait for speech to end before it moves to the next card.
- [ ] Write the specs under `docs/test/` before the tests.

## Feature: React Native

`docs/adr/20260908-target-browser-web-platform.md` drops Expo and React Native compatibility. A new ADR must define the shared scope and release ownership first.

- [ ] Write the ADR that replaces the browser-only decision for native apps.
- [ ] Set up npm workspaces. The repository has one `package.json` today.
- [ ] Extract the portable code into a shared package: Entity `model/` (zod schemas, rules, zustand stores, ts-fsrs) and the mapping in Entity `api/document.ts`.
- [ ] Replace the web-only parts of that code: the `persist` storage in `src/entities/preference/model/store.ts` and `navigator.onLine` in `src/entities/auth/api/signInWithGoogle.ts`.
- [ ] Add a Firebase adapter for React Native. The web SDK is used only in `src/shared/firebase`, `src/shared/api/waitForLocalWrite.ts`, `src/app/auth/lifecycle.ts`, and `src/entities/*/api/`.
- [ ] Build the native UI. No `ui/` segment is portable: they use Tailwind `className`, `react-router-dom`, `react-markdown`, and direct DOM access.
