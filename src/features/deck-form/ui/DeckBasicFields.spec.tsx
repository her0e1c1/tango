import { render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { getI18n } from "react-i18next";
import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";

import { DeckBasicFields, type DeckFormFields } from "./DeckBasicFields";

const Harness = () => {
  const form = useForm<DeckFormFields>({ defaultValues: { name: "Deck", category: "" } });
  return <DeckBasicFields categories={["raw", "math", "markdown", "md", "python"]} form={form} />;
};

describe("PLAYWRIGHT-DECK-CREATE-52 display format names", () => {
  it.each([
    [
      "en",
      [
        "Default",
        "Plain text (raw)",
        "Markdown and math (math)",
        "Markdown source (markdown)",
        "Markdown source (md)",
        "python",
      ],
    ],
    [
      "ja",
      [
        "標準",
        "プレーンテキスト（raw）",
        "Markdown・数式（math）",
        "Markdownの記法のまま（markdown）",
        "Markdownの記法のまま（md）",
        "python",
      ],
    ],
  ])("tells rendered Markdown from its source in %s", async (language, names) => {
    // Given: The app language is the one in this row.
    await getI18n().changeLanguage(language);

    // When: The Deck fields are displayed.
    render(<Harness />);

    // Then: Each option names its effect and keeps the value that is saved.
    const options = screen.getAllByRole<HTMLOptionElement>("option");
    expect(options.map((option) => option.text)).toEqual(names);
    expect(options.map((option) => option.value)).toEqual(["", "raw", "math", "markdown", "md", "python"]);
  });
});
