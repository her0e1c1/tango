import { getPreferences } from "@/entities/preference";
import { studySessionPageStore } from "../store";

/** Closes the answer when the Card changes, unless the learner chose to keep answers open. */
export function hideBackText(): void {
  if (!getPreferences().appearance.hideBodyWhenCardChanged) return;
  studySessionPageStore.setState((state) => ({
    pageState: { ...state.pageState, showBackText: false },
  }));
}
