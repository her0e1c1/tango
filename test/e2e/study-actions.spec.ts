import {
  allowExpectedFirestoreWriteFailure,
  expect,
  failNextFirestoreWrite,
  listDocuments,
  requireDocument,
  test,
} from "./utils/fixtures";
import { readProgress, readSession } from "./utils/study-helpers";
import { allowOfflineDiagnostics } from "./utils/offline";

// @document e2e/study-actions Study Actions E2E | Check grading, skipping and saving answers during connected and offline study.
// @case STUDY-ACTIONS-11 study-actions 2 write normal study-session-start
test("STUDY-ACTIONS-11 saves one answer after reconnecting and rejects additional offline ratings", async ({
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const { deck, session, currentCard, nextCard } =
    await test.step("Given: A linked user's loaded study session is disconnected", async () => {
      await fixture.apply(page);
      const deck = fixture.deck();
      const session = fixture.session();
      const currentCard = fixture.card("card-1");
      const nextCard = fixture.card("card-2");
      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      allowOfflineDiagnostics(browserErrors);
      await context.setOffline(true);
      return { deck, session, currentCard, nextCard };
    });
  await test.step("When: Rate Good and attempt another rating while its save is pending", async () => {
    await page.getByRole("button", { name: "Swipe right: Good" }).click();
    await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeDisabled();
    await page.keyboard.press("ArrowRight");
  });
  await test.step("Then: Saving stays pending and the remote result has not advanced", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Saving…" })).toBeVisible();
    expect(await readProgress(currentCard.id)).toEqual({ reps: 0 });
    expect((await readSession(fixture.user().uid, deck.id))?.currentIndex).toBe(session.currentIndex);
  });
  await test.step("When: Reconnect and reload after the pending save completes", async () => {
    await context.setOffline(false);
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeEnabled();
    await page.reload();
  });
  await test.step("Then: One answer and the next saved position survive reload", async () => {
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue(String(session.currentIndex + 1));
    expect(await readProgress(currentCard.id)).toEqual({ reps: 1 });
    expect(await readProgress(nextCard.id)).toEqual({ reps: 0 });
    const answers = (await listDocuments("studyAnswer")).filter(
      ({ fields }) => fields.sessionId?.stringValue === session.sessionId
    );
    expect(answers).toHaveLength(1);
    expect(answers[0]?.fields.answer?.mapValue?.fields?.rating?.stringValue).toBe("good");
  });
});

// @case STUDY-ACTIONS-01 study-actions 1 write normal study-session-start
test("STUDY-ACTIONS-01 saves a good answer and progress and advances to the next Card", async ({ fixture, page }) => {
  const readContent = async (cardId: string) => {
    const { frontText, backText, tags, deckId, createdAt } = (await requireDocument("card", cardId)).fields;
    return { frontText, backText, tags, deckId, createdAt };
  };
  const { deck, session, currentCard, nextCard, beforeAnswer, beforeContent } =
    await test.step("Given: A remote study session with an unanswered current card", async () => {
      const deck = fixture.deck();
      const session = fixture.session();
      const currentCard = fixture.card("card-1");
      const nextCard = fixture.card("card-2");
      await fixture.apply(page);

      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      const beforeAnswer = await readSession(fixture.user().uid, deck.id);
      const beforeContent = await readContent(currentCard.id);
      return { deck, session, currentCard, nextCard, beforeAnswer, beforeContent };
    });
  await test.step("When: Rate the current card Good", async () => {
    await page.getByRole("button", { name: "Swipe right: Good" }).click();
  });
  await test.step("Then: One good answer for the current card, its progress and the next position are saved", async () => {
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
    await expect.poll(() => readProgress(currentCard.id)).toEqual({ reps: 1 });
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.currentIndex)
      .toBe(session.currentIndex + 1);
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.lastStudiedAt)
      .toBeGreaterThan(beforeAnswer?.lastStudiedAt ?? session.lastStudiedAt);
    const answers = (await listDocuments("studyAnswer")).filter(
      (item) => item.fields.sessionId?.stringValue === session.sessionId
    );
    expect(answers).toHaveLength(1);
    expect(answers[0]?.fields.cardId?.stringValue).toBe(currentCard.id);
    expect(answers[0]?.fields.answer?.mapValue?.fields?.rating?.stringValue).toBe("good");
    const { fsrs } = (await requireDocument("card", currentCard.id)).fields;
    expect(Number(fsrs?.mapValue?.fields?.lastReviewedAt?.integerValue)).toBe(
      Date.parse(answers[0]?.fields.answeredAt?.timestampValue ?? "")
    );
  });
  await test.step("Then: The current card keeps its text, tags, deck and creation time", async () => {
    expect(beforeContent.frontText?.stringValue).toBe(currentCard.frontText);
    expect(await readContent(currentCard.id)).toEqual(beforeContent);
  });
});

// @case STUDY-ACTIONS-05 study-actions 3 write error study-session-start
test("STUDY-ACTIONS-05 keeps saved progress and continues after an answer history failure", async ({
  browserErrors,
  fixture,
  page,
}) => {
  const { deck, session, currentCard, nextCard, thirdCard, readAnswers, fault } =
    await test.step("Given: A session whose next answer history write will fail", async () => {
      const deck = fixture.deck();
      const session = fixture.session();
      const currentCard = fixture.card("card-1");
      const nextCard = fixture.card("card-2");
      const thirdCard = fixture.card("card-3");
      const readAnswers = async () =>
        (await listDocuments("studyAnswer")).filter((item) => item.fields.sessionId?.stringValue === session.sessionId);
      await fixture.apply(page);

      await page.goto(`/deck/${deck.id}/study`);
      allowExpectedFirestoreWriteFailure(browserErrors);
      const fault = await failNextFirestoreWrite(page, { collection: "studyAnswer" });
      return { deck, session, currentCard, nextCard, thirdCard, readAnswers, fault };
    });
  await test.step("When: Rate the current card Easy", async () => {
    await page.getByRole("button", { name: "Swipe up: Easy" }).click();
  });
  await test.step("Then: The failure is reported while progress and position still save", async () => {
    await expect.poll(fault.wasTriggered).toBe(true);
    await fault.waitForFailure();
    await expect(page.getByRole("alert")).toContainText("Unable to save progress.");
    await expect(page.getByRole("status").filter({ hasText: "Swiped up" })).toHaveCount(0);
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
    await expect.poll(() => readProgress(currentCard.id)).toEqual({ reps: 1 });
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.currentIndex)
      .toBe(session.currentIndex + 1);
    await expect.poll(readAnswers).toHaveLength(0);
  });
  await test.step("When: Remove the fault and reload study", async () => {
    await fault.dispose();

    await page.reload();
  });
  await test.step("Then: The saved next card is restored", async () => {
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
  });
  await test.step("When: Rate the next card Easy", async () => {
    await page.getByRole("button", { name: "Swipe up: Easy" }).click();
  });
  await test.step("Then: The new answer saves once and study continues", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Swiped up" })).toBeVisible();
    await expect(page.getByText(thirdCard.frontText, { exact: true })).toBeVisible();
    await expect.poll(() => readProgress(currentCard.id)).toEqual({ reps: 1 });
    await expect.poll(() => readProgress(nextCard.id)).toEqual({ reps: 1 });
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.currentIndex)
      .toBe(session.currentIndex + 2);
    await expect.poll(readAnswers).toHaveLength(1);
    const answers = await readAnswers();
    expect(answers[0]?.fields.cardId?.stringValue).toBe(nextCard.id);
    expect(answers[0]?.fields.answer?.mapValue?.fields?.rating?.stringValue).toBe("easy");
  });
});
