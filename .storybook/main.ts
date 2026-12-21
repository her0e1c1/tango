import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";
// Storybook's config loader requires the runtime extension even though this resolves to TypeScript source.
import { fixtureAliases } from "../test/integration/playwright/fixtureAliases.js";
import { withoutPwaPlugins } from "./vitePlugins.js";

const config: StorybookConfig = {
  stories: [
    "./ComponentCatalog.mdx",
    "./ResponsivePreview.stories.tsx",
    "./screens/*.stories.tsx",
    "../src/**/*.stories.tsx",
  ],
  staticDirs: ["../public"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs", "@storybook/addon-themes"],
  framework: "@storybook/react-vite",
  viteFinal: async (viteConfig) =>
    mergeConfig(
      {
        ...viteConfig,
        plugins: withoutPwaPlugins(viteConfig.plugins),
      },
      {
        resolve: {
          alias: fixtureAliases,
        },
      }
    ),
};
export default config;
