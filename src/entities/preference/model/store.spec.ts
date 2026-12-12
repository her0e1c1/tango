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
    // Given: Establish the shared setup used by the following cases.
    ({ model, storage } = await loadPreferences());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("UNIT-STORE-PREF-01 provides standard preferences without saved settings", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `model.getPreferences` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(model.getPreferences()).toEqual(defaultPreferences);
  });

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
      // Given: Use this case's inputs and any shared test setup.
      model.updatePreferences({
        ...changedPreferences,
        controls: { ...changedPreferences.controls, [setting]: initial },
      });

      // When: Exercise `model[action]` with the prepared inputs.
      model[action]();

      // Then: Verify the expected result in the assertions below.
      expect(model.getPreferences()).toEqual({
        ...changedPreferences,
        controls: { ...changedPreferences.controls, [setting]: !initial },
      });
    }
  );

  it.each([true, false])("UNIT-STORE-PREF-03 sets dark mode to %s without changing other settings", (darkMode) => {
    // Given: Use this case's inputs and any shared test setup.
    model.updatePreferences({
      ...changedPreferences,
      appearance: { ...changedPreferences.appearance, darkMode: !darkMode },
    });

    // When: Exercise `model.setDarkMode` with the prepared inputs.
    model.setDarkMode(darkMode);

    // Then: Verify the expected result in the assertions below.
    expect(model.getPreferences()).toEqual({
      ...changedPreferences,
      appearance: { ...changedPreferences.appearance, darkMode },
    });
  });

  it.each(["system", "en", "ja"] as const)(
    "UNIT-STORE-PREF-04 restores saved %s preferences in fresh memory",
    async (language) => {
      // Given: Save changed preferences for this language, including toggled controls, and confirm saved data exists.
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

  it.each([
    [0, 0],
    [100, 100],
    [-1, 10],
    [101, 10],
    [1.5, 10],
  ])("UNIT-STORE-PREF-05 validates study limit %s as %s without discarding valid changes", (value, expected) => {
    // Given: The study limit, interval and theme have non-default values.
    model.updatePreferences(changedPreferences);

    // When: Change the language together with this row's numeric setting.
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

    // When: Change the language together with this row's numeric setting.
    model.updatePreferences({ language: "ja", study: { cardInterval: value } });

    // Then: Only an invalid number falls back to its default.
    expect(model.getPreferences()).toEqual({
      ...changedPreferences,
      language: "ja",
      study: { ...changedPreferences.study, cardInterval: expected },
    });
  });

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

  it.each([
    { up: "GoToNextCardMastered", expectedUp: "RateEasy", expectedRight: "RateGood" },
    { up: "GoBack", expectedUp: "GoBack", expectedRight: "GoToNextCard" },
    { up: "RateHard", expectedUp: "RateHard", expectedRight: "GoToNextCard" },
  ])(
    "UNIT-STORE-PREF-07 restores version-1 swipe mapping with up=$up while preserving other preferences",
    async ({ up, expectedUp, expectedRight }) => {
      // Given: Prepare `persisted` and any shared test state below.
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
      // When: Exercise `loadPreferences` with the prepared inputs.
      const { model: restartedModel } = await loadPreferences({
        "tango-config": JSON.stringify({ state: { preferences: persisted }, version: 1 }),
      });

      // Then: Verify the expected result in the assertions below.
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
    // Given: Prepare `persisted` and any shared test state below.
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

    // When: Exercise `loadPreferences` with the prepared inputs.
    const { model: restartedModel } = await loadPreferences({
      "tango-config": JSON.stringify({ state: { preferences: persisted }, version: 1 }),
    });

    // Then: Verify the expected result in the assertions below.
    expect(restartedModel.getPreferences()).toEqual(persisted);
  });

  it.each([
    ["unsupported version", JSON.stringify({ state: { preferences: changedPreferences }, version: 2 })],
    ["malformed JSON", "not-json"],
    ["schema mismatch", JSON.stringify({ state: { preferences: "invalid" }, version: 1 })],
    ["incompatible envelope", JSON.stringify({ state: { config: { darkMode: true } }, version: 1 })],
  ])("UNIT-STORE-PREF-08 starts with standard settings for %s", async (_case, persistedValue) => {
    // Zustand reports rejected versions; recovery is verified through the public preferences query.
    // Given: Use this case's inputs and any shared test setup.
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    // When: Exercise `loadPreferences` with the prepared inputs.
    const { model: restartedModel } = await loadPreferences({ "tango-config": persistedValue });

    // Then: Verify the expected result in the assertions below.
    expect(restartedModel.getPreferences()).toEqual(defaultPreferences);
  });
});
