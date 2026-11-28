import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OutputChart, YieldChart } from "@/components/charts";
import { RangeControls } from "@/components/range-controls";
import { getLocationCookie } from "@/lib/auth";
import { ALL_LOCATIONS } from "@/lib/constants";
import { formatLongDate } from "@/lib/dates";
import { formatCount, formatGrams, formatWeightParts, formatYield, stageTone } from "@/lib/format";
import { groupOutput, summarize, yieldByProduct } from "@/lib/metrics";
import { fetchBatches, listLocations, parseLogQuery, queryRecord } from "@/lib/queries";
import { hrefWith, readParam } from "@/lib/url";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const requested = readParam(sp, "location");
  if (!requested) {
    const cookie = await getLocationCookie();
    redirect(hrefWith("/dashboard", { location: cookie || ALL_LOCATIONS }));
  }

  const locations = await listLocations();
  const location = requested === ALL_LOCATIONS ? null : locations.find((item) => item.id === requested);
  if (!location && requested !== ALL_LOCATIONS) {
    return (
      <section className="card panel">
        <p className="eyebrow">Overview</p>
        <h1>That location isn’t on the list.</h1>
        <p className="lede">The link may be old. Open locations and pick a room that still exists.</p>
        <Link className="btn btn-primary" href="/dashboard/locations">
          View locations
        </Link>
      </section>
    );
  }

  const query = parseLogQuery(sp, "30");
  const params = queryRecord(query, requested);
  const inRange = await fetchBatches({ locationId: requested, from: query.from, to: query.to });
  const company =
    requested === ALL_LOCATIONS
      ? inRange
      : await fetchBatches({ locationId: ALL_LOCATIONS, from: query.from, to: query.to });
  const summary = summarize(inRange);
  const companySummary = summarize(company);
  const weight = formatWeightParts(summary.output);
  const output = groupOutput(
    inRange.map((row) => ({ date: row.date, outputWeightG: row.outputWeightG })),
    query.fromKey,
    query.toKey,
  );
  const stages = [...new Set(inRange.map((row) => row.stage))].sort((a, b) => a.localeCompare(b));
  const yieldStage =
    query.ystage && stages.includes(query.ystage)
      ? query.ystage
      : stages.includes("Hand trim")
        ? "Hand trim"
        : (stages[0] ?? "");
  const yieldRows = yieldByProduct(inRange.filter((row) => row.stage === yieldStage));
  const recent = [...inRange].sort((a, b) => b.date.localeCompare(a.date) || a.lotNumber.localeCompare(b.lotNumber)).slice(0, 6);
  const breakdown = locations
    .map((item) => ({
      item,
      summary: summarize(company.filter((row) => row.locationId === item.id)),
    }))
    .filter((entry) => entry.summary.batches > 0);

  const exportParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) exportParams.set(key, value);
  }

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>{location ? location.name : "All locations"}</h1>
          <p className="lede">
            {formatLongDate(query.fromKey)} – {formatLongDate(query.toKey)}
            {location ? ` · ${location.kind}` : " · every room"}
            . Totals add up every logged step, so a lot that moves from dry to trim is counted twice.
          </p>
        </div>
        <RangeControls pathname="/dashboard" params={params} rangeKey={query.rangeKey} fromKey={query.fromKey} toKey={query.toKey} />
      </header>

      <div className="banner">
        <strong>Demo workspace.</strong>
        <span>Sample batches are marked Demo. Add, edit, and delete freely — the database keeps what you change.</span>
      </div>

      <section className="kpi-grid">
        <article className="card kpi">
          <span>Batches</span>
          <strong>{formatCount(summary.batches)}</strong>
          <p>{requested === ALL_LOCATIONS ? `${breakdown.length} rooms with entries` : `All locations: ${formatCount(companySummary.batches)}`}</p>
        </article>
        <article className="card kpi">
          <span>Total output</span>
          <strong>
            {weight.value}
            <em>{weight.unit}</em>
          </strong>
          <p>
            {weight.detail ? `${weight.detail}. ` : ""}
            {requested === ALL_LOCATIONS ? "Sum of output weights" : `All locations: ${formatGrams(companySummary.output)}`}
          </p>
        </article>
        <article className="card kpi">
          <span>Average yield</span>
          <strong>{formatYield(summary.yieldPct)}</strong>
          <p>
            Weighted by input.
            {requested === ALL_LOCATIONS ? "" : ` All locations: ${formatYield(companySummary.yieldPct)}.`}
          </p>
        </article>
      </section>

      <section className="chart-grid" style={{ marginTop: "0.9rem" }}>
        <article className="card chart-card">
          <div className="section-head">
            <h2>Output over time</h2>
            <span className="hint">{output.weekly ? "Weekly totals" : "Daily totals"} · grams</span>
          </div>
          <OutputChart points={output.points} weekly={output.weekly} />
        </article>
        <article className="card chart-card">
          <div className="section-head">
            <h2>Yield by product</h2>
            <span className="hint">{yieldStage || "No stage"}</span>
          </div>
          {stages.length > 0 ? (
            <div className="stage-picks" style={{ marginBottom: "0.7rem" }}>
              {stages.map((stage) => (
                <Link
                  key={stage}
                  scroll={false}
                  data-active={stage === yieldStage}
                  href={hrefWith("/dashboard", params, { ystage: stage })}
                >
                  {stage}
                </Link>
              ))}
            </div>
          ) : null}
          <YieldChart rows={yieldRows} />
          <p className="hint">One stage at a time. A dry yield and a trim yield are not the same kind of number.</p>
        </article>
      </section>

      {requested === ALL_LOCATIONS ? (
        <section className="card panel" style={{ marginTop: "0.9rem" }}>
          <div className="section-head">
            <h2>By location</h2>
            <Link className="btn btn-ghost" href={`/api/export?${exportParams.toString()}`}>
              Export CSV
            </Link>
          </div>
          {breakdown.length === 0 ? (
            <div className="empty">Nothing logged in this range.</div>
          ) : (
            <div className="table-wrap" style={{ display: "block" }}>
              <table className="breakdown">
                <thead>
                  <tr>
                    <th>Location</th>
                    <th>Batches</th>
                    <th>Output</th>
                    <th>Yield</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.map(({ item, summary: rowSummary }) => (
                    <tr key={item.id}>
                      <td>
                        <Link href={hrefWith("/dashboard", params, { location: item.id })}>{item.name}</Link>
                        <span className="sub">
                          {item.code} · {item.kind}
                          {item.active ? "" : " · paused"}
                        </span>
                      </td>
                      <td>{formatCount(rowSummary.batches)}</td>
                      <td>{formatGrams(rowSummary.output)}</td>
                      <td>{formatYield(rowSummary.yieldPct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <div className="toolbar" style={{ marginTop: "0.9rem" }}>
          <Link className="btn btn-primary" href={hrefWith("/dashboard/production-log-editor", params, { page: null, ystage: null })}>
            Open this log
          </Link>
          <Link className="btn btn-ghost" href={`/api/export?${exportParams.toString()}`}>
            Export CSV
          </Link>
        </div>
      )}

      <section className="card panel" style={{ marginTop: "0.9rem" }}>
        <div className="section-head">
          <h2>Latest in this range</h2>
        </div>
        {recent.length === 0 ? (
          <div className="empty">No batches yet. Add one from the production log.</div>
        ) : (
          <div className="table-wrap" style={{ display: "block" }}>
            <table className="data" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Lot</th>
                  <th>Product</th>
                  <th>Stage</th>
                  <th>Output</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id}>
                    <td>{formatLongDate(row.date)}</td>
                    <td>
                      <Link
                        href={hrefWith("/dashboard/production-log-editor", {
                          location: row.locationId,
                          range: params.range,
                          from: params.from,
                          to: params.to,
                          edit: row.id,
                        })}
                      >
                        {row.lotNumber}
                      </Link>
                      {requested === ALL_LOCATIONS ? <span className="sub">{row.locationCode}</span> : null}
                    </td>
                    <td>{row.product}</td>
                    <td>
                      <span className={`chip ${stageTone(row.stage)}`}>{row.stage}</span>
                    </td>
                    <td>{formatGrams(row.outputWeightG)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
