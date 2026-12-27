import { fileURLToPath } from "node:url";
import { mergeConfig } from "vite";
import application from "../../vite.config.ts";

export default mergeConfig(application, {
  resolve: {
    alias: [
      {
        find: /^firebase\/firestore$/u,
        replacement: fileURLToPath(new URL("./utils/sdk-firestore.ts", import.meta.url)),
      },
    ],
  },
});
