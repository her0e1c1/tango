import { defineConfig } from "vite";

export default defineConfig({
  // The default SPA fallback answers missing assets with index.html, which would hide broken story images.
  appType: "mpa",
  build: { outDir: "storybook-static" },
});
