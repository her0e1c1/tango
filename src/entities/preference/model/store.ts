import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { createStore } from "zustand/vanilla";
import * as z from "zod";

import { persistedPreferencesSchema, preferencesSchema } from "./schema";
import type { PartialPreferences, Preferences } from "./types";

// index.html reads this key, version, and appearance.darkMode before the app loads; keep them in sync.
const PREFERENCES_STORAGE_KEY = "tango-config";
// Keep this stable for safely defaultable additions; a dedicated task must justify invalidating existing preferences.
const PREFERENCES_STORAGE_VERSION = 1;

const persistedStateSchema = z.object({ preferences: persistedPreferencesSchema });

const defaultPreferences: Preferences = preferencesSchema.parse({});
// Store creation and recovery share these defaults, so freeze every mutable branch to prevent cross-reset mutation.
Object.freeze(defaultPreferences.appearance);
Object.freeze(defaultPreferences.study);
Object.freeze(defaultPreferences.controls);
Object.freeze(defaultPreferences);

/** Live validated preferences state. */
interface PreferencesStoreState {
  preferences: Preferences;
}

export const preferencesStore = createStore<PreferencesStoreState>()(
  persist(
    immer(() => ({ preferences: defaultPreferences })),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: PREFERENCES_STORAGE_VERSION,
      merge: (persistedState, currentState) => {
        // Version-mismatched state is rejected before merge; validate only current-version state before replacing defaults.
        const result = persistedStateSchema.safeParse(persistedState);
        return result.success ? { ...currentState, preferences: result.data.preferences } : currentState;
      },
      partialize: ({ preferences }) => ({ preferences }),
    }
  )
);

// Each save writes every setting, so adopt what another tab saved before a save here would undo it.
window.addEventListener("storage", ({ key }) => {
  if (key === PREFERENCES_STORAGE_KEY) void preferencesStore.persist.rehydrate();
});

export function getPreferences(): Preferences {
  return preferencesStore.getState().preferences;
}

// Applies a partial preferences update through the store's validation boundary.
export const updatePreferences = (preferencesInput: PartialPreferences): void => {
  preferencesStore.setState((state) => {
    if (preferencesInput.loadSample !== undefined) state.preferences.loadSample = preferencesInput.loadSample;
    if (preferencesInput.language !== undefined) state.preferences.language = preferencesInput.language;
    Object.assign(state.preferences.appearance, preferencesInput.appearance);
    Object.assign(state.preferences.study, preferencesInput.study);
    Object.assign(state.preferences.controls, preferencesInput.controls);
    state.preferences = preferencesSchema.parse(state.preferences);
  });
};

export function toggleShowViewMode(): void {
  updatePreferences({ controls: { showViewMode: !getPreferences().controls.showViewMode } });
}

export function toggleShowBack(): void {
  updatePreferences({ controls: { showBack: !getPreferences().controls.showBack } });
}

export function toggleViewMode(): void {
  updatePreferences({ controls: { viewMode: !getPreferences().controls.viewMode } });
}

export const setDarkMode = (darkMode: boolean): void => updatePreferences({ appearance: { darkMode } });

export const toggleShowCardDetails = (): void => {
  updatePreferences({ controls: { showCardDetails: !getPreferences().controls.showCardDetails } });
};

export function toggleShowEditLink(): void {
  updatePreferences({ controls: { showEditLink: !getPreferences().controls.showEditLink } });
}

export const toggleShowHelp = (): void => {
  updatePreferences({ controls: { showHelp: !getPreferences().controls.showHelp } });
};

export const toggleShowPlaybackControls = (): void => {
  updatePreferences({ controls: { showPlaybackControls: !getPreferences().controls.showPlaybackControls } });
};

export const toggleShowSkip = (): void => {
  updatePreferences({ controls: { showSkip: !getPreferences().controls.showSkip } });
};

export const toggleShowSwipeButtonList = (): void => {
  updatePreferences({ controls: { showSwipeButtonList: !getPreferences().controls.showSwipeButtonList } });
};
