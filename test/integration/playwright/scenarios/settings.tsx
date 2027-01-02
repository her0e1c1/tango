import { getPreferences } from "@/entities/preference";
import { getStudySession } from "@/entities/study-session";
import { deck, cards, session, prepareApp, renderRoutes, now } from "../support";

export function readPreferences() {
  return getPreferences();
}
export function readSession() {
  return getStudySession(deck.id);
}
export function studyStart() {
  history.pushState(null, "", `/deck/${deck.id}/start`);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
export default function scenario(params: URLSearchParams) {
  const variant = params.get("variant");
  if (variant === "legacy") prepareApp({ preferences: null });
  else if (variant === "saved-study") {
    // Each page load restarts the session at its first card and keeps the preferences saved in the browser.
    prepareApp({ decks: [deck], cards, sessionsByDeckId: session(), preferences: null });
  } else
    prepareApp({
      decks: [{ ...deck, studyFilter: { selectedTags: ["A"], tagAndFilter: false } }],
      cards: cards.map((card, index) =>
        index === 0
          ? {
              ...card,
              fsrs: {
                state: "review",
                dueAt: now + 86400000,
                lastReviewedAt: now - 86400000,
                difficulty: 5,
                stability: 2,
                reps: 3,
                lapses: 1,
                scheduledDays: 2,
                learningSteps: 0,
              },
            }
          : card
      ),
      sessionsByDeckId: session(2),
      preferences: {
        language: "en",
        loadSample: false,
        study: {
          shuffled: false,
          useCardInterval: params.get("schedule") !== "true",
          maxNumberOfCardsToLearn: variant === "palette" ? 0 : 10,
          cardInterval: 3,
        },
      },
    });
  return renderRoutes("/settings");
}
