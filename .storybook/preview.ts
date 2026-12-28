import { withThemeByClassName } from "@storybook/addon-themes";
import type { Decorator, Preview, StoryContext } from "@storybook/react";
import { createElement } from "react";
import { I18nextProvider } from "react-i18next";

import { appI18n } from "../src/app/i18n/instance";
import { INITIAL_VIEWPORTS } from "./support/storybookViewports";
import "../src/app/styles/index.css";

// Docs mounts English and Japanese stories together; each language needs its own instance.
const docsI18n = {
  en: appI18n.cloneInstance({ lng: "en", initAsync: false }),
  ja: appI18n.cloneInstance({ lng: "ja", initAsync: false }),
};

function storyLanguage({ parameters, globals }: StoryContext) {
  return (parameters.locale ?? globals.locale) === "ja" ? "ja" : "en";
}

const withI18n: Decorator = (Story, context) => {
  const { viewMode } = context;
  const language = storyLanguage(context);
  const i18n = viewMode === "docs" ? docsI18n[language] : appI18n;
  const content = createElement(I18nextProvider, { i18n }, createElement(Story));
  return viewMode === "docs"
    ? createElement("div", { lang: language, style: { display: "contents" } }, content)
    : content;
};

const preview: Preview = {
  globalTypes: { locale: { description: "Language for stories without a fixed locale" } },
  beforeEach: async (context) => {
    // withThemeByClassName applies the class after render, so axe could measure colors mid-transition between themes.
    document.documentElement.classList.toggle("dark", context.globals.theme === "dark");
    const { viewMode } = context;
    const language = storyLanguage(context);
    const i18n = viewMode === "docs" ? docsI18n[language] : appI18n;
    await i18n.changeLanguage(language);
    document.documentElement.lang = viewMode === "docs" ? "en" : language;
  },
  decorators: [
    withI18n,
    withThemeByClassName({
      themes: {
        light: "light",
        dark: "dark",
      },
      defaultTheme: "light",
    }),
  ],
  parameters: {
    a11y: {
      test: "error",
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    options: {
      storySort: {
        order: ["Catalog", "Integration", "Pages", "Features", "Shared"],
      },
    },
    viewport: {
      options: INITIAL_VIEWPORTS,
    },
  },
};

export default preview;
