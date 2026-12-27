import { fileURLToPath } from "node:url";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import { fixtureAliases } from "./fixtureAliases.ts";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  // Test helpers import the same scenario module as the page. Hot reload would create a second instance.
  server: { hmr: false, watch: null },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    tsconfigPaths: true,
    alias: fixtureAliases,
  },
  define: {
    __APP_VERSION__: JSON.stringify("1.2.3"),
  },
});
