import { getPreferences, type SwipeDirection } from "@/entities/preference";
import { showSwipeFeedback } from "../../lib/showSwipeFeedback";
import { studySessionPageStore, type StudyCompletion } from "../store";
import { hideBackText } from "./hideBackText";

export function showStudyResult(completion: StudyCompletion | undefined, direction: SwipeDirection | undefined): void {
  const preferences = getPreferences();
  if (preferences.appearance.showSwipeFeedback && direction !== undefined) showSwipeFeedback(direction);
  if (completion !== undefined) {
    studySessionPageStore.setState((state) => ({ pageState: { ...state.pageState, completion } }));
  } else if (preferences.appearance.hideBodyWhenCardChanged) hideBackText();
}
