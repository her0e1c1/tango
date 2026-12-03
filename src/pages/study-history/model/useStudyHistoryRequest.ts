import { useState } from "react";

// Results are matched to a request by identity, so a response to a replaced selection is never shown, even after the
// same selection is chosen again. Callers rebuild the selection on every render; only a changed value replaces it.
// Values are compared as JSON, so a selection may hold only plain data.
export function useStudyHistoryRequest<T extends object>(selection: T): T {
  const key = JSON.stringify(selection);
  const [held, setHeld] = useState({ key, selection });
  if (held.key !== key) setHeld({ key, selection });
  return held.selection;
}
