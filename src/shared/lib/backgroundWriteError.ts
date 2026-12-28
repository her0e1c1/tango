const backgroundWriteErrors = new Set<unknown>();

// reportError dispatches its ErrorEvent synchronously, so the original reason is marked only during reporting.
export function reportBackgroundWriteError(reason: unknown): void {
  backgroundWriteErrors.add(reason);
  try {
    globalThis.reportError(reason);
  } finally {
    backgroundWriteErrors.delete(reason);
  }
}

export function isBackgroundWriteError(reason: unknown): boolean {
  return backgroundWriteErrors.has(reason);
}
