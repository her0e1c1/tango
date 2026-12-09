import "./mockNativeDialog";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach } from "vitest";

import { appI18n } from "@/app/i18n/instance";

// jsdom has no layout, so it has no ResizeObserver. A stub that never reports keeps measured sizes at their defaults.
globalThis.ResizeObserver ??= class {
  observe = (): void => undefined;
  unobserve = (): void => undefined;
  disconnect = (): void => undefined;
};

beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory();
  await appI18n.changeLanguage("en");
  document.documentElement.lang = "en";
});
