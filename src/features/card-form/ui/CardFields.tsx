import type * as React from "react";

import { CardSideFields } from "./CardSideFields";
import { CardTagFields, type CardTagFieldsProps } from "./CardTagFields";

export interface CardFieldsProps extends CardTagFieldsProps {
  preview: React.ReactNode;
}

export const CardFields = ({ preview, form, ...tagFieldProps }: CardFieldsProps) => (
  <>
    <CardSideFields preview={preview} form={form} />
    <CardTagFields {...tagFieldProps} form={form} />
  </>
);
