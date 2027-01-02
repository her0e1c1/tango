import { actAsync } from "@/test/act";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { replaceAuthSession } from "@/entities/auth";
import { replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { createDeck } from "@/test/factories";
import { retryStudySessionSync, subscribeStudyHistory, type StudyHistoryRecord } from "@/entities/study-session";
import { getI18n } from "react-i18next";
import { StudyHistoryPage } from "./StudyHistoryPage";

vi.mock("@/shared/firebase", () => ({ db: {}, auth: {} }));
vi.mock("@/entities/study-session", () => ({ subscribeStudyHistory: vi.fn(), retryStudySessionSync: vi.fn() }));

const subscriptions: {
  uid: string;
  deckId: string | null;
  metric: string;
  period: { start: number; end: number };
  emit: (records: StudyHistoryRecord[], fromCache: boolean) => void;
  fail: (error: Error) => void;
  stop: ReturnType<typeof vi.fn>;
}[] = [];
const first = createDeck({ id: "first?name=1", name: "First deck", uid: "uid" });
const second = createDeck({ id: "second", name: "Second deck", uid: "uid" });
function renderPage(path = "/study-history") {
  const router = createMemoryRouter(
    [
      { path: "/study-history", element: <StudyHistoryPage /> },
      { path: "/", element: <h1>Decks</h1> },
    ],
    { initialEntries: [path] }
  );
  render(<RouterProvider router={router} />);
  return { router };
}
function emit(records: StudyHistoryRecord[] = [], fromCache = false) {
  act(() => {
    for (const sub of subscriptions.slice(-2)) sub.emit(records, fromCache);
  });
}
function completedRecord(deckId = first.id): StudyHistoryRecord {
  return {
    deckId,
    occurredAt: Date.now(),
    sessionId: deckId,
    startedAt: Date.now(),
    endedAt: Date.now(),
    endReason: "completed",
    cardCount: 3,
  };
}

describe("STUDY-SESSION-09 PLAYWRIGHT-STUDY-HISTORY-10 PLAYWRIGHT-STUDY-HISTORY-21 STUDY-SESSION-12 PLAYWRIGHT-STUDY-HISTORY-11 PLAYWRIGHT-STUDY-HISTORY-18 PLAYWRIGHT-STUDY-HISTORY-13 PLAYWRIGHT-STUDY-HISTORY-19 PLAYWRIGHT-STUDY-HISTORY-20 PLAYWRIGHT-STUDY-HISTORY-14 PLAYWRIGHT-STUDY-HISTORY-15 StudyHistoryPage", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    subscriptions.length = 0;
    vi.mocked(subscribeStudyHistory).mockImplementation(({ uid, deckId, metric, period }, next, fail) => {
      const stop = vi.fn();
      subscriptions.push({ uid, deckId, metric, period, emit: next, fail, stop });
      return stop;
    });
    replaceAuthSession({ status: "authenticated", uid: "uid", isAnonymous: false, displayName: null });
    replaceRemoteDecks([first, second]);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("waits for both reads, displays cached values, and renders every date", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderPage();
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    // When: Deliver only the first cached history scope.
    act(() => subscriptions[0]?.emit([completedRecord()], true));
    // Then: Keep the combined result pending until both scopes arrive.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // When: Deliver the second cached history scope.
    act(() => subscriptions[1]?.emit([completedRecord()], true));
    // Then: Prepare the cached result while the daily table remains collapsed.
    expect(screen.getByRole("table", { hidden: true })).not.toBeVisible();
    // When: Exercise `userEvent.setup().click` with the prepared inputs.
    await userEvent.setup().click(screen.getByText("Show daily counts · 30 days"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getAllByRole("row")).toHaveLength(31);
    const recent = screen.getByRole("region", { name: "Recent sessions" });
    expect(within(recent).getAllByRole("listitem")).toHaveLength(1);
    expect(within(recent).getByRole("heading", { name: first.name })).toBeVisible();
    expect(within(recent).getByText("Completed")).toBeVisible();
    expect(within(recent).getByText("3")).toBeVisible();
    expect(screen.getByText(/Cloud history may be incomplete/)).toBeVisible();
    expect(
      within(
        screen.getByRole("row", {
          name: `${new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric" }).format(new Date())} 1 1`,
        })
      )
        .getAllByRole("cell")
        .map((cell) => cell.textContent)
    ).toEqual(["1", "1"]);
  });

  it("does not count a failed read as zero and retries both reads with a newly calculated period", async () => {
    // Given: Prepare `user`, `previous` and any shared test state below.
    const user = userEvent.setup();
    renderPage();
    act(() => {
      subscriptions[0]?.emit([], false);
      subscriptions[1]?.fail(new Error("failed"));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const previous = subscriptions.slice();
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "Retry" }));
    // Then: The stopped Session read is reopened and both page reads are replaced.
    expect(retryStudySessionSync).toHaveBeenCalledTimes(1);
    expect(previous.every((sub) => sub.stop.mock.calls.length === 1)).toBe(true);
    // When: Exercise `act` with the prepared inputs.
    act(() => previous[1]?.emit([completedRecord()], false));
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // When: Exercise `emit` with the prepared inputs.
    emit();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("No study records in this period.")).toBeVisible();
  });

  it("replaces a read error with complete results that arrive later without another retry", () => {
    // Given: Both reads have reported the shared Session read error.
    renderPage();
    act(() => {
      for (const sub of subscriptions) sub.fail(new Error("failed"));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load");
    // When: The recovered Session read delivers one result, then the other.
    act(() => subscriptions[0]?.emit([completedRecord()], false));
    // Then: The error is gone, but the incomplete result is not shown yet.
    expect(screen.queryByText(/Unable to load/u)).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // When: The second result arrives.
    act(() => subscriptions[1]?.emit([completedRecord()], false));
    // Then: The complete results are shown without an error.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("recalculates the shared period on retry after the calendar day changes", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 8, 21, 12));
    renderPage();
    act(() => subscriptions[0]?.fail(new Error("failed")));
    vi.setSystemTime(new Date(2026, 9, 21, 12));
    // When: Exercise `userEvent.setup().click` with the prepared inputs.
    await userEvent.setup().click(screen.getByRole("button", { name: "Retry" }));
    emit([completedRecord()]);
    await userEvent.setup().click(screen.getByText("Show daily counts · 30 days"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("row", { name: "Oct 21, 2026 1 1" })).toBeVisible();
    expect(screen.getByText("Sep 22, 2026 – Oct 21, 2026")).toBeVisible();
  });

  it.each([
    ["days=7", new Date(2026, 8, 16).getTime(), new Date(2026, 8, 23).getTime(), ["2026-09-16", "2026-09-22"]],
    [
      "start=2026-09-20&end=2026-09-21",
      new Date(2026, 8, 20).getTime(),
      new Date(2026, 8, 22).getTime(),
      ["2026-09-20", "2026-09-21"],
    ],
  ])(
    "refreshes the calendar at midnight while preserving custom dates: %s",
    (search, start, end, [startDate, endDate]) => {
      // Given: Use this case's inputs and any shared test setup.
      vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
      vi.setSystemTime(new Date(2026, 8, 21, 23, 59, 59));
      renderPage(`/study-history?${search}`);
      emit();
      act(() => vi.advanceTimersByTime(1000));
      expect(subscriptions.slice(-2).every((sub) => sub.period.start === start && sub.period.end === end)).toBe(true);
      emit();
      // When: The dates are open, as they already are for a custom period.
      if (search.startsWith("days=")) fireEvent.click(screen.getByRole("button", { name: "Custom range" }));
      // Then: Verify the expected result in the assertions below.
      expect(screen.getByLabelText("End date")).toHaveAttribute("max", "2026-09-22");
      expect(screen.getByLabelText("Start date")).toHaveValue(startDate);
      expect(screen.getByLabelText("End date")).toHaveValue(endDate);
    }
  );

  it.each([
    ["the window gets focus", window, "focus"],
    ["the page becomes visible", document, "visibilitychange"],
  ])("moves a relative period to the current date when %s on a later day", (_, target, event) => {
    // Given: Seven days end on September 21 and the midnight timer has not run by 8:00 the next day.
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 8, 21, 22));
    renderPage("/study-history?days=7");
    emit();
    expect(screen.getByText("Sep 15, 2026 – Sep 21, 2026")).toBeVisible();
    vi.setSystemTime(new Date(2026, 8, 22, 8));
    // When: The user returns to the page.
    act(() => void target.dispatchEvent(new Event(event)));
    // Then: The period ends on the current date and its history is read again.
    expect(screen.getByText("Sep 16, 2026 – Sep 22, 2026")).toBeVisible();
    expect(subscriptions.at(-1)?.period).toEqual({
      start: new Date(2026, 8, 16).getTime(),
      end: new Date(2026, 8, 23).getTime(),
    });
  });

  it("keeps the displayed history and unsaved dates when the page is hidden or regains focus on the same day", () => {
    // Given: History for seven days is displayed and a custom start date is typed but not applied.
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 8, 21, 12));
    renderPage("/study-history?days=7");
    emit([completedRecord()]);
    fireEvent.click(screen.getByRole("button", { name: "Custom range" }));
    fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2026-09-01" } });
    // When: The user returns to the page later that day.
    vi.setSystemTime(new Date(2026, 8, 21, 18));
    act(() => void window.dispatchEvent(new Event("focus")));
    // Then: Nothing is read again and the typed date stays.
    expect(subscriptions).toHaveLength(2);
    expect(screen.getByRole("heading", { name: first.name })).toBeVisible();
    expect(screen.getByLabelText("Start date")).toHaveValue("2026-09-01");
    // When: The page is hidden on the next day.
    vi.setSystemTime(new Date(2026, 8, 22, 8));
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    // Then: The period does not change until the page is seen again.
    expect(screen.getByText("Sep 15, 2026 – Sep 21, 2026")).toBeVisible();
    expect(subscriptions).toHaveLength(2);
  });

  it("PLAYWRIGHT-STUDY-HISTORY-30 keeps the open daily table, its page and focus when midnight moves the period", () => {
    // Given: The second page of a 90-day table is open, with focus on Older dates, just before midnight.
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 6, 1, 23, 59, 59));
    renderPage("/study-history?days=90");
    emit([completedRecord()]);
    fireEvent.click(screen.getByText("Show daily counts · 90 days"));
    const older = screen.getByRole("button", { name: "Older dates" });
    fireEvent.click(older);
    older.focus();
    expect(screen.getByRole("row", { name: "Jun 1, 2026 0 0" })).toBeVisible();
    // When: Midnight passes and the history of the moved period has not arrived yet.
    act(() => vi.advanceTimersByTime(1000));
    // Then: The dates move by one day while the same page stays open with the focus.
    const expectSamePage = () => {
      expect(screen.getByText("Apr 4, 2026 – Jul 2, 2026")).toBeVisible();
      expect(screen.getByText("31–60 of 90 days")).toBeVisible();
      expect(screen.getByRole("row", { name: "Jun 2, 2026 0 0" })).toBeVisible();
      expect(screen.queryByRole("row", { name: /^Jul/u })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Older dates" })).toHaveFocus();
    };
    expectSamePage();
    // When: The started Sessions of the moved period arrive before the completed ones.
    act(() => subscriptions.at(-2)?.emit([completedRecord()], false));
    // Then: The page stays while the other read is pending.
    expectSamePage();
    // When: The completed Sessions of the moved period arrive too.
    act(() => subscriptions.at(-1)?.emit([completedRecord()], false));
    // Then: The page still stays, and the newest page counts that session.
    expectSamePage();
    fireEvent.click(screen.getByRole("button", { name: "Newer dates" }));
    expect(screen.getByRole("row", { name: "Jul 2, 2026 1 1" })).toBeVisible();
    // When: The user selects another range.
    fireEvent.click(screen.getByRole("button", { name: "Older dates" }));
    fireEvent.click(screen.getByRole("button", { name: "30 days" }));
    // Then: The previous records are gone until the new range is read, and its table starts closed.
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    emit();
    expect(screen.getByRole("table", { hidden: true })).not.toBeVisible();
  });

  it("links each recent session to the Cards of its Deck", () => {
    // Given: A completed session of a Deck whose ID needs encoding in a URL.
    renderPage();
    // When: The history arrives.
    emit([completedRecord()]);
    // Then: The Deck name leads to that Deck's Card list.
    const sessions = screen.getByRole("region", { name: "Recent sessions" });
    expect(within(sessions).getByRole("link", { name: "First deck" })).toHaveAttribute(
      "href",
      "/deck/first%3Fname%3D1"
    );
  });

  it("keeps custom-range results and subscriptions at midnight but retries explicitly", () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 8, 21, 23, 59, 59));
    renderPage("/study-history?start=2026-09-20&end=2026-09-21");
    emit([completedRecord()]);
    // When: Cross midnight with a fixed custom range already displayed.
    act(() => vi.advanceTimersByTime(1000));
    // Then: Keep its results and subscriptions while updating the date bound.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: first.name })).toBeVisible();
    expect(screen.getByLabelText("End date")).toHaveAttribute("max", "2026-09-22");
    expect(subscriptions).toHaveLength(2);
    expect(subscriptions.every((sub) => sub.stop.mock.calls.length === 0)).toBe(true);
    // When: Deliver a read failure before the explicit retry.
    act(() => subscriptions[0]?.fail(new Error("failed")));
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    // Then: Verify the expected result in the assertions below.
    expect(subscriptions).toHaveLength(4);
    expect(subscriptions.slice(0, 2).every((sub) => sub.stop.mock.calls.length === 1)).toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    // When: Exercise `emit` with the prepared inputs.
    emit();
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("No study records in this period.")).toBeVisible();
    expect(screen.getByLabelText("Start date")).toHaveValue("2026-09-20");
    expect(screen.getByLabelText("End date")).toHaveValue("2026-09-21");
  });

  it("uses the URL for filtering, back/forward, and ignores previous deck and UID callbacks", async () => {
    // Given: Prepare `user`, `previous` and any shared test state below.
    const user = userEvent.setup();
    const { router } = renderPage();
    emit([completedRecord(), completedRecord(second.id)]);
    const previous = subscriptions.slice();
    // When: Exercise `user.selectOptions` with the prepared inputs.
    await user.selectOptions(screen.getByRole("combobox"), first.id);
    // Then: Verify the expected result in the assertions below.
    expect(new URLSearchParams(router.state.location.search).get("deckId")).toBe(first.id);
    expect(subscriptions.slice(-2).every((sub) => sub.deckId === first.id)).toBe(true);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // When: Exercise `act` with the prepared inputs.
    act(() =>
      previous.forEach((sub) => {
        sub.emit([completedRecord()], false);
      })
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // When: Exercise `emit` with the prepared inputs.
    emit([completedRecord(), completedRecord(second.id)]);
    await user.click(screen.getByText("Show daily counts · 30 days"));
    // Then: Verify the expected result in the assertions below.
    expect(
      within(
        screen.getByRole("row", {
          name: `${new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric" }).format(new Date())} 1 1`,
        })
      )
        .getAllByRole("cell")
        .map((cell) => cell.textContent)
    ).toEqual(["1", "1"]);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(() => router.navigate(-1));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("combobox")).toHaveValue("");
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(() => router.navigate(1));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("combobox")).toHaveValue(first.id);
    const oldUser = subscriptions.slice(-2);
    // When: Exercise `act` with the prepared inputs.
    act(() => replaceAuthSession({ status: "authenticated", uid: "other", isAnonymous: true, displayName: null }));
    act(() =>
      oldUser.forEach((sub) => {
        sub.emit([completedRecord()], false);
      })
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(subscriptions.slice(-2).every((sub) => sub.uid === "other")).toBe(true);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(() => router.navigate("/"));
    // Then: Verify the expected result in the assertions below.
    expect(subscriptions.every((sub) => sub.stop.mock.calls.length === 1)).toBe(true);
  });

  it.each(["missing", ""])(
    "waits for Deck initialization before declaring URL selection %s unavailable",
    async (deckId) => {
      // Given: Use this case's inputs and any shared test setup.
      act(() => replaceAuthSession({ status: "initializing" }));
      const { router } = renderPage(`/study-history?deckId=${deckId}`);
      expect(screen.getByRole("status")).toHaveTextContent("Loading");
      // When: Finish account and Deck initialization for the URL selection.
      act(() => replaceAuthSession({ status: "authenticated", uid: "uid", isAnonymous: false, displayName: null }));
      // Then: Report the unavailable selection and preserve its URL until All decks is chosen.
      expect(screen.getByRole("status")).toHaveTextContent("The selected deck is unavailable.");
      expect(router.state.location.search).toBe(`?deckId=${deckId}`);
      expect(screen.getByRole("combobox")).toHaveDisplayValue("The selected deck is unavailable.");
      // When: Exercise `userEvent.setup().click` with the prepared inputs.
      await userEvent.setup().click(screen.getByRole("button", { name: "All decks" }));
      // Then: Verify the expected result in the assertions below.
      expect(router.state.location.search).toBe("");
    }
  );

  it("removes deleted Deck counts and translates UI without changing the selected Deck", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderPage(`/study-history?deckId=${encodeURIComponent(first.id)}`);
    emit([completedRecord()]);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(() => getI18n().changeLanguage("ja"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { name: "学習記録" })).toBeVisible();
    expect(screen.getByRole("combobox")).toHaveValue(first.id);
    expect(screen.getByRole("region", { name: "最近のセッション" })).toHaveTextContent("完了");
    // When: Exercise `act` with the prepared inputs.
    act(() => replaceRemoteDecks([second]));
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("対象のデッキを表示できません");
  });

  it("selects 7 and 90 days, keeps all daily values, and ignores delayed results from the previous period", async () => {
    // Given: Prepare `user`, `old` and any shared test state below.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 8, 22, 12));
    const user = userEvent.setup();
    renderPage();
    emit();
    const old = subscriptions.slice();
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "90 days" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    // When: Exercise `act` with the prepared inputs.
    act(() =>
      old.forEach((sub) => {
        sub.emit([completedRecord()], false);
      })
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    // Given: Prepare records for the newly selected period.
    const older = {
      ...completedRecord(),
      sessionId: "older",
      startedAt: new Date(2026, 7, 1, 12).getTime(),
      endedAt: new Date(2026, 7, 1, 12).getTime(),
      occurredAt: new Date(2026, 7, 1, 12).getTime(),
    };
    // When: Deliver records for the currently selected period.
    emit([older, completedRecord()]);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("Jun 25, 2026 – Sep 22, 2026")).toBeVisible();
    expect(screen.getByText("Study counts per 7 days")).toBeVisible();
    expect(screen.getAllByRole("definition")[0]).toHaveTextContent("2");
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByText("Show daily counts · 90 days"));
    await user.click(screen.getByRole("button", { name: "Older dates" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("row", { name: "Aug 1, 2026 1 1" })).toBeVisible();
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "Older dates" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("row", { name: "Jun 25, 2026 0 0" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Older dates" })).toHaveAttribute("aria-disabled", "true");
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "7 days" }));
    // When: Deliver records for the currently selected period.
    emit([older, completedRecord()]);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getAllByRole("definition")[0]).toHaveTextContent("1");
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByText("Show daily counts · 7 days"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getAllByRole("row")).toHaveLength(8);
    expect(screen.getByRole("row", { name: "Sep 16, 2026 0 0" })).toBeVisible();
  });

  it("applies inclusive custom dates, preserves them on Deck changes and retry, and restores URL navigation", async () => {
    // Given: Prepare `user` and any shared test state below.
    const user = userEvent.setup();
    const { router } = renderPage();
    emit();
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "Custom range" }));
    fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2026-01-01" } });
    fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2026-01-02" } });
    await user.click(screen.getByRole("button", { name: "Apply" }));
    // Then: Verify the expected result in the assertions below.
    expect(router.state.location.search).toBe("?start=2026-01-01&end=2026-01-02");
    await waitFor(() =>
      expect(subscriptions.at(-1)?.period).toEqual({
        start: new Date(2026, 0, 1).getTime(),
        end: new Date(2026, 0, 3).getTime(),
      })
    );
    const boundary = (time: number): StudyHistoryRecord => ({
      ...completedRecord(),
      startedAt: time,
      endedAt: time,
      occurredAt: time,
      sessionId: String(time),
    });
    // When: Exercise `emit` with the prepared inputs.
    emit([
      boundary(new Date(2026, 0, 1).getTime()),
      boundary(new Date(2026, 0, 2, 23, 59, 59, 999).getTime()),
      boundary(new Date(2026, 0, 3).getTime()),
    ]);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getAllByRole("definition")[0]).toHaveTextContent("2");
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByText("Show daily counts · 2 days"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("row", { name: "Jan 1, 2026 1 1" })).toBeVisible();
    expect(screen.getByRole("row", { name: "Jan 2, 2026 1 1" })).toBeVisible();
    // When: Exercise `user.selectOptions` with the prepared inputs.
    await user.selectOptions(screen.getByRole("combobox"), first.id);
    // Then: Verify the expected result in the assertions below.
    expect(new URLSearchParams(router.state.location.search).get("start")).toBe("2026-01-01");
    // When: Exercise `act` with the prepared inputs.
    act(() => subscriptions.at(-1)?.fail(new Error("failed")));
    await user.click(screen.getByRole("button", { name: "Retry" }));
    // Then: Verify the expected result in the assertions below.
    expect(subscriptions.at(-1)?.period).toEqual({
      start: new Date(2026, 0, 1).getTime(),
      end: new Date(2026, 0, 3).getTime(),
    });
    // When: Exercise `user.click` with the prepared inputs.
    await user.click(screen.getByRole("button", { name: "7 days" }));
    await actAsync(() => router.navigate(-1));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByLabelText("Start date")).toHaveValue("2026-01-01");
    expect(screen.getByLabelText("End date")).toHaveValue("2026-01-02");
    expect(screen.getByRole("combobox")).toHaveValue(first.id);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(() => router.navigate(1));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "7 days" })).toHaveAttribute("aria-pressed", "true");
  });

  it("PLAYWRIGHT-STUDY-HISTORY-25 lists Decks by name and keeps the selection and period", () => {
    // Given: Deck IDs sort differently from Deck names, and the URL selects a Deck and a period.
    replaceRemoteDecks([
      createDeck({ id: "a", name: "Verbs", uid: "uid" }),
      createDeck({ id: "b", name: "Adjectives", uid: "uid" }),
      createDeck({ id: "c", name: "Nouns", uid: "uid" }),
    ]);
    // When: Display the history page.
    renderPage("/study-history?deckId=c&days=7");
    // Then: All decks comes first, the Decks follow by name, and the URL's Deck and period stay selected.
    const select = screen.getByRole("combobox");
    expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["All decks", "Adjectives", "Nouns", "Verbs"]);
    expect(select).toHaveValue("c");
    expect(screen.getByRole("button", { name: "7 days" })).toHaveAttribute("aria-pressed", "true");
  });

  it("rejects invalid drafts without replacing the displayed period", async () => {
    // Given: Prepare `user` and any shared test state below.
    const user = userEvent.setup();
    const { router } = renderPage("/study-history?start=2026-01-01&end=2026-01-02");
    emit();
    // When: Exercise `fireEvent.change` with the prepared inputs.
    fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2025-12-31" } });
    await user.click(screen.getByRole("button", { name: "Apply" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alert")).toHaveTextContent("End date must be on or after start date.");
    expect(router.state.location.search).toBe("?start=2026-01-01&end=2026-01-02");
    expect(screen.getByText("Jan 1, 2026 – Jan 2, 2026")).toBeVisible();
    // When: Exercise `fireEvent.change` with the prepared inputs.
    fireEvent.change(screen.getByLabelText("End date"), { target: { value: "9999-01-01" } });
    await user.click(screen.getByRole("button", { name: "Apply" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alert")).toHaveTextContent("End date must be today or earlier.");
  });

  it.each(["days=invalid", "start=2026-02-30&end=2026-03-01", "start=2026-01-01", "start=2026-01-02&end=2026-01-01"])(
    "does not substitute a default period for an invalid URL (%s)",
    async (query) => {
      // Given: Use this case's inputs and any shared test setup.
      renderPage(`/study-history?${query}`);
      expect(screen.getByRole("alert")).toHaveTextContent("This date range is invalid.");
      expect(subscriptions).toHaveLength(0);
      // When: Exercise `userEvent.setup().click` with the prepared inputs.
      await userEvent.setup().click(screen.getByRole("button", { name: "30 days" }));
      emit();
      // Then: Verify the expected result in the assertions below.
      expect(screen.getByText("No study records in this period.")).toBeVisible();
    }
  );
});
