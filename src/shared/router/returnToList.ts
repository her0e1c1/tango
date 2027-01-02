import { useLocation, useNavigate } from "react-router-dom";

/** History state for a form that is opened from the list where it ends. */
export const openedFromList = { openedFromList: true };

/**
 * Leaves a form for the list at `to`. A form opened from that list steps back to it, because replacing the form
 * would put the same list into the history twice. Any other form, such as one opened by its URL, is replaced.
 */
export function useReturnToList(to: string) {
  const navigate = useNavigate();
  const state = useLocation().state as Partial<typeof openedFromList> | null;
  const stepsBack = state?.openedFromList === true;
  return {
    intent: { historyAction: stepsBack ? "POP" : "REPLACE", to } as const,
    returnToList: () => (stepsBack ? navigate(-1) : navigate(to, { replace: true })),
  };
}
