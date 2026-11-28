import Link from "next/link";
import { hrefWith, type QueryValue } from "@/lib/url";

const PRESETS = [
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "90", label: "90 days" },
  { key: "ytd", label: "Year" },
];

export function RangeControls({
  pathname,
  params,
  rangeKey,
  fromKey,
  toKey,
}: {
  pathname: string;
  params: Record<string, QueryValue>;
  rangeKey: string;
  fromKey: string;
  toKey: string;
}) {
  return (
    <div className="range">
      <div className="presets" role="group" aria-label="Date range">
        {PRESETS.map((preset) => (
          <Link
            key={preset.key}
            scroll={false}
            data-active={rangeKey === preset.key}
            href={hrefWith(pathname, params, { range: preset.key, from: null, to: null, page: null })}
          >
            {preset.label}
          </Link>
        ))}
      </div>
      <form action={pathname} className="date-form" data-active={rangeKey === "custom"}>
        {Object.entries(params).map(([key, value]) =>
          value && !["from", "to", "range", "page", "edit", "new"].includes(key) ? (
            <input key={key} type="hidden" name={key} value={value} />
          ) : null,
        )}
        <input type="hidden" name="range" value="custom" />
        <label className="field">
          <span>From</span>
          <input type="date" name="from" defaultValue={fromKey} required />
        </label>
        <label className="field">
          <span>To</span>
          <input type="date" name="to" defaultValue={toKey} required />
        </label>
        <button className="btn btn-ghost" type="submit">
          Apply
        </button>
      </form>
    </div>
  );
}
