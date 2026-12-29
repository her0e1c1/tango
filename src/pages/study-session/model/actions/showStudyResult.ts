import { getPreferences, type SwipeDirection } from "@/entities/preference";
import { showSwipeFeedback } from "../../lib/showSwipeFeedback";
import { studySessionPageStore, type StudyCompletion } from "../store";

export function showStudyResult(completion: StudyCompletion | undefined, direction: SwipeDirection | undefined): void {
  if (getPreferences().appearance.showSwipeFeedback && direction !== undefined) showSwipeFeedback(direction);
  if (completion !== undefined) {
    studySessionPageStore.setState((state) => ({ pageState: { ...state.pageState, completion } }));
  }
}
