import { actAsync } from "@/test/act";
import { getI18n } from "react-i18next";
import { ImportFailure } from "../lib/importFailure";
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
import { FirebaseError } from "firebase/app";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { getLocalizedExamples } from "../lib/examples";
import { DeckImportView, type DeckImportViewProps } from "./DeckImportView";

const deckImportExamples = getLocalizedExamples("en");
const preview = {
  fileName: "deck.csv",
  analysis: {
    rows: [{ rowNumber: 1, card: { frontText: "front", backText: "back", tags: ["tag"], uniqueKey: "key-1" } }],
    skippedRows: [2],
    issues: [],
    invalidCount: 0,
  },
} satisfies NonNullable<DeckImportViewProps["preview"]>;

const handlers = {
  onChange: vi.fn(),
  onChooseAgain: vi.fn(),
  onSelectExample: vi.fn(),
  onDownloadExample: vi.fn(),
  onImport: vi.fn(),
};

describe("DeckImportView [PLAYWRIGHT-IMPORT-02 PLAYWRIGHT-DECK-IMPORT-01 PLAYWRIGHT-IMPORT-03 PLAYWRIGHT-IMPORT-11 PLAYWRIGHT-DECK-IMPORT-13 PLAYWRIGHT-IMPORT-08 PLAYWRIGHT-IMPORT-10 PLAYWRIGHT-DECK-IMPORT-04 PLAYWRIGHT-DECK-IMPORT-05 PLAYWRIGHT-DECK-IMPORT-17 PLAYWRIGHT-DECK-IMPORT-14 PLAYWRIGHT-DECK-IMPORT-16 PLAYWRIGHT-IMPORT-08 PLAYWRIGHT-DECK-IMPORT-04 PLAYWRIGHT-DECK-IMPORT-29]", () => {
  it.each([
    [new ImportFailure("authentication"), "アカウントへのインポートには認証済みユーザーが必要です。"],
    [new ImportFailure("account-changed"), "アカウントが変わりました。CSVファイルや例をもう一度選んでください。"],
    [{ code: "permission-denied" }, "このデータをインポートする権限がありません。"],
    [{ code: "unavailable" }, "接続できませんでした。接続を確認して再試行してください。"],
    [
      new DOMException("raw storage error", "QuotaExceededError"),
      "データを保存できませんでした。ストレージの空き容量を確保して再試行してください。",
    ],
    [
      new FirebaseError(
        "unavailable",
        "Failed to persist write: IndexedDbTransactionError: [code=unavailable]: IndexedDB transaction 'Locally write mutations' failed: QuotaExceededError"
      ),
      "データを保存できませんでした。ストレージの空き容量を確保して再試行してください。",
    ],
    [new Error("private server details"), "インポートのプレビューを準備できませんでした。"],
  ])("localizes preview failure %s and updates it in place", async (error, message) => {
    // Given: Prepare `alert` and any shared test state below.
    render(<DeckImportView {...handlers} examples={deckImportExamples} previewError={error} />);
    const alert = screen.getByRole("alert");
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(() => getI18n().changeLanguage("ja"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alert")).toBe(alert);
    expect(alert).toHaveTextContent(message);
    expect(alert).not.toHaveTextContent("private server details");
  });

  it("localizes each cached diagnostic while keeping literal user context", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <DeckImportView
        {...handlers}
        examples={deckImportExamples}
        preview={{
          ...preview,
          analysis: {
            ...preview.analysis,
            invalidCount: 5,
            issues: [
              { diagnostic: { kind: "duplicate", uniqueKey: "自作キー" }, context: "ユーザー入力" },
              { diagnostic: { kind: "columns", count: 2 } },
              { diagnostic: { kind: "empty" } },
              { diagnostic: { kind: "parser", type: "Quotes", code: "InvalidQuotes" } },
              { diagnostic: { kind: "parser", type: "Unknown", code: "Unknown" } },
            ],
          },
        }}
      />
    );
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(() => getI18n().changeLanguage("ja"));
    const alert = screen.getByRole("alert");
    // Then: Verify the expected result in the assertions below.
    expect(alert).toHaveTextContent("一意キー「自作キー」がファイル内で重複しています。");
    expect(alert).toHaveTextContent("ユーザー入力");
    expect(alert).toHaveTextContent("列数は4列である必要があります（現在は2列）。");
    expect(alert).toHaveTextContent("CSVファイルが空です。");
    expect(alert).toHaveTextContent("フィールドの閉じ引用符の形式が正しくありません。");
    expect(alert).toHaveTextContent("CSVを解析できませんでした。形式を確認してください。");
  });

  it("shows file selection first and keeps format details optional", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(<DeckImportView {...handlers} examples={deckImportExamples} />);
    expect(screen.getByRole("heading", { level: 1, name: "Add a deck" })).toBeVisible();
    expect(screen.getByLabelText("Upload a csv file")).toBeEnabled();
    expect(screen.queryByRole("heading", { name: "Review import" })).not.toBeInTheDocument();
    expect(screen.getByText(/Four columns without a header/)).not.toBeVisible();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByText("CSV format"));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText(/Four columns without a header/)).toBeVisible();
  });

  it("locks file selection while importing and has no storage selector", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<DeckImportView {...handlers} examples={deckImportExamples} pending />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("group", { name: "Save to" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try this example" })).toBeDisabled();
    expect(screen.getByLabelText("Upload a csv file")).toBeDisabled();
  });

  it.each([
    ["Basic", "basic"],
    ["Math", "math"],
    ["Markdown", "markdown"],
    ["Sample deck", "deck"],
  ])("uses the same preview and download controls for %s", async (label, id) => {
    // Given: Prepare `onSelectExample`, `onDownloadExample` and any shared test state below.
    const onSelectExample = vi.fn();
    const onDownloadExample = vi.fn();
    render(
      <DeckImportView
        {...handlers}
        examples={deckImportExamples}
        onSelectExample={onSelectExample}
        onDownloadExample={onDownloadExample}
      />
    );
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: label }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: label })).toHaveAttribute("aria-pressed", "true");
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Try this example" }));
    // Then: Verify the expected result in the assertions below.
    expect(onSelectExample).toHaveBeenCalledWith(id);
    // When: Exercise `screen.getByRole("button", { name: "Download CSV" }).focus` with the prepared inputs.
    screen.getByRole("button", { name: "Download CSV" }).focus();
    await userEvent.keyboard("{Enter}");
    // Then: Verify the expected result in the assertions below.
    expect(onDownloadExample).toHaveBeenCalledWith(id);
  });

  it("forwards selected files and allows selecting a corrected file after review", () => {
    // Given: Prepare `onChange`, `file`, `view` and any shared test state below.
    const onChange = vi.fn();
    const file = new File(["front,back,,key"], "deck.csv");
    const view = render(<DeckImportView {...handlers} examples={deckImportExamples} onChange={onChange} />);
    // When: Exercise `fireEvent.change` with the prepared inputs.
    fireEvent.change(screen.getByLabelText("Upload a csv file"), { target: { files: [file] } });
    // Then: Verify the expected result in the assertions below.
    expect(onChange).toHaveBeenCalledWith(file);
    // When: The review shows the selected file.
    const onChooseAgain = vi.fn();
    view.rerender(
      <DeckImportView
        {...handlers}
        examples={deckImportExamples}
        preview={preview}
        onChange={onChange}
        onChooseAgain={onChooseAgain}
      />
    );
    // Then: Choosing again is the one way to pick another file.
    expect(screen.queryByLabelText("Upload a csv file")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Choose file or example" }));
    expect(onChooseAgain).toHaveBeenCalledOnce();
    // When: The cleared selection offers the upload again and a corrected file is chosen.
    view.rerender(<DeckImportView {...handlers} examples={deckImportExamples} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Upload a csv file"), { target: { files: [file] } });
    // Then: The corrected file is forwarded.
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("moves the focus to the step that replaces the used control", () => {
    // Given: The page opens with a preview kept from an earlier visit.
    const view = render(<DeckImportView {...handlers} examples={deckImportExamples} preview={preview} />);
    // Then: Opening the page does not move the focus.
    expect(document.body).toHaveFocus();
    // When: Choosing again returns to the file step.
    view.rerender(<DeckImportView {...handlers} examples={deckImportExamples} />);
    // Then: The file step has the focus.
    expect(screen.getByRole("heading", { name: "Choose what to import" })).toHaveFocus();
    // When: A new selection shows its preview.
    view.rerender(<DeckImportView {...handlers} examples={deckImportExamples} preview={preview} />);
    // Then: The review step has the focus.
    expect(screen.getByRole("heading", { name: "Review import" })).toHaveFocus();
  });

  it("names the unique key in Japanese without the internal field name", async () => {
    // Given: The app is shown in Japanese.
    await getI18n().changeLanguage("ja");
    // When: The import screen shows a preview and the CSV guidance.
    const view = render(<DeckImportView {...handlers} examples={deckImportExamples} preview={preview} />);
    // Then: The key uses its Japanese name.
    expect(screen.getByText("一意キー: key-1")).toBeVisible();
    expect(view.container).not.toHaveTextContent("uniqueKey");
    // When: The screen for choosing a file is shown.
    view.rerender(<DeckImportView {...handlers} examples={deckImportExamples} />);
    // Then: The CSV guidance uses the same name.
    expect(view.container).toHaveTextContent("一意キーは必須で");
    expect(view.container).not.toHaveTextContent("uniqueKey");
  });

  it("shows card contents and requires explicit confirmation", async () => {
    // Given: Prepare `onImport`, `onChooseAgain` and any shared test state below.
    const onImport = vi.fn();
    const onChooseAgain = vi.fn();
    render(
      <DeckImportView
        {...handlers}
        examples={deckImportExamples}
        preview={preview}
        onImport={onImport}
        onChooseAgain={onChooseAgain}
      />
    );
    expect(screen.getByText("front")).toBeVisible();
    expect(screen.getByText("back")).toBeVisible();
    expect(screen.getByText("Unique key: key-1")).toBeVisible();
    expect(screen.getByText("1 blank row skipped")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Try this example" })).not.toBeInTheDocument();
    expect(onImport).not.toHaveBeenCalled();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Choose file or example" }));
    // Then: Verify the expected result in the assertions below.
    expect(onChooseAgain).toHaveBeenCalledOnce();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Add 1 card" }));
    // Then: Verify the expected result in the assertions below.
    expect(onImport).toHaveBeenCalledOnce();
  });

  it("blocks all cards when any row is invalid and explains how to recover", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <DeckImportView
        {...handlers}
        examples={deckImportExamples}
        preview={{
          ...preview,
          analysis: {
            ...preview.analysis,
            invalidCount: 1,
            issues: [
              {
                rowNumber: 3,
                diagnostic: { kind: "card", field: "uniqueKey", reason: "required" },
                context: '["bad","back","",""]',
              },
            ],
          },
        }}
      />
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alert")).toHaveTextContent("Row 3: Unique key is required.");
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a corrected CSV file to continue.");
    expect(screen.getByRole("button", { name: "Add 1 card" })).toBeDisabled();
  });

  it("explains preparation failures and leaves selection available", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<DeckImportView {...handlers} examples={deckImportExamples} previewError={new Error("file read failed")} />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alert")).toHaveTextContent("The import preview could not be prepared.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("file read failed");
    expect(screen.getByLabelText("Upload a csv file")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Try this example" })).toBeEnabled();
  });
});
