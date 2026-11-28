import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ALL_LOCATIONS } from "@/lib/constants";
import { toCsv } from "@/lib/metrics";
import { fetchBatches, parseLogQuery, sortRows } from "@/lib/queries";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const location = raw.location || ALL_LOCATIONS;
  const query = parseLogQuery(raw, "90");
  const rows = sortRows(
    await fetchBatches({
      locationId: location,
      from: query.from,
      to: query.to,
      stage: query.stage || undefined,
      product: query.product || undefined,
      q: query.q || undefined,
    }),
    query.sort,
    query.dir,
  );

  const csv = toCsv(
    rows.map((row) => ({
      date: row.date,
      location: row.locationName,
      lotNumber: row.lotNumber,
      product: row.product,
      stage: row.stage,
      inputWeightG: row.inputWeightG,
      outputWeightG: row.outputWeightG,
      yieldPct: row.yieldPct,
      staffName: row.staffName,
      notes: row.notes,
      demo: row.demo,
    })),
  );

  const safeLocation = location.replace(/[^a-zA-Z0-9_-]/g, "") || "log";
  const filename = `batchhouse-${safeLocation}-${query.fromKey}-to-${query.toKey}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
