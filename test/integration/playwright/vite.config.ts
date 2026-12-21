import { fileURLToPath } from "node:url";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import { fixtureAliases } from "./fixtureAliases.ts";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    tsconfigPaths: true,
    alias: fixtureAliases,
  },
  define: {
    __APP_VERSION__: JSON.stringify("1.2.3"),
    __COMMIT_HASH__: JSON.stringify("0123456789abcdef0123456789abcdef01234567"),
  },
});
