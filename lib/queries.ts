import "server-only";
import { ALL_LOCATIONS, SORTS, type SortKey } from "@/lib/constants";
import { formatLongDate, resolveRange, toDateKey, type RangeKey } from "@/lib/dates";
import { yieldPercent } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";
import type { BatchRow } from "@/lib/types";
import { readParam } from "@/lib/url";

export type LogQuery = ReturnType<typeof parseLogQuery>;

export function parseLogQuery(
  searchParams: Record<string, string | string[] | undefined>,
  defaultRange: RangeKey,
) {
  const range = resolveRange(
    readParam(searchParams, "range") || undefined,
    readParam(searchParams, "from") || undefined,
    readParam(searchParams, "to") || undefined,
    defaultRange,
  );
  const sortRaw = readParam(searchParams, "sort");
  const sort: SortKey = SORTS.includes(sortRaw as SortKey) ? (sortRaw as SortKey) : "date";
  const dir = readParam(searchParams, "dir") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number.parseInt(readParam(searchParams, "page") || "1", 10) || 1);
  return {
    ...range,
    stage: readParam(searchParams, "stage"),
    product: readParam(searchParams, "product"),
    q: readParam(searchParams, "q").trim(),
    sort,
    dir: dir as "asc" | "desc",
    page,
    ystage: readParam(searchParams, "ystage"),
  };
}

export function queryRecord(query: LogQuery, location: string) {
  return {
    location,
    range: query.rangeKey,
    from: query.rangeKey === "custom" ? query.fromKey : null,
    to: query.rangeKey === "custom" ? query.toKey : null,
    stage: query.stage || null,
    product: query.product || null,
    q: query.q || null,
    sort: query.sort === "date" ? null : query.sort,
    dir: query.dir === "desc" ? null : query.dir,
    ystage: query.ystage || null,
  };
}

function toRow(batch: {
  id: string;
  locationId: string;
  date: Date;
  lotNumber: string;
  product: string;
  stage: string;
  inputWeightG: number;
  outputWeightG: number;
  staffName: string;
  notes: string;
  demo: boolean;
  updatedAt: Date;
  location: { name: string; code: string };
}): BatchRow {
  const date = toDateKey(batch.date);
  return {
    id: batch.id,
    locationId: batch.locationId,
    locationName: batch.location.name,
    locationCode: batch.location.code,
    date,
    lotNumber: batch.lotNumber,
    product: batch.product,
    stage: batch.stage,
    inputWeightG: batch.inputWeightG,
    outputWeightG: batch.outputWeightG,
    yieldPct: yieldPercent(batch.inputWeightG, batch.outputWeightG),
    staffName: batch.staffName,
    notes: batch.notes,
    demo: batch.demo,
    updatedAt: formatLongDate(toDateKey(batch.updatedAt)),
  };
}

export async function fetchBatches(args: {
  locationId: string;
  from: Date;
  to: Date;
  stage?: string;
  product?: string;
  q?: string;
}) {
  const rows = await prisma.batch.findMany({
    where: {
      date: { gte: args.from, lte: args.to },
      ...(args.locationId !== ALL_LOCATIONS ? { locationId: args.locationId } : {}),
      ...(args.stage ? { stage: args.stage } : {}),
      ...(args.product ? { product: args.product } : {}),
      ...(args.q ? { searchText: { contains: args.q.toLowerCase() } } : {}),
    },
    include: { location: { select: { name: true, code: true } } },
    orderBy: [{ date: "desc" }, { lotNumber: "asc" }],
    take: 5000,
  });
  return rows.map(toRow);
}

export function sortRows(rows: BatchRow[], sort: SortKey, dir: "asc" | "desc") {
  const direction = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    let compared = 0;
    switch (sort) {
      case "date":
        compared = a.date.localeCompare(b.date) || a.lotNumber.localeCompare(b.lotNumber);
        break;
      case "lot":
        compared = a.lotNumber.localeCompare(b.lotNumber);
        break;
      case "product":
        compared = a.product.localeCompare(b.product) || a.date.localeCompare(b.date);
        break;
      case "stage":
        compared = a.stage.localeCompare(b.stage) || a.date.localeCompare(b.date);
        break;
      case "output":
        compared = a.outputWeightG - b.outputWeightG;
        break;
      case "yield":
        compared = (a.yieldPct ?? -1) - (b.yieldPct ?? -1);
        break;
      case "staff":
        compared = a.staffName.localeCompare(b.staffName) || a.date.localeCompare(b.date);
        break;
      default:
        compared = 0;
    }
    return compared * direction;
  });
}

export async function listLocations() {
  const locations = await prisma.location.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    include: { _count: { select: { batches: true } } },
  });
  return locations.map((location) => ({
    id: location.id,
    name: location.name,
    code: location.code,
    kind: location.kind,
    address: location.address,
    active: location.active,
    batchCount: location._count.batches,
  }));
}

export async function distinctFacets(locationId: string) {
  const rows = await prisma.batch.findMany({
    where: locationId === ALL_LOCATIONS ? {} : { locationId },
    select: { product: true, stage: true, staffName: true },
    orderBy: { product: "asc" },
  });
  const products = [...new Set(rows.map((row) => row.product))].sort((a, b) => a.localeCompare(b));
  const stages = [...new Set(rows.map((row) => row.stage))].sort((a, b) => a.localeCompare(b));
  const staff = [...new Set(rows.map((row) => row.staffName))].sort((a, b) => a.localeCompare(b));
  return { products, stages, staff };
}

export function searchBlob(parts: Array<string | null | undefined>) {
  return parts
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
