import { resolveEffectiveLanguage } from "./locale";
import en from "./locales/en.json";
import ja from "./locales/ja.json";

/** Static application copy bundled for every supported language. */
export const resources = {
  en: { translation: en },
  ja: { translation: ja },
} as const;

// Recovery must work before persisted preferences are available.
export function getRecoveryMessages(language: string = navigator.language) {
  return resources[resolveEffectiveLanguage("system", language)].translation.errorBoundary;
}
