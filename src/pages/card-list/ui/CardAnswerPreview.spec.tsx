import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";

import { CardAnswerPreview } from "./CardAnswerPreview";

describe("PLAYWRIGHT-DECK-LIST-102 CardAnswerPreview", () => {
  it("groups the digits of the position in a large deck", () => {
    // Given: The thousandth of 1,500 cards.
    const position = { current: 1000, total: 1500, previousId: "card-999", nextId: "card-1001" };
    // When: Its preview is open.
    render(
      <CardAnswerPreview
        cardId="card-1000"
        title="front"
        tags={[]}
        position={position}
        onEdit={vi.fn()}
        onClose={vi.fn()}
        onShowCard={vi.fn()}
        restoreTriggerFocus={vi.fn()}
      >
        back
      </CardAnswerPreview>
    );
    // Then: Both numbers of the position are grouped.
    expect(screen.getByText("1,000 / 1,500")).toBeInTheDocument();
  });
});
