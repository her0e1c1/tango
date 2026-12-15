import { web } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";

export default {
  tests: "test/agentic/**/*.e2e.ts",
  targets: [
    {
      engine: web(),
      app: {
        url: "http://127.0.0.1:0",
        command: {
          // The app cannot start without Firebase Auth. The Auth emulator runs on Node alone, unlike Firestore's.
          executable: "npx",
          args: [
            "firebase",
            "emulators:exec",
            "--only",
            "auth",
            "--project",
            "demo-tango",
            "vite dev --mode dev --host 127.0.0.1 --port {port} --strictPort",
          ],
          // Keep runs away from a developer's Firestore emulator on the default port; current cases need no Firestore.
          env: { VITE_DB_PORT: "18080" },
        },
      },
    },
  ],
} satisfies E2EConfig;
