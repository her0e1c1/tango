import { z } from "zod";

/** History state that the editor hands back, so that its Card opens again in the order it was read in. */
export const cardReturnSchema = z.object({
  shownCardId: z.string(),
  sortOrder: z.enum(["standard", "newest"]),
});
export type CardReturn = z.infer<typeof cardReturnSchema>;
