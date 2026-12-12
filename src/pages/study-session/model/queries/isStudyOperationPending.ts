export function isStudyOperationPending(
  pending: readonly { uid: string; sessionId: string }[],
  uid: string,
  sessionId: string | undefined
): boolean {
  return pending.some((operation) => operation.uid === uid && operation.sessionId === sessionId);
}
