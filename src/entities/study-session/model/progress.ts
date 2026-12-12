import { assign, createActor, initialTransition, setup, transition, type Actor } from "xstate";
import type { StudySession, StudySessionSnapshot } from "./types";

export type StudySessionChange = Pick<StudySessionSnapshot, "session" | "endReason">;
export type StudyCommand = { type: "ADVANCE" } | { type: "MOVE"; index: number } | { type: "ABANDON" };
// Commands carry the latest subscribed run, so the actor never holds a second copy of the position that a
// rollback or another device could make stale. The actor only remembers the change it is saving.
type StudyRunEvent = (StudyCommand & { session: StudySession }) | { type: "SAVED" } | { type: "FAILED" };

const studyRunMachine = setup({
  types: {
    context: {} as { change: StudySessionChange | undefined },
    events: {} as StudyRunEvent,
  },
}).createMachine({
  initial: "idle",
  context: { change: undefined },
  states: {
    idle: {
      on: {
        ADVANCE: [
          {
            guard: ({ event }) => event.session.currentIndex === event.session.cardOrderIds.length - 1,
            target: "saving",
            actions: assign({ change: ({ event }) => ({ session: event.session, endReason: "completed" as const }) }),
          },
          {
            target: "saving",
            actions: assign({
              change: ({ event }) => ({
                session: { ...event.session, currentIndex: event.session.currentIndex + 1 },
                endReason: null,
              }),
            }),
          },
        ],
        MOVE: {
          guard: ({ event }) =>
            Number.isInteger(event.index) &&
            event.index > event.session.currentIndex &&
            event.index < event.session.cardOrderIds.length,
          target: "saving",
          actions: assign({
            change: ({ event }) => ({ session: { ...event.session, currentIndex: event.index }, endReason: null }),
          }),
        },
        ABANDON: {
          target: "saving",
          actions: assign({ change: ({ event }) => ({ session: event.session, endReason: "abandoned" as const }) }),
        },
      },
    },
    // At most one change per run is in flight; every command is rejected until it settles. Even a saved
    // ending returns to idle: a local write can still be rejected by the cloud and restore the run, and
    // the subscribed snapshot, not the actor, decides whether it is still active.
    saving: {
      on: {
        SAVED: { target: "idle", actions: assign({ change: undefined }) },
        FAILED: { target: "idle", actions: assign({ change: undefined }) },
      },
    },
  },
});

export type StudyRun = Actor<typeof studyRunMachine>;

export function createStudyRun(): StudyRun {
  return createActor(studyRunMachine).start();
}

/** Whether a run, or a run with nothing in flight when absent, accepts the command now. */
export function canChangeStudySession(
  run: StudyRun | undefined,
  session: StudySession,
  command: StudyCommand
): boolean {
  const snapshot = run?.getSnapshot() ?? initialTransition(studyRunMachine)[0];
  return snapshot.can({ ...command, session });
}

export function isStudySessionChangePending(run: StudyRun | undefined): boolean {
  return run?.getSnapshot().matches("saving") ?? false;
}

/** Claims the run for one change; the caller must settle it with `settleStudySessionChange`. */
export function claimStudySessionChange(
  run: StudyRun,
  session: StudySession,
  command: StudyCommand
): StudySessionChange | undefined {
  if (!canChangeStudySession(run, session, command)) return;
  run.send({ ...command, session });
  return run.getSnapshot().context.change;
}

export function settleStudySessionChange(run: StudyRun, saved: boolean): void {
  run.send({ type: saved ? "SAVED" : "FAILED" });
}

/** Plans a change with the same transitions, for writes that need no lock. */
export function planStudySessionChange(session: StudySession, command: StudyCommand): StudySessionChange | undefined {
  const [idle] = initialTransition(studyRunMachine);
  const [next] = transition(studyRunMachine, idle, { ...command, session });
  return next.matches("saving") ? next.context.change : undefined;
}
