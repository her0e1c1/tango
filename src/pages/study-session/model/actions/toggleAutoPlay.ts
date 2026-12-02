import { studySessionPageStore } from "../store";

export function toggleAutoPlay(): void {
  if (studySessionPageStore.getState().isSaving) return;
  studySessionPageStore.setState((state) => ({
    pageState: { ...state.pageState, autoPlay: !state.pageState.autoPlay },
  }));
}
