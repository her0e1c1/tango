import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StateStorage } from "zustand/middleware";

import type { PartialPreferences, Preferences } from "./types";

const defaultPreferences: Preferences = {
  loadSample: true,
  language: "system",
  appearance: {
    darkMode: false,
    hideBodyWhenCardChanged: true,
    showSwipeFeedback: false,
  },
  study: {
    maxNumberOfCardsToLearn: 10,
    shuffled: false,
    useCardInterval: false,
    cardInterval: 60,
    defaultAutoPlay: false,
  },
  controls: {
    viewMode: false,
    showViewMode: true,
    showBack: true,
    showHelp: true,
    showEditLink: true,
    showSwipeButtonList: true,
    showPlaybackControls: true,
    showCardDetails: true,
    showBackTextSwipeOverlays: false,
    showSkip: true,
    cardSwipeUp: "RateEasy",
    cardSwipeDown: "RateHard",
    cardSwipeLeft: "RateAgain",
    cardSwipeRight: "RateGood",
  },
};

const changedPreferences: Preferences = {
  loadSample: false,
  language: "en",
  appearance: {
    darkMode: true,
    hideBodyWhenCardChanged: false,
    showSwipeFeedback: true,
  },
  study: {
    maxNumberOfCardsToLearn: 25,
    shuffled: true,
    useCardInterval: true,
    cardInterval: 15,
    defaultAutoPlay: true,
  },
  controls: {
    viewMode: true,
    showViewMode: false,
    showBack: false,
    showHelp: false,
    showEditLink: true,
    showSwipeButtonList: false,
    showPlaybackControls: false,
    showCardDetails: false,
    showBackTextSwipeOverlays: true,
    showSkip: false,
    cardSwipeUp: "GoBack",
    cardSwipeDown: "DoNothing",
    cardSwipeLeft: "RateEasy",
    cardSwipeRight: "RateHard",
  },
};

type MemoryStorage = Omit<StateStorage, "getItem"> & {
  getItem: (name: string) => string | null;
};

async function loadPreferences(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const storage: MemoryStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: (name, value) => {
      values.set(name, value);
    },
    removeItem: (name) => {
      values.delete(name);
    },
  };
  vi.stubGlobal("localStorage", storage);
  // A restart must not reuse the live store or its already hydrated values.
  vi.resetModules();
  return { model: await import("./store"), storage };
}

let model: typeof import("./store");
let storage: MemoryStorage;

