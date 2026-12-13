// Open actions wrap into a second row where the shortcuts would overlap them, which the edit link shortcut makes wider.
// Each class stays a complete literal so Tailwind's source scan generates it.
const openActionsWrapClasses = {
  withoutEditLink: {
    actions:
      "pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right)+var(--spacing-touch)*3+0.75rem)] max-[419px]:absolute max-[419px]:inset-x-0 max-[419px]:top-[calc(var(--spacing-touch)+0.25rem)] max-[419px]:pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))]",
    cardOverlay: "max-[419px]:hidden",
    readingSurface: "max-[419px]:[--study-chrome-bottom:calc(var(--study-card-top)+var(--spacing-touch)+0.25rem)]",
  },
  withEditLink: {
    actions:
      "pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right)+var(--spacing-touch)*4+1rem)] max-[499px]:absolute max-[499px]:inset-x-0 max-[499px]:top-[calc(var(--spacing-touch)+0.25rem)] max-[499px]:pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))]",
    cardOverlay: "max-[499px]:hidden",
    readingSurface: "max-[499px]:[--study-chrome-bottom:calc(var(--study-card-top)+var(--spacing-touch)+0.25rem)]",
  },
};

export const getOpenActionsWrapClasses = (hasEditLink: boolean) =>
  hasEditLink ? openActionsWrapClasses.withEditLink : openActionsWrapClasses.withoutEditLink;
