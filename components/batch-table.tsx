import Link from "next/link";
import { formatLongDate } from "@/lib/dates";
import { formatGramsExact, formatYield, stageTone } from "@/lib/format";
import type { BatchRow } from "@/lib/types";
import { hrefWith, type QueryValue } from "@/lib/url";

const COLUMNS: { key: string; label: string; sort: string }[] = [
  { key: "date", label: "Date", sort: "date" },
  { key: "lot", label: "Lot", sort: "lot" },
  { key: "product", label: "Product", sort: "product" },
  { key: "stage", label: "Stage", sort: "stage" },
  { key: "in", label: "Input", sort: "" },
  { key: "out", label: "Output", sort: "output" },
  { key: "yield", label: "Yield", sort: "yield" },
  { key: "staff", label: "Staff", sort: "staff" },
];

export function BatchTable({
  rows,
  pathname,
  params,
  sort,
  dir,
  showLocation,
}: {
  rows: BatchRow[];
  pathname: string;
  params: Record<string, QueryValue>;
  sort: string;
  dir: "asc" | "desc";
  showLocation: boolean;
}) {
  function sortHref(field: string) {
    const nextDir = sort === field && dir === "desc" ? "asc" : "desc";
    return hrefWith(pathname, params, {
      sort: field === "date" ? null : field,
      dir: nextDir === "desc" ? null : "asc",
      page: null,
      edit: null,
      new: null,
    });
  }

  if (rows.length === 0) {
    return (
      <div className="empty">
        <div>
          <strong>No batches in this view.</strong>
          <p>Widen the dates, clear a filter, or add a batch.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              {COLUMNS.map((column) => {
                if (!column.sort) {
                  return <th key={column.key}>{column.label}</th>;
                }
                const active = (column.sort === "date" && sort === "date") || sort === column.sort;
                return (
                  <th key={column.key} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                    <Link className="sort" scroll={false} href={sortHref(column.sort)}>
                      {column.label}
                    </Link>
                  </th>
                );
              })}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatLongDate(row.date)}</td>
                <td>
                  <span className="primary-cell">{row.lotNumber}</span>
                  {row.demo ? <span className="chip demo-pill">Demo</span> : null}
                  {showLocation ? <span className="sub">{row.locationName}</span> : null}
                </td>
                <td>
                  <span className="primary-cell">{row.product}</span>
                  {row.notes ? <span className="sub">{row.notes}</span> : null}
                </td>
                <td>
                  <span className={`chip ${stageTone(row.stage)}`}>{row.stage}</span>
                </td>
                <td>{formatGramsExact(row.inputWeightG)}</td>
                <td>{formatGramsExact(row.outputWeightG)}</td>
                <td>
                  <div className="yield-cell">
                    <span>{formatYield(row.yieldPct)}</span>
                    <span className="yield-track">
                      <span className="yield-bar" style={{ width: `${Math.max(0, Math.min(row.yieldPct ?? 0, 100))}%` }} />
                    </span>
                  </div>
                </td>
                <td>{row.staffName}</td>
                <td>
                  <Link className="btn btn-ghost" scroll={false} href={hrefWith(pathname, params, { edit: row.id, new: null })}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cards">
        {rows.map((row) => (
          <article key={row.id} className="card entry-card">
            <header>
              <div>
                <strong>{row.lotNumber}</strong>
                {row.demo ? <span className="chip demo-pill">Demo</span> : null}
                <span className="sub">
                  {formatLongDate(row.date)}
                  {showLocation ? ` · ${row.locationCode}` : ""}
                </span>
              </div>
              <span className={`chip ${stageTone(row.stage)}`}>{row.stage}</span>
            </header>
            <div>
              <span className="primary-cell">{row.product}</span>
              <span className="sub">{row.staffName}</span>
            </div>
            <div className="split">
              <span>{formatGramsExact(row.inputWeightG)} in</span>
              <span>{formatGramsExact(row.outputWeightG)} out</span>
              <span>{formatYield(row.yieldPct)}</span>
            </div>
            {row.notes ? <p className="hint">{row.notes}</p> : null}
            <Link className="btn btn-ghost" href={hrefWith(pathname, params, { edit: row.id, new: null })}>
              Edit
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}
