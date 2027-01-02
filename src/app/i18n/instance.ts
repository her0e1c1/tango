import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";

import { getNumberFormat } from "@/shared/lib/intlFormat";

import { resources } from "./resources";

export const appI18n = createInstance();

// Messages group the digits of every number they receive, so one count reads the same on all screens.
const numberGrouping = {
  type: "formatter",
  format: (value: unknown, _format: string | undefined, language: string) =>
    typeof value === "number" ? getNumberFormat(language).format(value) : value,
} as const;

// Bundled resources and synchronous initialization make English available before React's first render.
void appI18n
  .use(numberGrouping)
  .use(initReactI18next)
  .init({
    resources,
    lng: "en",
    fallbackLng: "en",
    supportedLngs: ["en", "ja"],
    initAsync: false,
    interpolation: {
      escapeValue: false,
      alwaysFormat: true,
    },
    react: {
      useSuspense: false,
    },
  });
