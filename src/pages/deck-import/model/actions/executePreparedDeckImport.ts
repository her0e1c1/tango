import { getAuthUid } from "@/entities/auth";
import { createCard, type CardCreateCommand } from "@/entities/card";
import { createDeck, type RemoteDeckCreateInput } from "@/entities/deck";
import { ImportFailure } from "../../lib/importFailure";

export interface PreparedDeckImport {
  uid: string;
  destination: RemoteDeckCreateInput;
  cards: CardCreateCommand[];
}

export async function executePreparedDeckImport(prepared: PreparedDeckImport): Promise<void> {
  const uid = getAuthUid();
  if (prepared.uid !== uid) throw new ImportFailure("account-changed");
  await createDeck(uid, prepared.destination);
  const results = await Promise.allSettled(prepared.cards.map((card) => createCard(uid, card)));
  const failure = results.find((result) => result.status === "rejected");
  if (failure?.status === "rejected") throw failure.reason;
}
