import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { editCard, waitForCardContent, type Card, type CardContentInput } from "@/entities/card";
import { ToastViewport } from "@/shared/ui/toast";
import { dismissToast } from "@/test/utils/toast";
import { actAsync } from "@/test/act";
import { createCard } from "@/test/factories";

import { submit } from "./submit";

const session = vi.hoisted(() => ({ uid: "opening-user" as string | undefined }));
vi.mock("@/entities/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/auth")>()),
  getAuthUid: () => session.uid ?? "",
  getAuthSession: () => ({ status: "authenticated", uid: session.uid ?? "", isAnonymous: false, displayName: null }),
}));
vi.mock("@/entities/card", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/card")>()),
  editCard: vi.fn(),
  waitForCardContent: vi.fn(),
}));
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

const opening: CardContentInput = { frontText: "Front", backText: "Back", tags: [] };
const editFront = (frontText: string) => ({ cardId: "card-id", opening, values: { ...opening, frontText } });

describe("CARD-MANAGEMENT-01 CARD-MANAGEMENT-04 card edit submission", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases; the saved Card confirms the written fields.
    dismissToast();
    vi.mocked(editCard).mockReset();
    vi.mocked(waitForCardContent)
      .mockReset()
      .mockImplementation(async (_uid, id, content) => createCard({ id, ...opening, ...content }));
    session.uid = "opening-user";
  });

  it.each(["saving-user", undefined])(
    "uses the session at submission (%s) and sends only editable content",
    async (uid) => {
      // Given: Prepare `card`, `values`, `saved` and any shared test state below.
      const card = createCard({ tags: ["custom-tag"], uid: "owner" });
      render(<ToastViewport />);
      session.uid = uid;
      const values = { frontText: "Edited front", backText: "Edited back", tags: [...card.tags] };
      let saved = false;
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        saved = await submit({ cardId: card.id, opening: card, values });
      });

      // Then: Verify the expected result in the assertions below.
      expect(saved).toBe(true);
      expect(editCard).toHaveBeenCalledWith(uid ?? "", {
        id: card.id,
        frontText: "Edited front",
        backText: "Edited back",
      });
    }
  );

  it("snapshots the submitted content while persistence is pending", async () => {
    // Given: Prepare `pending` and any shared test state below.
    const pending = Promise.withResolvers<void>();
    vi.mocked(editCard).mockImplementation(async (_uid, input) => {
      await pending.promise;
      expect(input).toEqual({ id: "card-id", frontText: "Submitted", tags: ["custom-tag"] });
    });
    // When: Exercise `render` with the prepared inputs.
    render(<ToastViewport />);
    const values = { frontText: "Submitted", backText: "Back", tags: ["custom-tag"] };
    const saved = submit({ cardId: "card-id", opening, values });
    values.frontText = "Later";
    values.tags.push("later-tag");
    await actAsync(async () => {
      pending.resolve();
      await saved;
    });

    // Then: Verify the expected result in the assertions below.
    await expect(saved).resolves.toBe(true);
  });

  it("returns false with shared feedback on failure and retries the same Card", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.mocked(editCard).mockRejectedValueOnce(new Error("write failed"));
    // When: Exercise `render` with the prepared inputs.
    render(<ToastViewport />);
    const input = editFront("Retry");
    // Then: Verify the expected result in the assertions below.
    await actAsync(async () => {
      expect(await submit(input)).toBe(false);
    });
    expect(screen.getByText("Unable to save changes. Try again.")).toBeVisible();
    await actAsync(async () => {
      expect(await submit(input)).toBe(true);
    });
    expect(editCard).toHaveBeenLastCalledWith("opening-user", { id: "card-id", frontText: "Retry" });
  });
  it("PLAYWRIGHT-CARD-EDIT-10 suppresses an old failure after a newer edit succeeds", async () => {
    // Given: The first save remains pending while another visit saves the same Card.
    const firstWrite = Promise.withResolvers<void>();
    vi.mocked(editCard).mockImplementationOnce(() => firstWrite.promise);
    render(<ToastViewport />);
    const oldSave = submit(editFront("Old"));

    // When: The newer operation succeeds, followed by rejection of the old write.
    await actAsync(async () => {
      expect(await submit(editFront("New"))).toBe(true);
      firstWrite.reject(new Error("old write rejected"));
      expect(await oldSave).toBe(false);
    });

    // Then: The successful current edit is not replaced by an obsolete error.
    expect(screen.getByText("Updated card “New”.")).toBeVisible();
    expect(screen.queryByText("Unable to save changes. Try again.")).not.toBeInTheDocument();
  });

  it("PLAYWRIGHT-CARD-EDIT-10 rechecks supersession when observation has just completed", async () => {
    // Given: The old operation is waiting for its submitted content to be observed.
    const observation = Promise.withResolvers<Card | undefined>();
    vi.mocked(waitForCardContent).mockImplementationOnce(() => observation.promise);
    render(<ToastViewport />);
    const oldSave = submit(editFront("Old"));
    await Promise.resolve();

    // When: A new save starts after observation resolves but before the old continuation resumes.
    await actAsync(async () => {
      observation.resolve(createCard({ id: "card-id", frontText: "Old" }));
      const newSave = submit(editFront("New"));
      expect(await oldSave).toBe(false);
      expect(await newSave).toBe(true);
    });

    // Then: Only the current save announces success.
    expect(screen.getByText("Updated card “New”.")).toBeVisible();
    expect(screen.queryByText("Updated card “Old”.")).not.toBeInTheDocument();
  });

  it.each([
    { field: "front", values: { ...opening, frontText: "Edited front" }, written: { frontText: "Edited front" } },
    { field: "back", values: { ...opening, backText: "Edited back" }, written: { backText: "Edited back" } },
    { field: "tags", values: { ...opening, tags: ["edited"] }, written: { tags: ["edited"] } },
  ])(
    "PERSISTENCE-19 writes only the edited $field and names the Card by its confirmed front",
    async ({ values, written }) => {
      // Given: Another client saved a newer front after this editor opened, and the saved Card confirms the write.
      vi.mocked(waitForCardContent).mockImplementation(async (_uid, id, content) =>
        createCard({ id, ...opening, frontText: "Front saved by another client", ...content })
      );
      render(<ToastViewport />);

      // When: Save a change to one field.
      let saved = false;
      await actAsync(async () => {
        saved = await submit({ cardId: "card-id", opening, values });
      });

      // Then: Only that field is written and confirmed, and the success toast names the confirmed front.
      expect(saved).toBe(true);
      expect(editCard).toHaveBeenCalledExactlyOnceWith("opening-user", { id: "card-id", ...written });
      expect(waitForCardContent).toHaveBeenCalledWith("opening-user", "card-id", written, expect.any(AbortSignal));
      const confirmedFront = "frontText" in written ? written.frontText : "Front saved by another client";
      expect(screen.getByText(`Updated card “${confirmedFront}”.`)).toBeVisible();
    }
  );
});
