import { setup } from "xstate";

// One Study Session accepts a single pending operation; a new one starts only after the previous one settles.
export const studyOperationMachine = setup({
  types: { events: {} as { type: "START" } | { type: "SETTLE" } },
}).createMachine({
  initial: "idle",
  states: {
    idle: { on: { START: "pending" } },
    pending: { on: { SETTLE: "idle" } },
  },
});
