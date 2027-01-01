/**
 * @file Defines the reusable Route Feedback component in the shared feedback library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";
import { FiAlertCircle, FiCompass, FiLoader } from "react-icons/fi";

import { Button, type ButtonVariant } from "../button";
import { Layout } from "../layout";

type RouteFeedbackTone = "loading" | "error" | "not-found";

interface RouteFeedbackAction {
  label: string;
  onClick: () => void;
  variant?: ButtonVariant;
}

export interface RouteFeedbackProps {
  title: string;
  description?: string;
  tone?: RouteFeedbackTone;
  primaryAction?: RouteFeedbackAction;
  secondaryAction?: RouteFeedbackAction;
  layout?: React.ComponentType<{ children?: React.ReactNode }>;
}

/**
 * Renders the Action Button user interface.
 * Renders the optional recovery action and calls its handler when the user activates the button.
 */
const ActionButton = ({ action, defaultVariant }: { action: RouteFeedbackAction; defaultVariant: ButtonVariant }) => (
  <Button variant={action.variant ?? defaultVariant} onClick={action.onClick}>
    {action.label}
  </Button>
);

/**
 * Renders the Route Feedback user interface.
 * Presents a full-route status with a title, description, optional details, and an optional
 * recovery action.
 */
export const RouteFeedback: React.FC<RouteFeedbackProps> = (props) => {
  const tone = props.tone ?? "loading";
  const Icon = { loading: FiLoader, error: FiAlertCircle, "not-found": FiCompass }[tone];
  const role = tone === "error" ? "alert" : "status";
  const FeedbackLayout = props.layout ?? Layout;

  return (
    <FeedbackLayout>
      <section
        role={role}
        aria-live={tone === "error" ? "assertive" : "polite"}
        className="mx-auto w-full max-w-reading rounded-surface border border-border bg-surface px-4 py-6 text-center text-ink shadow-surface md:p-10"
      >
        <span
          aria-hidden="true"
          className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-surface-muted"
        >
          <Icon
            size={28}
            className={cx(
              tone === "error" ? "text-danger" : "text-accent-primary",
              tone === "loading" && "motion-safe:animate-spin"
            )}
          />
        </span>
        <h1 className="text-title font-bold">{props.title}</h1>
        {props.description ? (
          // The application shell disables selection, but users copy an error's reason to report or search for it.
          <p className={cx("mt-2 text-body text-ink-muted", tone === "error" && "select-text")}>{props.description}</p>
        ) : null}
        {props.primaryAction || props.secondaryAction ? (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {props.secondaryAction ? <ActionButton action={props.secondaryAction} defaultVariant="quiet" /> : null}
            {props.primaryAction ? <ActionButton action={props.primaryAction} defaultVariant="primary" /> : null}
          </div>
        ) : null}
      </section>
    </FeedbackLayout>
  );
};
