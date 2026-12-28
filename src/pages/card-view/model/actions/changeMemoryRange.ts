import type { Dispatch, SetStateAction } from "react";

export function changeMemoryRange(setRange: Dispatch<SetStateAction<"short" | "long">>, range: "short" | "long"): void {
  setRange(range);
}
