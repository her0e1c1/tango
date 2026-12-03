export function isCardListBusy(mutationPending: boolean, filterSaving: boolean): boolean {
  return mutationPending || filterSaving;
}
