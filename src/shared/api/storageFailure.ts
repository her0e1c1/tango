// Firestore reports a full browser storage as "unavailable", like a lost connection, and names the cause in the text.
export const isStorageFull = (error: unknown): boolean => String(error).includes("QuotaExceededError");

/** Picks the message of a failed save. Checking the connection or trying again cannot help while the storage is full. */
export const getSaveFailureKey = (error: unknown, messageKey: string): string =>
  isStorageFull(error) ? "toast.storageFull" : messageKey;
