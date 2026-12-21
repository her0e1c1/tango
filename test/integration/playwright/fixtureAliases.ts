import { fileURLToPath } from "node:url";

const fixture = (name: string) => fileURLToPath(new URL(`./${name}.ts`, import.meta.url));

export const fixtureAliases = [
  { find: /^(?:@\/shared\/firebase|\.\.\/firebase)$/u, replacement: fixture("firebase") },
  { find: /^@\/entities\/card$/u, replacement: fixture("card") },
  { find: /^@\/entities\/deck$/u, replacement: fixture("deck") },
  { find: /^@\/entities\/auth$/u, replacement: fixture("auth") },
  { find: /^@\/shared\/files$/u, replacement: fixture("files") },
  { find: /^@\/entities\/study-answer$/u, replacement: fixture("study-answer") },
  { find: /^@\/entities\/study-session$/u, replacement: fixture("study-session") },
  { find: /^firebase\/auth$/u, replacement: fixture("sdk-auth") },
  { find: /^firebase\/firestore$/u, replacement: fixture("sdk-firestore") },
];
