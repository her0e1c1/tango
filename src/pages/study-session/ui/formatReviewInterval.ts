const minute = 60_000;
const day = 24 * 60 * minute;

// Each row covers intervals whose rounded value stays below its limit; the next row takes over from there.
const units = [
  { unit: "minute", size: minute, limit: 60, maximumFractionDigits: 0 },
  { unit: "hour", size: 60 * minute, limit: 24, maximumFractionDigits: 0 },
  { unit: "day", size: day, limit: 30, maximumFractionDigits: 0 },
  { unit: "month", size: 30.4375 * day, limit: 12, maximumFractionDigits: 1 },
  { unit: "year", size: 365.25 * day, limit: Number.POSITIVE_INFINITY, maximumFractionDigits: 1 },
] as const;

export function formatReviewInterval(milliseconds: number, language: string): string {
  for (const { unit, size, limit, maximumFractionDigits } of units) {
    const scale = 10 ** maximumFractionDigits;
    const value = Math.max(1, Math.round((milliseconds / size) * scale) / scale);
    if (value < limit)
      return new Intl.NumberFormat(language, {
        style: "unit",
        unit,
        unitDisplay: "short",
        maximumFractionDigits,
      }).format(value);
  }
  throw new RangeError(`No unit fits ${String(milliseconds)} ms`);
}
