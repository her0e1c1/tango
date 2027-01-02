import type React from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { getI18n } from "react-i18next";
import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";

import { studyPreferencesLimits, type Preferences } from "@/entities/preference";
import { createPreferences } from "@/test/factories";

import { getSettingsFormValues, type SettingsFormValues } from "../model/queries/getSettingsFormValues";
import { SettingsForm } from "./SettingsForm";

const commitHash = "0123456789abcdef0123456789abcdef01234567";
const defaultValues = createPreferences({
  showPlaybackControls: true,
  useCardInterval: true,
  maxNumberOfCardsToLearn: 24,
  cardInterval: 7,
});

const SettingsFormHarness: React.FC<{ values?: Preferences }> = ({ values = defaultValues }) => {
  const form = useForm<SettingsFormValues>({ defaultValues: getSettingsFormValues(values) });
  return (
    <SettingsForm form={form} studyPreferencesLimits={studyPreferencesLimits} version="1.2.3" commitHash={commitHash} />
  );
};

describe("SETTINGS-01 PLAYWRIGHT-SETTINGS-09 PLAYWRIGHT-SETTINGS-15 PLAYWRIGHT-STUDY-SESSION-START-04 SETTINGS-04 SettingsForm", () => {
  it("groups every auto-saved setting in the unified settings list", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<SettingsFormHarness />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    expect(screen.getByText("Changes are saved automatically")).toBeVisible();
    for (const name of ["Language", "Appearance", "Study"]) {
      // Given: Use the current iteration or branch inputs from the enclosing case.
      // Then: Verify the expected result in the assertions below.
      expect(screen.getByRole("region", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("region", { name: "Account" })).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Advanced" })).toBeInTheDocument();
  });

  it("renders and updates switches and numeric sliders through RHF registration", async () => {
    // Given: Prepare `playback`, `backTextSwipeOverlays`, `cardDetails` and any shared test state below.
    render(<SettingsFormHarness />);
    const playback = screen.getByRole("checkbox", { name: "Show playback controls" });
    const backTextSwipeOverlays = screen.getByRole("checkbox", { name: "Show back text swipe overlays" });
    const hideAnswer = screen.getByRole("checkbox", { name: "Hide answer on the next card" });
    const cardDetails = screen.getByRole("checkbox", { name: "Show card details" });
    const skip = screen.getByRole("checkbox", { name: "Show skip control" });
    const language = screen.getByRole("combobox", { name: "Language" });
    const maximumCards = screen.getByRole("slider", { name: "Maximum cards" });
    expect(playback).toBeChecked();
    expect(backTextSwipeOverlays).not.toBeChecked();
    expect(hideAnswer).toBeChecked();
    expect(hideAnswer).toHaveAccessibleDescription("When off, the answer stays open as the card changes during study");
    expect(cardDetails).toBeChecked();
    expect(skip).toBeChecked();
    expect(language).toHaveValue("system");
    expect(language).toHaveDisplayValue("System");
    expect(screen.getByText("Display left and right study actions while viewing an answer")).toBeInTheDocument();
    expect(maximumCards).toHaveValue("24");

    // When: Exercise `userEvent.selectOptions` with the prepared inputs.
    await userEvent.selectOptions(language, "ja");
    await userEvent.click(playback);
    await userEvent.click(backTextSwipeOverlays);
    await userEvent.click(hideAnswer);
    await userEvent.click(cardDetails);
    await userEvent.click(skip);
    fireEvent.change(maximumCards, { target: { value: "31" } });

    // Then: Verify the expected result in the assertions below.
    expect(playback).not.toBeChecked();
    expect(backTextSwipeOverlays).toBeChecked();
    expect(hideAnswer).not.toBeChecked();
    expect(cardDetails).not.toBeChecked();
    expect(skip).not.toBeChecked();
    expect(language).toHaveValue("ja");
    expect(language).toHaveDisplayValue("日本語");
    expect(maximumCards).toHaveValue("31");
    expect(maximumCards).toHaveAttribute("aria-valuetext", "31 cards");
    expect(screen.getByText("31")).toBeInTheDocument();
  });

  it("preserves scheduling descriptions and metadata", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<SettingsFormHarness />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("checkbox", { name: "Respect review schedule" })).toBeChecked();
    expect(screen.getByText("Hide cards until their next review time")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Autoplay interval" })).toHaveAttribute("aria-valuetext", "7 seconds");
    const details = screen.getByRole("group", { name: "Advanced" });
    expect(details).toHaveTextContent("1.2.3");
    expect(details).toHaveTextContent("0123456");
    expect(details).not.toHaveTextContent("01234567");
    expect(screen.getByRole("link", { name: "0123456" })).toHaveAttribute(
      "href",
      `https://github.com/her0e1c1/tango/commit/${commitHash}`
    );
    expect(details).not.toHaveTextContent("Main branch");
  });

  it("keeps section heading relationships unique across multiple instances", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <>
        <SettingsFormHarness />
        <SettingsFormHarness />
      </>
    );
    for (const name of ["Language", "Appearance", "Study"]) {
      // Given: Use the current iteration or branch inputs from the enclosing case.
      // Then: Verify the expected result in the assertions below.
      expect(screen.getAllByRole("region", { name })).toHaveLength(2);
      expect(screen.getAllByRole("heading", { level: 2, name })).toHaveLength(2);
    }
  });

  it("renders Japanese presentation and accessible value text from the active locale", async () => {
    // Given: Use this case's inputs and any shared test setup.
    await getI18n().changeLanguage("ja");

    // When: Exercise `render` with the prepared inputs.
    render(<SettingsFormHarness />);

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "言語" })).toHaveDisplayValue("System");
    expect(screen.getByRole("checkbox", { name: "裏面のスワイプ操作を表示" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "ダークモード" })).toBeVisible();
    expect(screen.getByRole("slider", { name: "最大カード数" })).toHaveAttribute("aria-valuetext", "24枚");
    expect(screen.getByRole("slider", { name: "自動再生の間隔" })).toHaveAttribute("aria-valuetext", "7秒");
  });
});

