import { web } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";

export default {
  tests: "test/agentic/**/*.e2e.ts",
  targets: [
    {
      // The app follows the browser language, and the tests assert English text.
      engine: web({ locale: "en-US" }),
      app: {
        url: "http://127.0.0.1:0",
        command: {
          // The app cannot start without Firebase Auth. The Auth emulator runs on Node alone, unlike Firestore's.
          executable: "npx",
          args: [
            "firebase",
            "emulators:exec",
            "--config",
            "test/agentic/firebase.json",
            "--only",
            "auth",
            "--project",
            "demo-tango",
            "vite dev --mode dev --host 127.0.0.1 --port {port} --strictPort",
          ],
          // Stay off the ports of the dev environment's emulators, so both can run at once.
          env: { VITE_AUTH_PORT: "19099", VITE_DB_PORT: "18080" },
        },
      },
    },
  ],
} satisfies E2EConfig;
