/** @file Renders application navigation with a compact menu on small screens. */

import cx from "classnames";
import * as React from "react";
import { FiBarChart2, FiMenu, FiMoon, FiSettings, FiSun, FiUpload, FiUser } from "react-icons/fi";

import { ActionsMenu } from "../actions-menu";
import { Logo } from "../logo";

interface HeaderLabels {
  switchToLightMode: string;
  switchToDarkMode: string;
  importDecks: string;
  openAccount: string;
  openSettings: string;
  studyHistory: string;
  menu: string;
}

export interface HeaderProps {
  fixed?: boolean;
  dark?: boolean;
  labels?: Partial<HeaderLabels>;
  onClickLogo?: () => void;
  onClickDarkMode?: (b: boolean) => void;
  onClickImport?: () => void;
  onClickAccount?: () => void;
  onClickSettings?: () => void;
  onClickStudyHistory?: () => void;
}

const defaultLabels: HeaderLabels = {
  switchToLightMode: "Switch to light mode",
  switchToDarkMode: "Switch to dark mode",
  importDecks: "Import decks",
  openAccount: "Open account",
  openSettings: "Open settings",
  studyHistory: "Study history",
  menu: "Menu",
};

const buttonClassName =
  "inline-flex size-touch shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors duration-fast ease-calm hover:bg-surface-muted hover:text-accent-primary";

export const Header: React.FC<HeaderProps> = (props) => {
  const labels = { ...defaultLabels, ...props.labels };
  const [menuOpen, setMenuOpen] = React.useState(false);
  const actionsRef = React.useRef<HTMLDivElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const actions = actionsRef.current;
    const menu = menuRef.current;
    if (actions === null || menu === null) return;
    // The breakpoint hides one group and shows the other. A control that loses the focus because it is hidden has no box
    // any more, and the control that replaces it takes the focus.
    const isHidden = ({ target, relatedTarget }: FocusEvent) =>
      relatedTarget === null && target instanceof Element && target.getClientRects().length === 0;
    const leaveActions = (event: FocusEvent) => {
      if (isHidden(event)) menu.querySelector("button")?.focus();
    };
    const leaveMenu = (event: FocusEvent) => {
      if (!isHidden(event)) return;
      const index = Array.from<EventTarget | null>(menu.querySelectorAll('[role="menuitem"]')).indexOf(event.target);
      const buttons = actions.querySelectorAll("button");
      // The Menu button and the Close item have no action of their own.
      (buttons[index] ?? buttons[0])?.focus();
    };
    actions.addEventListener("focusout", leaveActions);
    menu.addEventListener("focusout", leaveMenu);
    return () => {
      actions.removeEventListener("focusout", leaveActions);
      menu.removeEventListener("focusout", leaveMenu);
    };
  }, []);

  const items = [
    {
      key: "import",
      label: labels.importDecks,
      icon: <FiUpload aria-hidden="true" size={20} />,
      onSelect: () => props.onClickImport?.(),
    },
    {
      key: "account",
      label: labels.openAccount,
      icon: <FiUser aria-hidden="true" size={20} />,
      onSelect: () => props.onClickAccount?.(),
    },
    {
      key: "settings",
      label: labels.openSettings,
      icon: <FiSettings aria-hidden="true" size={20} />,
      onSelect: () => props.onClickSettings?.(),
    },
    {
      key: "appearance",
      label: props.dark ? labels.switchToLightMode : labels.switchToDarkMode,
      icon: props.dark ? <FiSun aria-hidden="true" size={20} /> : <FiMoon aria-hidden="true" size={20} />,
      onSelect: () => props.onClickDarkMode?.(!props.dark),
    },
  ];

  return (
    <header
      className={cx(
        "w-full border-b border-border bg-surface-elevated pb-2 text-ink",
        "pl-[env(safe-area-inset-left)]",
        "pr-[env(safe-area-inset-right)]",
        "pt-[calc(0.5rem+env(safe-area-inset-top))]",
        props.fixed && ["fixed", "inset-x-0", "top-0", "z-50"]
      )}
    >
      <div className="mx-auto flex w-full max-w-content items-center gap-1 px-shell-gutter">
        <Logo
          className="mr-auto min-h-touch min-w-0 rounded-control"
          {...(props.onClickLogo !== undefined ? { onClick: props.onClickLogo } : {})}
        />
        <button
          type="button"
          className={buttonClassName}
          aria-label={labels.studyHistory}
          title={labels.studyHistory}
          onClick={props.onClickStudyHistory}
        >
          <FiBarChart2 aria-hidden="true" size={20} />
        </button>
        <div ref={actionsRef} className="hidden items-center gap-1 sm:flex">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              className={cx(buttonClassName, item.key === "appearance" && "ml-2 bg-surface-muted")}
              title={item.label}
              aria-label={item.label}
              onClick={item.onSelect}
            >
              {item.icon}
            </button>
          ))}
        </div>
        <div ref={menuRef} className="sm:hidden">
          <ActionsMenu
            mobileSheet
            groupLabel={labels.menu}
            triggerLabel={labels.menu}
            triggerContent={<FiMenu aria-hidden="true" size={20} />}
            menuLabel={labels.menu}
            open={menuOpen}
            onToggle={() => setMenuOpen((open) => !open)}
            onClose={() => setMenuOpen(false)}
            items={items}
          />
        </div>
      </div>
    </header>
  );
};