describe("PLAYWRIGHT-SETTINGS-14 SettingsForm language switch", () => {
  it("relabels the mounted form in the selected locale and keeps edited values", async () => {
    // Given: An English form whose switch and sliders were edited before the language changes.
    render(<SettingsFormHarness />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Show skip control" }));
    fireEvent.change(screen.getByRole("slider", { name: "Maximum cards" }), { target: { value: "31" } });
    fireEvent.change(screen.getByRole("slider", { name: "Autoplay interval" }), { target: { value: "9" } });

    // When: The app switches the active locale to Japanese while the form stays mounted.
    await act(() => getI18n().changeLanguage("ja"));

    // Then: Headings, control names, and value text are Japanese, and the edited values survive.
    expect(screen.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "スキップ操作を表示" })).not.toBeChecked();
    const maximumCards = screen.getByRole("slider", { name: "最大カード数" });
    expect(maximumCards).toHaveValue("31");
    expect(maximumCards).toHaveAttribute("aria-valuetext", "31枚");
    const interval = screen.getByRole("slider", { name: "自動再生の間隔" });
    expect(interval).toHaveValue("9");
    expect(interval).toHaveAttribute("aria-valuetext", "9秒");
  });
});

describe("PLAYWRIGHT-SETTINGS-09 PLAYWRIGHT-SETTINGS-15 PLAYWRIGHT-STUDY-SESSION-START-04 maximum card count presentation", () => {
  it.each([
    {
      locale: "en",
      label: "Maximum cards",
      allMatching: "All matching cards",
      single: "1 card",
      plural: "2 cards",
      help: "tags and any active review schedule",
    },
    {
      locale: "ja",
      label: "最大カード数",
      allMatching: "条件に一致するすべてのカード",
      single: "1枚",
      plural: "2枚",
      help: "タグと有効な復習スケジュール",
    },
  ])(
    "explains zero and preserves positive counts in $locale",
    async ({ locale, label, allMatching, single, plural, help }) => {
      // Given: Prepare `slider` and any shared test state below.
      await getI18n().changeLanguage(locale);
      render(<SettingsFormHarness values={createPreferences({ maxNumberOfCardsToLearn: 0 })} />);

      const slider = screen.getByRole("slider", { name: label });
      expect(slider).toHaveValue("0");
      expect(slider).toHaveAttribute("min", "0");
      expect(slider).toHaveAttribute("max", "100");
      expect(slider).toHaveAttribute("aria-valuetext", allMatching);
      expect(slider).toHaveAccessibleDescription(expect.stringContaining(help));
      expect(screen.getByText(allMatching)).toBeVisible();

      // When: Exercise `fireEvent.change` with the prepared inputs.
      fireEvent.change(slider, { target: { value: "1" } });
      // Then: Verify the expected result in the assertions below.
      expect(slider).toHaveAttribute("aria-valuetext", single);
      expect(screen.getByText("1")).toBeVisible();
      expect(screen.queryByText(allMatching)).not.toBeInTheDocument();

      // When: Exercise `fireEvent.change` with the prepared inputs.
      fireEvent.change(slider, { target: { value: "2" } });
      // Then: Verify the expected result in the assertions below.
      expect(slider).toHaveAttribute("aria-valuetext", plural);
      expect(screen.getByText("2")).toBeVisible();

      // When: Exercise `fireEvent.change` with the prepared inputs.
      fireEvent.change(slider, { target: { value: "0" } });
      // Then: Verify the expected result in the assertions below.
      expect(slider).toHaveAttribute("aria-valuetext", allMatching);
      expect(screen.getByText(allMatching)).toBeVisible();
    }
  );
});
