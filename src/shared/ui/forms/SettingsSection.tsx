import * as React from "react";

export interface SettingsSectionProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({ title, description, icon, children }) => {
  const headingId = React.useId();

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-surface border border-border bg-surface shadow-surface"
    >
      <div className="flex items-center gap-3 bg-surface-muted/60 px-4 py-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-control bg-accent-primary/10 text-lg text-accent-primary"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h2 id={headingId} className="text-body font-bold text-ink">
            {title}
          </h2>
          <p className="text-caption text-ink-muted">{description}</p>
        </div>
      </div>
      <div className="divide-y divide-border border-t border-border">{children}</div>
    </section>
  );
};

export interface SettingsRowProps {
  inputId: string;
  label: string;
  description: string;
  controlPosition?: "inline" | "second-row";
  children: React.ReactNode;
}

export const SettingsRow: React.FC<SettingsRowProps> = ({
  inputId,
  label,
  description,
  controlPosition = "inline",
  children,
}) => (
  <div
    className={`flex min-h-touch gap-4 px-4 py-3 ${
      controlPosition === "second-row" ? "flex-col" : "items-center justify-between"
    }`}
  >
    <div className="min-w-0">
      <label htmlFor={inputId} className="block break-words text-body font-semibold text-ink">
        {label}
      </label>
      <p id={`${inputId}-description`} className="break-words text-caption text-ink-muted">
        {description}
      </p>
    </div>
    <div className={`flex items-center justify-end ${controlPosition === "second-row" ? "w-full" : "shrink-0"}`}>
      {children}
    </div>
  </div>
);
