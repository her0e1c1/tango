import type { StudySessionSnapshot } from "@/entities/study-session/model/types";
import { routes } from "@/shared/router";
import { createCard, createDeck, createPreferences } from "@/test/factories";
import { uid } from "@/test/integration/playwright/support";
import type { AppStoryParameters } from "./appStory";

const startedAt = Date.UTC(2026, 5, 18, 9);
const decks = [
  "Business English — presentations, meetings and everyday communication",
  "旅行で使う英会話 — 空港・ホテル・レストラン",
  "Web development — JavaScript, accessibility and browser APIs",
  "日本史 — 出来事と人物を時代ごとに復習",
  "Daily vocabulary — words to review this week",
  "読書ノート — 学んだことを自分の言葉で説明する",
].map((name, index) =>
  createDeck({
    id: `screen-deck-${index + 1}`,
    uid,
    name,
    createdAt: startedAt - index * 86_400_000,
    updatedAt: startedAt,
  })
);

const vocabulary = [
  [
    "Could you walk us through the proposal and explain how it addresses the customer's requirements?",
    "提案の内容を順を追って説明し、顧客の要望にどのように対応しているか教えていただけますか。",
  ],
  ["Let's take a step back and look at the bigger picture.", "少し視点を引いて、全体像を見てみましょう。"],
  ["I'll follow up with a summary of the decisions after the meeting.", "会議の後に決定事項をまとめてお送りします。"],
  ["Would it be possible to move the deadline to next Wednesday?", "締め切りを来週の水曜日に変更できますか。"],
  ["We need to make sure everyone is on the same page.", "全員の認識が一致していることを確認する必要があります。"],
  ["Thank you for bringing this to our attention.", "この件をお知らせいただき、ありがとうございます。"],
  ["What would you suggest as the next step?", "次の段階として何を提案しますか。"],
  ["Please let me know if you have any questions or concerns.", "ご質問や懸念事項があれば、お知らせください。"],
] as const;

const cards = decks.flatMap((deck) =>
  vocabulary.map(([frontText, backText], index) =>
    createCard({
      id: `${deck.id}-card-${index + 1}`,
      deckId: deck.id,
      uid,
      frontText,
      backText,
      uniqueKey: `${deck.id}-vocabulary-${index + 1}`,
      tags: ["ビジネス英語", index % 2 === 0 ? "会議・プレゼンテーションで使う表現" : "メールと日常会話", "復習する"],
      createdAt: startedAt,
      updatedAt: startedAt,
    })
  )
);

const deckId = "screen-deck-1";
const cardId = `${deckId}-card-1`;
const cardOrderIds = cards.filter((card) => card.deckId === deckId).map((card) => card.id);
const activeSession = {
  sessionId: "screen-active-session",
  deckId,
  cardOrderIds,
  currentIndex: 1,
  lastStudiedAt: startedAt + 120_000,
  remote: { uid, startedAt },
};

const history: StudySessionSnapshot[] = [
  { session: activeSession, endReason: null, endedAt: null },
  ...(["completed", "abandoned"] as const).map((endReason, index) => ({
    session: {
      ...activeSession,
      sessionId: `screen-${endReason}-session`,
      currentIndex: endReason === "completed" ? cardOrderIds.length - 1 : 3,
      remote: { uid, startedAt: startedAt - (index + 1) * 86_400_000 },
      lastStudiedAt: startedAt - (index + 1) * 86_400_000 + 300_000,
    },
    endReason,
    endedAt: startedAt - (index + 1) * 86_400_000 + 300_000,
  })),
];

export const screenData = {
  decks,
  cards,
  history,
  preferences: createPreferences({ loadSample: false, shuffled: false, defaultAutoPlay: false }),
  sessionsByDeckId: { [deckId]: { ...activeSession, startedAt } },
} satisfies Omit<AppStoryParameters, "path">;

export const lastCard = {
  [deckId]: { ...activeSession, startedAt, currentIndex: cardOrderIds.length - 1 },
};

export const screenPaths = {
  deckList: routes.deckList.to(),
  studyHistory: `${routes.studyHistory.to()}?start=2026-06-01&end=2026-07-01`,
  deckCreate: routes.deckCreate.to(),
  cardList: routes.cardList.to(deckId),
  cardCreate: routes.cardCreate.to(deckId),
  deckForm: routes.deckForm.to(deckId),
  deckStudyStart: routes.deckStudyStart.to(deckId),
  deckStudy: routes.deckStudy.to(deckId),
  deckView: routes.deckView.to(deckId),
  cardView: routes.cardView.to(cardId),
  cardForm: routes.cardForm.to(cardId),
  account: routes.account.to(),
  settings: routes.settings.to(),
  deckImport: routes.deckImport.to(),
  notFound: "/missing-page",
} satisfies Record<keyof typeof routes, string>;
