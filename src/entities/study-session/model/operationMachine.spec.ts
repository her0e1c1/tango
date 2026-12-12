import { createActor } from "xstate";
import { describe, expect, it } from "vitest";
import { studyOperationMachine } from "./operationMachine";

describe("Study operation machine [PLAYWRIGHT-STUDY-SESSION-27] [PLAYWRIGHT-STUDY-SESSION-38]", () => {
  it("accepts one operation until it settles", () => {
    // Given: An idle Study Session operation.
    const actor = createActor(studyOperationMachine).start();
    expect(actor.getSnapshot().value).toBe("idle");

    // When: An operation starts and another start arrives while it is pending.
    actor.send({ type: "START" });
    actor.send({ type: "START" });

    // Then: The session stays pending with a single operation.
    expect(actor.getSnapshot().value).toBe("pending");
    expect(actor.getSnapshot().can({ type: "START" })).toBe(false);

    // When: The pending operation settles.
    actor.send({ type: "SETTLE" });

    // Then: The session accepts the next operation.
    expect(actor.getSnapshot().value).toBe("idle");
    expect(actor.getSnapshot().can({ type: "START" })).toBe(true);
  });
});
