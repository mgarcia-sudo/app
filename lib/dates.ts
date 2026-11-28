export type RangeKey = "7" | "30" | "90" | "ytd" | "custom";

const RANGE_KEYS: RangeKey[] = ["7", "30", "90", "ytd", "custom"];

export function utcNoon(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

export function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseDateKey(key: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = utcNoon(year, month, day);
  if (toDateKey(date) !== key) return null;
  return date;
}

export function addUtcDays(date: Date, days: number) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function startOfUtcYear(date: Date) {
  return utcNoon(date.getUTCFullYear(), 1, 1);
}

export function startOfUtcWeek(date: Date) {
  const day = date.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addUtcDays(date, diff);
}

/** Calendar date in America/Los_Angeles, stored at 12:00 UTC so the day does not drift. */
export function businessToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return utcNoon(year, month, day);
}

export function isRangeKey(value: string | undefined): value is RangeKey {
  return RANGE_KEYS.includes(value as RangeKey);
}

export function resolveRange(
  range: string | undefined,
  from: string | undefined,
  to: string | undefined,
  fallback: RangeKey,
  now = new Date(),
) {
  const today = businessToday(now);
  const key: RangeKey = isRangeKey(range) ? range : fallback;

  if (key === "7") return span(today, 6, "7");
  if (key === "90") return span(today, 89, "90");
  if (key === "30") return span(today, 29, "30");
  if (key === "ytd") {
    const start = startOfUtcYear(today);
    return {
      rangeKey: "ytd" as const,
      from: start,
      to: today,
      fromKey: toDateKey(start),
      toKey: toDateKey(today),
    };
  }

  let fromDate = from ? parseDateKey(from) : null;
  let toDate = to ? parseDateKey(to) : null;
  if (!fromDate) fromDate = addUtcDays(today, -29);
  if (!toDate) toDate = today;
  if (fromDate.getTime() > toDate.getTime()) {
    const swap = fromDate;
    fromDate = toDate;
    toDate = swap;
  }
  return {
    rangeKey: "custom" as const,
    from: fromDate,
    to: toDate,
    fromKey: toDateKey(fromDate),
    toKey: toDateKey(toDate),
  };
}

function span(today: Date, daysBack: number, rangeKey: "7" | "30" | "90") {
  const from = addUtcDays(today, -daysBack);
  return {
    rangeKey,
    from,
    to: today,
    fromKey: toDateKey(from),
    toKey: toDateKey(today),
  };
}

export function formatLongDate(key: string) {
  const date = parseDateKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatShortDate(key: string) {
  const date = parseDateKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function daysBetween(from: Date, to: Date) {
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}
