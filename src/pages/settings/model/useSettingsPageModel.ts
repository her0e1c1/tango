import { useNavigate } from "react-router-dom";
import { useKey } from "react-use";
import { isBareKey } from "@/shared/lib/submitOnShortcut";
import { routes } from "@/shared/router";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { studyPreferencesLimits, updatePreferences, usePreferences } from "@/entities/preference";

import { getSettingsFormValues, type SettingsFormValues } from "./queries/getSettingsFormValues";

export const useSettingsPageModel = () => {
  const navigate = useNavigate();
  useKey(
    (event) => isBareKey(event, "t"),
    () => void navigate(routes.deckList.to())
  );
  const preferences = usePreferences();
  // The header and other tabs can change preferences while Settings is open, so the form follows the saved values.
  const form = useForm<SettingsFormValues>({ values: getSettingsFormValues(preferences) });

  const { subscribe } = form;
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ type, values }) => {
          // While the form adopts saved values field by field, the fields not updated yet must not be saved back.
          if (type === "change") updatePreferences(values);
        },
      }),
    [subscribe]
  );

  return { form, studyPreferencesLimits, version: __APP_VERSION__, commitHash: __COMMIT_HASH__ };
};
