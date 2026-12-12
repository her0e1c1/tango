import { useStore } from "zustand";
import { useSelector } from "@xstate/react";
import { studySessionPageStore } from "../store";
import { studyOperationKey } from "../studyOperations";

export function useStudyOperationPending(uid: string | undefined, sessionId: string | undefined): boolean {
  const actor = useStore(studySessionPageStore, (state) =>
    uid === undefined || sessionId === undefined ? undefined : state.operations[studyOperationKey(uid, sessionId)]
  );
  return useSelector(actor, (snapshot) => snapshot?.matches("pending") ?? false);
}
