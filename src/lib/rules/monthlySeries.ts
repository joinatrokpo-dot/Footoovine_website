// Benin is UTC+1 all year (no daylight saving): months are cut at midnight Cotonou time.
const BENIN_OFFSET_MS = 60 * 60 * 1000

export type MonthPoint = { month: string; value: number }

const monthKey = (d: Date) => new Date(d.getTime() + BENIN_OFFSET_MS).toISOString().slice(0, 7)

// The `months` last months up to `now`, oldest first, each with the sum of the values dated in it (0 if none).
export function monthlySeries(
  items: { at: string | Date; value?: number }[],
  now: Date,
  months = 12,
): MonthPoint[] {
  const local = new Date(now.getTime() + BENIN_OFFSET_MS)
  const keys = Array.from({ length: months }, (_, i) =>
    new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - (months - 1 - i), 1)).toISOString().slice(0, 7),
  )
  const totals = new Map(keys.map((k) => [k, 0]))
  for (const { at, value = 1 } of items) {
    const k = monthKey(new Date(at))
    if (totals.has(k)) totals.set(k, totals.get(k)! + value)
  }
  return keys.map((month) => ({ month, value: totals.get(month)! }))
}

// First instant (UTC) of the oldest month in the series: the lower bound for the database queries.
export function seriesStart(now: Date, months = 12): Date {
  const local = new Date(now.getTime() + BENIN_OFFSET_MS)
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - (months - 1), 1) - BENIN_OFFSET_MS)
}
