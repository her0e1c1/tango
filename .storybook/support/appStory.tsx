/**
 * @file Provides the authenticated router and deterministic application state used by page stories.
 * The helper keeps Storybook composition outside production page components while preserving their
 * normal containers, hooks, and route parameters.
 */

import type { Decorator, StoryContext } from "@storybook/react";
import { MemoryRouter } from "react-router-dom";
import { prepareApp, type AppParameters } from "@/test/integration/playwright/support";
import { studySessionStore } from "@/entities/study-session/model/store";
import type { StudySessionSnapshot } from "@/entities/study-session/model/types";
import { deckImportStore } from "@/pages/deck-import/model/store";

export interface AppStoryParameters extends AppParameters {
  path: string;
  history?: StudySessionSnapshot[];
}

const preparedRuns = new WeakSet<AbortSignal>();

export const prepareAppStory = async ({
  parameters: storyParameters,
  abortSignal,
}: StoryContext): Promise<(() => void) | undefined> => {
  // Storybook also invokes beforeEach for globals/args updates. Its signal lasts until remount/teardown.
  if (preparedRuns.has(abortSignal)) return;
  const parameters = storyParameters.page as AppStoryParameters | undefined;
  if (parameters == null) throw new Error("App stories require parameters.page");

  // CSV reads are real in route Stories and can outlive the Page; discard their result only after completion.
  if (deckImportStore.getState().status === "validating") {
    await new Promise<void>((resolve) => {
      const finish = () => {
        unsubscribe();
        abortSignal.removeEventListener("abort", finish);
        resolve();
      };
      const unsubscribe = deckImportStore.subscribe((state) => {
        if (state.status !== "validating") finish();
      });
      abortSignal.addEventListener("abort", finish, { once: true });
      if (abortSignal.aborted || deckImportStore.getState().status !== "validating") finish();
    });
  }
  if (abortSignal.aborted) return;

  prepareApp(parameters);
  if (parameters.history) studySessionStore.setState({ history: structuredClone(parameters.history) });
  preparedRuns.add(abortSignal);
  return () => {
    preparedRuns.delete(abortSignal);
  };
};

export const withPageStory: Decorator = (Story, context) => {
  const parameters = context.parameters.page as AppStoryParameters | undefined;
  if (parameters == null) throw new Error("Page stories require parameters.page");

  return (
    <MemoryRouter key={context.id} initialEntries={[parameters.path]}>
      <Story />
    </MemoryRouter>
  );
};
