import { useMachine } from "@xstate/react";
import { assign, fromPromise, setup } from "xstate";
import type { DeckId } from "@/entities/deck";
import type { DeckFilterValues } from "@/features/deck-filter";
import { startStudySession } from "./startStudySession";

type StartEvent = { type: "start"; deckId: DeckId; filter: DeckFilterValues };

const studySessionStartMachine = setup({
  types: {
    events: {} as StartEvent,
    context: {} as { sessionId: string | undefined },
  },
  actors: {
    startStudySession: fromPromise(({ input }: { input: StartEvent }) => startStudySession(input.deckId, input.filter)),
  },
}).createMachine({
  initial: "idle",
  context: { sessionId: undefined },
  states: {
    idle: { on: { start: "starting" } },
    starting: {
      invoke: {
        src: "startStudySession",
        input: ({ event }) => event,
        onDone: [
          { guard: ({ event }) => event.output === undefined, target: "idle" },
          { target: "started", actions: assign({ sessionId: ({ event }) => event.output }) },
        ],
        onError: "idle",
      },
    },
    // Keep the controls locked until the page observes this session and navigates.
    started: { type: "final" },
  },
});

export function useStudySessionStartMachine() {
  const [state, send] = useMachine(studySessionStartMachine);
  return { send, startPending: !state.matches("idle"), startedSessionId: state.context.sessionId };
}
