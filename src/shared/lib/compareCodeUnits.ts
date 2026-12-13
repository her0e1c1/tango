// Orders strings by UTF-16 code units, matching Array.prototype.sort's default, independent of the user's locale.
export const compareCodeUnits = (left: string, right: string): number => (left < right ? -1 : left > right ? 1 : 0);
