import { assign, initialTransition, setup, transition } from "xstate";
import type { StudySession, StudySessionSnapshot } from "./types";

type StudyEvent = { type: "ADVANCE" } | { type: "MOVE"; index: number } | { type: "ABANDON" };

const studySessionMachine = setup({
  types: {
    input: {} as StudySession,
    context: {} as { currentIndex: number; cardCount: number },
    events: {} as StudyEvent,
  },
}).createMachine({
  initial: "active",
  context: ({ input }) => ({ currentIndex: input.currentIndex, cardCount: input.cardOrderIds.length }),
  states: {
    active: {
      on: {
        ADVANCE: [
          { guard: ({ context }) => context.currentIndex === context.cardCount - 1, target: "completed" },
          { actions: assign({ currentIndex: ({ context }) => context.currentIndex + 1 }) },
        ],
        MOVE: {
          guard: ({ context, event }) =>
            Number.isInteger(event.index) && event.index > context.currentIndex && event.index < context.cardCount,
          actions: assign({ currentIndex: ({ event }) => event.index }),
        },
        ABANDON: "abandoned",
      },
    },
    completed: { type: "final" },
    abandoned: { type: "final" },
  },
});

export function canMoveStudySession(session: StudySession): boolean {
  const [current] = initialTransition(studySessionMachine, session);
  return current.can({ type: "MOVE", index: session.currentIndex + 1 });
}

export function planStudySessionChange(
  session: StudySession,
  event: StudyEvent
): Pick<StudySessionSnapshot, "session" | "endReason"> | undefined {
  // Only active runs are in the store. A rollback can restore one, so never retain a terminal actor.
  const [current] = initialTransition(studySessionMachine, session);
  if (!current.can(event)) return;
  const [next] = transition(studySessionMachine, current, event);
  return {
    session: { ...session, currentIndex: next.context.currentIndex },
    endReason: next.value === "active" ? null : next.value,
  };
}
