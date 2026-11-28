import { addUtcDays, daysBetween, parseDateKey, startOfUtcWeek, toDateKey } from "./dates";

export function yieldPercent(input: number, output: number): number | null {
  if (!Number.isFinite(input) || input <= 0) return null;
  if (!Number.isFinite(output) || output < 0) return null;
  return (output / input) * 100;
}

export type Weighed = {
  inputWeightG: number;
  outputWeightG: number;
};

export function summarize(rows: Weighed[]) {
  const input = rows.reduce((sum, row) => sum + row.inputWeightG, 0);
  const output = rows.reduce((sum, row) => sum + row.outputWeightG, 0);
  return {
    batches: rows.length,
    input,
    output,
    yieldPct: input > 0 ? (output / input) * 100 : null,
  };
}

export type OutputPoint = {
  date: string;
  label: string;
  output: number;
};

export function groupOutput(
  rows: { date: string; outputWeightG: number }[],
  fromKey: string,
  toKey: string,
) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  if (!from || !to) return { weekly: false, points: [] as OutputPoint[] };

  const weekly = daysBetween(from, to) > 45;
  const buckets = new Map<string, number>();

  if (weekly) {
    for (let cursor = startOfUtcWeek(from); cursor.getTime() <= to.getTime(); cursor = addUtcDays(cursor, 7)) {
      buckets.set(toDateKey(cursor), 0);
    }
  } else {
    for (let cursor = from; cursor.getTime() <= to.getTime(); cursor = addUtcDays(cursor, 1)) {
      buckets.set(toDateKey(cursor), 0);
    }
  }

  for (const row of rows) {
    const date = parseDateKey(row.date);
    if (!date) continue;
    const key = weekly ? toDateKey(startOfUtcWeek(date)) : row.date;
    if (!buckets.has(key)) buckets.set(key, 0);
    buckets.set(key, (buckets.get(key) ?? 0) + row.outputWeightG);
  }

  const points = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, output]) => ({
      date,
      label: labelFor(date, weekly),
      output,
    }));

  return { weekly, points };
}

function labelFor(key: string, weekly: boolean) {
  const date = parseDateKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(date) + (weekly ? "" : "");
}

export function yieldByProduct(
  rows: { product: string; inputWeightG: number; outputWeightG: number }[],
) {
  const grouped = new Map<string, { input: number; output: number; count: number }>();
  for (const row of rows) {
    const current = grouped.get(row.product) ?? { input: 0, output: 0, count: 0 };
    current.input += row.inputWeightG;
    current.output += row.outputWeightG;
    current.count += 1;
    grouped.set(row.product, current);
  }
  return [...grouped.entries()]
    .map(([product, value]) => ({
      product,
      count: value.count,
      output: value.output,
      yieldPct: value.input > 0 ? (value.output / value.input) * 100 : 0,
    }))
    .sort((a, b) => b.yieldPct - a.yieldPct);
}

export function csvEscape(value: string | number | null | undefined) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export type CsvBatch = {
  date: string;
  location: string;
  lotNumber: string;
  product: string;
  stage: string;
  inputWeightG: number;
  outputWeightG: number;
  yieldPct: number | null;
  staffName: string;
  notes: string;
  demo: boolean;
};

export function toCsv(rows: CsvBatch[]) {
  const header = [
    "Date",
    "Location",
    "Lot number",
    "Product",
    "Stage",
    "Input g",
    "Output g",
    "Yield %",
    "Staff",
    "Notes",
    "Demo",
  ];
  const lines = [header.map(csvEscape).join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.date,
        row.location,
        row.lotNumber,
        row.product,
        row.stage,
        row.inputWeightG,
        row.outputWeightG,
        row.yieldPct == null ? "" : Number(row.yieldPct.toFixed(1)),
        row.staffName,
        row.notes,
        row.demo ? "yes" : "no",
      ]
        .map(csvEscape)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