describe("preferences store", () => {
  beforeEach(async () => {
    // Given: The preferences store starts with fresh browser storage.
    ({ model, storage } = await loadPreferences());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // @document unit/store/preference Preference Store Unit | Check initial settings, isolated updates, validation and restoration of older saved settings. [PLAYWRIGHT-STUDY-SESSION-15](../../integration/playwright/study-session.md#playwright-study-session-15) [SETTINGS-06](../../e2e/settings.md#settings-06) [PLAYWRIGHT-DECK-VIEW-22](../../integration/playwright/deck-view.md#playwright-deck-view-22) [AGENTS](./AGENTS.md)
  // @case UNIT-STORE-PREF-01 preference 1 initial normal
  it("UNIT-STORE-PREF-01 provides standard preferences without saved settings", () => {
    // Given: No saved settings exist.
    // When: Open preferences.
    // Then: All settings have their standard values.
    expect(model.getPreferences()).toEqual(defaultPreferences);
  });

  // @case UNIT-STORE-PREF-02 preference 2 state-change normal
  // @title updates individual preferences while preserving unspecified settings
  // | Setting | Change |
  // | --- | --- |
  // | Language | system, en or ja |
  // | Appearance | Disable swipe feedback |
  // | Study | Limit to 20 |
  // | Controls | Hide edit link |
  // | Sample deck | Enable loading |
  it.each([
    {
      name: "system language",
      input: { language: "system" },
      expected: { ...changedPreferences, language: "system" },
    },
    {
      name: "English language",
      input: { language: "en" },
      expected: { ...changedPreferences, language: "en" },
    },
    {
      name: "Japanese language",
      input: { language: "ja" },
      expected: { ...changedPreferences, language: "ja" },
    },
    {
      name: "swipe feedback",
      input: { appearance: { showSwipeFeedback: false } },
      expected: {
        ...changedPreferences,
        appearance: { ...changedPreferences.appearance, showSwipeFeedback: false },
      },
    },
    {
      name: "study limit",
      input: { study: { maxNumberOfCardsToLearn: 20 } },
      expected: {
        ...changedPreferences,
        study: { ...changedPreferences.study, maxNumberOfCardsToLearn: 20 },
      },
    },
    {
      name: "edit link visibility",
      input: { controls: { showEditLink: false } },
      expected: {
        ...changedPreferences,
        controls: { ...changedPreferences.controls, showEditLink: false },
      },
    },
    {
      name: "sample loading",
      input: { loadSample: true },
      expected: { ...changedPreferences, loadSample: true },
    },
  ] satisfies { name: string; input: PartialPreferences; expected: Preferences }[])(
    "UNIT-STORE-PREF-02 updates $name while preserving unspecified settings",
    ({ input, expected }) => {
      // Given: Each row starts with changed preferences, including settings outside the partial update.
      model.updatePreferences(changedPreferences);

      // When: Apply the row's partial update.
      model.updatePreferences(input);

      // Then: Only the specified settings change. Unspecified settings retain their previous values.
      expect(model.getPreferences()).toEqual(expected);
    }
  );

  // @case UNIT-STORE-PREF-03 preference 3 state-change normal
  // @title Toggle the selected setting
  it.each(
    (
      [
        ["viewMode", "toggleViewMode"],
        ["showViewMode", "toggleShowViewMode"],
        ["showBack", "toggleShowBack"],
        ["showEditLink", "toggleShowEditLink"],
        ["showHelp", "toggleShowHelp"],
        ["showSkip", "toggleShowSkip"],
        ["showSwipeButtonList", "toggleShowSwipeButtonList"],
        ["showPlaybackControls", "toggleShowPlaybackControls"],
        ["showCardDetails", "toggleShowCardDetails"],
      ] as const
    ).flatMap(([setting, action]) => [true, false].map((initial) => ({ setting, action, initial })))
  )(
    "UNIT-STORE-PREF-03 toggles $setting from $initial without changing other settings",
    ({ setting, action, initial }) => {
      // Given: View mode and each display control start both enabled and disabled in separate rows.
      // Given: Controls include view mode visibility, back, edit, help, skip, swipe buttons, playback and card details.
      model.updatePreferences({
        ...changedPreferences,
        controls: { ...changedPreferences.controls, [setting]: initial },
      });

      // When: Toggle the selected setting.
      model[action]();

      // Then: The selected setting is inverted and every other preference keeps its value.
      expect(model.getPreferences()).toEqual({
        ...changedPreferences,
        controls: { ...changedPreferences.controls, [setting]: !initial },
      });
    }
  );

  it.each([true, false])("UNIT-STORE-PREF-03 sets dark mode to %s without changing other settings", (darkMode) => {
    // Given: Dark mode starts enabled or disabled and other settings have non-default values.
    model.updatePreferences({
      ...changedPreferences,
      appearance: { ...changedPreferences.appearance, darkMode: !darkMode },
    });

    // When: Set dark mode to the opposite value.
    model.setDarkMode(darkMode);

    // Then: Only dark mode changes.
    expect(model.getPreferences()).toEqual({
      ...changedPreferences,
      appearance: { ...changedPreferences.appearance, darkMode },
    });
  });

  // @case UNIT-STORE-PREF-04 preference 4 persistence normal
  // @title restores saved preferences in fresh memory
  it.each(["system", "en", "ja"] as const)(
    "UNIT-STORE-PREF-04 restores saved %s preferences in fresh memory",
    async (language) => {
      // Given: Save preferences with system, English or Japanese language and toggled controls, and confirm saved data exists.
      model.updatePreferences({
        ...changedPreferences,
        language,
        controls: { ...changedPreferences.controls, viewMode: false, showEditLink: true },
      });
      model.toggleViewMode();
      model.toggleShowEditLink();
      const saved = storage.getItem("tango-config");
      expect(saved).not.toBeNull();

      // When: Restart with fresh memory using only the saved preferences.
      const { model: restartedModel } = await loadPreferences({ "tango-config": saved ?? "" });

      // Then: The restored settings match their values before the restart.
      expect(restartedModel.getPreferences()).toEqual({
        ...changedPreferences,
        language,
        controls: { ...changedPreferences.controls, viewMode: true, showEditLink: false },
      });
    }
  );

  // @case UNIT-STORE-PREF-09 preference 9 persistence normal
  it("UNIT-STORE-PREF-09 keeps a setting that another tab saved when this tab saves another one", async () => {
    // Given: This tab has read the settings before another tab limits study to 20 Cards.
    const study = { ...defaultPreferences.study, maxNumberOfCardsToLearn: 20 };
    storage.setItem(
      "tango-config",
      JSON.stringify({ state: { preferences: { ...defaultPreferences, study } }, version: 1 })
    );
    window.dispatchEvent(new StorageEvent("storage", { key: "tango-config" }));

    // When: This tab switches to dark mode.
    model.setDarkMode(true);

    // Then: The saved settings hold both changes.
    const { model: restartedModel } = await loadPreferences({
      "tango-config": storage.getItem("tango-config") ?? "",
    });
    expect(restartedModel.getPreferences()).toEqual({
      ...defaultPreferences,
      appearance: { ...defaultPreferences.appearance, darkMode: true },
      study,
    });
  });

  // @case UNIT-STORE-PREF-05 preference 5 validation both
  // @title validates study limits without discarding valid changes
  // | Setting | Valid | Invalid | Default |
  // | --- | --- | --- | --- |
  // | Card limit | 0, 100 | -1, 101, 1.5 | 10 |
  // | Interval | 0, 60, 0.5 | -1, 61 | 60 |
  it.each([
    [0, 0],
    [100, 100],
    [-1, 10],
    [101, 10],
    [1.5, 10],
  ])("UNIT-STORE-PREF-05 validates study limit %s as %s without discarding valid changes", (value, expected) => {
    // Given: The study limit, interval and theme have non-default values.
    model.updatePreferences(changedPreferences);

    // When: Set the language to Japanese together with the card limit in this row.
    model.updatePreferences({ language: "ja", study: { maxNumberOfCardsToLearn: value } });

    // Then: Only an invalid number falls back to its default.
    expect(model.getPreferences()).toEqual({
      ...changedPreferences,
      language: "ja",
      study: { ...changedPreferences.study, maxNumberOfCardsToLearn: expected },
    });
  });

  it.each([
    [0, 0],
    [60, 60],
    [0.5, 0.5],
    [-1, 60],
    [61, 60],
  ])("UNIT-STORE-PREF-05 validates card interval %s as %s without discarding valid changes", (value, expected) => {
    // Given: The study limit, interval and theme have non-default values.
    model.updatePreferences(changedPreferences);

    // When: Set the language to Japanese together with the card interval in this row.
    model.updatePreferences({ language: "ja", study: { cardInterval: value } });

    // Then: Only an invalid number falls back to its default.
    expect(model.getPreferences()).toEqual({
      ...changedPreferences,
      language: "ja",
      study: { ...changedPreferences.study, cardInterval: expected },
    });
  });

  // @case UNIT-STORE-PREF-06 preference 6 persistence both
  // @title repairs malformed fields without losing valid saved settings
  // | Persisted settings | Restored settings |
  // | --- | --- |
  // | Retired appearance and study fields | Keep only supported fields |
  // | Missing language, view, help, edit, skip and answer overlays | Default each missing setting |
  // | Limit 101 | Limit 10 |
  // | Unsupported language | System |
  // | Empty language | System |
  // | Missing appearance | Dark mode and swipe feedback off, hide answer on card change on |
  it.each([
    {
      name: "retired appearance and study settings",
      persisted: {
        ...changedPreferences,
        appearance: { ...changedPreferences.appearance, retiredOption: true },
        study: { ...changedPreferences.study, retiredList: ["go"] },
      },
      expected: changedPreferences,
    },
    {
      name: "missing additive fields",
      persisted: {
        ...changedPreferences,
        language: undefined,
        controls: {
          ...changedPreferences.controls,
          viewMode: undefined,
          showBack: undefined,
          showHelp: undefined,
          showEditLink: undefined,
          showBackTextSwipeOverlays: undefined,
          showSkip: undefined,
        },
      },
      expected: {
        ...changedPreferences,
        language: "system",
        controls: {
          ...changedPreferences.controls,
          viewMode: false,
          showBack: true,
          showHelp: true,
          showEditLink: true,
          showBackTextSwipeOverlays: false,
          showSkip: true,
        },
      },
    },
    {
      name: "invalid study limit",
      persisted: {
        ...changedPreferences,
        study: { ...changedPreferences.study, maxNumberOfCardsToLearn: 101 },
      },
      expected: {
        ...changedPreferences,
        study: { ...changedPreferences.study, maxNumberOfCardsToLearn: 10 },
      },
    },
    {
      name: "unsupported language",
      persisted: { ...changedPreferences, language: "unsupported" },
      expected: { ...changedPreferences, language: "system" },
    },
    {
      name: "empty language",
      persisted: { ...changedPreferences, language: "" },
      expected: { ...changedPreferences, language: "system" },
    },
    {
      name: "missing appearance group",
      persisted: { ...changedPreferences, appearance: undefined },
      expected: { ...changedPreferences, appearance: defaultPreferences.appearance },
    },
  ])("UNIT-STORE-PREF-06 repairs $name without losing valid saved settings", async ({ persisted, expected }) => {
    // Given: The saved version-1 preferences contain this row's extra, missing or invalid fields.
    const saved = JSON.stringify({ state: { preferences: persisted }, version: 1 });

    // When: Restart with the saved preferences.
    const { model: restartedModel } = await loadPreferences({ "tango-config": saved });

    // Then: Only supported settings remain, with all valid values preserved.
    expect(restartedModel.getPreferences()).toEqual(expected);
  });

  // @case UNIT-STORE-PREF-07 preference 7 compatibility normal
  // @title Migrate legacy swipe defaults and retain custom choices
  // | Saved up / down / left / right | Restored up / down / left / right |
  // | --- | --- |
  // | GoToNextCardMastered / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | RateEasy / RateHard / RateAgain / RateGood |
  // | GoBack / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | GoBack / RateHard / RateAgain / GoToNextCard |
  // | RateHard / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | RateHard / RateHard / RateAgain / GoToNextCard |
  // | RateGood / RateAgain / RateEasy / RateHard | RateGood / RateAgain / RateEasy / RateHard |
  it.each([
    { up: "GoToNextCardMastered", expectedUp: "RateEasy", expectedRight: "RateGood" },
    { up: "GoBack", expectedUp: "GoBack", expectedRight: "GoToNextCard" },
    { up: "RateHard", expectedUp: "RateHard", expectedRight: "GoToNextCard" },
  ])(
    "UNIT-STORE-PREF-07 restores version-1 swipe mapping with up=$up while preserving other preferences",
    async ({ up, expectedUp, expectedRight }) => {
      // Given: Versioned preferences include a saved direction mapping.
      const persisted = {
        ...changedPreferences,
        language: "ja",
        controls: {
          ...changedPreferences.controls,
          cardSwipeUp: up,
          cardSwipeDown: "GoToNextCardNotMastered",
          cardSwipeLeft: "GoToPrevCard",
          cardSwipeRight: "GoToNextCard",
        },
      };
      // When: Migrate legacy swipe defaults and retain custom choices.
      const { model: restartedModel } = await loadPreferences({
        "tango-config": JSON.stringify({ state: { preferences: persisted }, version: 1 }),
      });

      // Then: Supported custom choices survive and legacy defaults migrate to the four current grades.
      expect(restartedModel.getPreferences()).toEqual({
        ...persisted,
        controls: {
          ...persisted.controls,
          cardSwipeUp: expectedUp,
          cardSwipeDown: "RateHard",
          cardSwipeLeft: "RateAgain",
          cardSwipeRight: expectedRight,
        },
      });
    }
  );

  it("UNIT-STORE-PREF-07 preserves valid custom swipe grades and other saved preferences", async () => {
    // Given: Versioned preferences include a saved direction mapping.
    const persisted: Preferences = {
      ...changedPreferences,
      language: "ja",
      controls: {
        ...changedPreferences.controls,
        cardSwipeUp: "RateGood",
        cardSwipeDown: "RateAgain",
        cardSwipeLeft: "RateEasy",
        cardSwipeRight: "RateHard",
      },
    };

    // When: Migrate legacy swipe defaults and retain custom choices.
    const { model: restartedModel } = await loadPreferences({
      "tango-config": JSON.stringify({ state: { preferences: persisted }, version: 1 }),
    });

    // Then: Supported custom choices survive and legacy defaults migrate to the four current grades.
    expect(restartedModel.getPreferences()).toEqual(persisted);
  });

  // @case UNIT-STORE-PREF-08 preference 8 persistence error
  // @title Ignore unreadable or incompatible saved preferences
  it.each([
    ["unsupported version", JSON.stringify({ state: { preferences: changedPreferences }, version: 2 })],
    ["malformed JSON", "not-json"],
    ["schema mismatch", JSON.stringify({ state: { preferences: "invalid" }, version: 1 })],
    ["incompatible envelope", JSON.stringify({ state: { config: { darkMode: true } }, version: 1 })],
  ])("UNIT-STORE-PREF-08 starts with standard settings for %s", async (_case, persistedValue) => {
    // Zustand reports rejected versions; recovery is verified through the public preferences query.
    // Given: Stored settings are unreadable.
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    // When: Open preferences.
    const { model: restartedModel } = await loadPreferences({ "tango-config": persistedValue });

    // Then: Standard settings are available.
    expect(restartedModel.getPreferences()).toEqual(defaultPreferences);
  });
});
