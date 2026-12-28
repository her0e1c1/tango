import type { StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { createMemoryRouter } from "react-router-dom";
import App from "@/app/App";
import { AppErrorFallback } from "@/app/error-boundary";
import { StartupFallback } from "@/app/error-boundary/StartupFallback";
import { appI18n } from "@/app/i18n/instance";
import { appRoutes } from "@/app/routes";
import { updatePreferences } from "@/entities/preference";
import { prepareAppStory, type AppStoryParameters } from "./appStory";
import { uid } from "@/test/integration/playwright/support";
import { lastCard, screenData, screenPaths } from "./screenFixtures";

function Screen({ path }: { path: string }) {
  const [router] = useState(() => createMemoryRouter(appRoutes, { initialEntries: [path] }));
  useEffect(() => () => router.dispose(), [router]);
  return <App router={router} />;
}

function screen(path: string, options?: Omit<AppStoryParameters, "path">): StoryObj {
  return {
    parameters: { page: { ...screenData, ...options, path } },
    beforeEach: async (context) => {
      const cleanup = await prepareAppStory(context);
      if (!context.abortSignal.aborted) {
        updatePreferences({
          language: context.globals.locale === "ja" ? "ja" : "en",
          appearance: { darkMode: context.globals.theme === "dark" },
        });
      }
      return cleanup;
    },
    render: () => <Screen path={path} />,
  };
}

export const DeckList = screen(screenPaths.deckList);
export const DeckCreate = screen(screenPaths.deckCreate);
export const DeckEdit = screen(screenPaths.deckForm);
export const DeckImport = screen(screenPaths.deckImport);
export const DeckView = screen(screenPaths.deckView);
export const CardList = screen(screenPaths.cardList);
export const CardCreate = screen(screenPaths.cardCreate);
export const CardEdit = screen(screenPaths.cardForm);
export const CardView = screen(screenPaths.cardView);
export const StudyStart = screen(screenPaths.deckStudyStart);
export const StudySession = screen(screenPaths.deckStudy);
export const StudyAnswer: StoryObj = {
  ...StudySession,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: appI18n.t("studySession.showAnswer") }));
  },
};
export const StudyCompletion: StoryObj = {
  ...screen(screenPaths.deckStudy, { sessionsByDeckId: lastCard }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: appI18n.t("studySession.skip") }));
    await canvas.findByRole("heading", { name: appI18n.t("studySession.completion.title") });
  },
};
export const StudyHistory = screen(screenPaths.studyHistory);
export const Account = screen(screenPaths.account);
export const AccountLinked = screen(screenPaths.account, {
  auth: { status: "authenticated", uid, displayName: "Alexandra Tanaka-Smith", isAnonymous: false },
});
export const Settings = screen(screenPaths.settings);
export const NotFound = screen(screenPaths.notFound);
export const Startup: StoryObj = { render: () => <StartupFallback /> };
export const Authenticating = screen(screenPaths.deckList, { auth: { status: "initializing" } });
export const AuthenticationError = screen(screenPaths.deckList, {
  auth: { status: "error", source: "auth", error: null },
});
export const ApplicationError: StoryObj = { render: () => <AppErrorFallback /> };
