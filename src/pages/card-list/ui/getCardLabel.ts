const maxLength = 60;

/** Starts a control's accessible name like its Card, so that a screen reader does not read a long front every time. */
export const getCardLabel = (frontText: string): string => {
  const characters = Array.from(frontText.trim().replace(/\s+/gu, " "));
  return characters.length > maxLength ? `${characters.slice(0, maxLength).join("")}…` : characters.join("");
};
