import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BatchDrawer, type BatchDraft } from "@/components/batch-drawer";
import { BatchTable } from "@/components/batch-table";
import { RangeControls } from "@/components/range-controls";
import { getLocationCookie, requireUser } from "@/lib/auth";
import { ALL_LOCATIONS, PAGE_SIZE } from "@/lib/constants";
import { businessToday, formatLongDate, toDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  distinctFacets,
  fetchBatches,
  listLocations,
  parseLogQuery,
  queryRecord,
  sortRows,
} from "@/lib/queries";
import { hrefWith, readParam } from "@/lib/url";

export const metadata: Metadata = { title: "Production log" };

const PATH = "/dashboard/production-log-editor";

export default async function ProductionLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const locations = await listLocations();
  const requested = readParam(sp, "location");

  if (!requested) {
    const cookie = await getLocationCookie();
    const preferred = locations.find((location) => location.id === cookie);
    const fallback = preferred ?? locations.find((location) => location.active);
    if (!fallback) {
      return (
        <section className="card panel">
          <p className="eyebrow">Production log</p>
          <h1>Add a location first.</h1>
          <p className="lede">Batches belong to a room. Create one, then come back to log the work.</p>
          <Link className="btn btn-primary" href="/dashboard/locations?new=1">
            Add a location
          </Link>
        </section>
      );
    }
    redirect(hrefWith(PATH, { location: fallback.id }));
  }

  const location = requested === ALL_LOCATIONS ? null : locations.find((item) => item.id === requested);
  if (!location && requested !== ALL_LOCATIONS) {
    return (
      <section className="card panel">
        <p className="eyebrow">Production log</p>
        <h1>That location isn’t on the list.</h1>
        <Link className="btn btn-primary" href="/dashboard/locations">
          View locations
        </Link>
      </section>
    );
  }

  const query = parseLogQuery(sp, "90");
  const base = queryRecord(query, requested);
  const [fetched, facets, people] = await Promise.all([
    fetchBatches({
      locationId: requested,
      from: query.from,
      to: query.to,
      stage: query.stage || undefined,
      product: query.product || undefined,
      q: query.q || undefined,
    }),
    distinctFacets(requested),
    prisma.user.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
  ]);
  const sorted = sortRows(fetched, query.sort, query.dir);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  const start = sorted.length === 0 ? 0 : (page - 1) * PAGE_SIZE;
  const slice = sorted.slice(start, start + PAGE_SIZE);
  const params = { ...base, page: page > 1 ? String(page) : null };
  const staff = [...new Set([...people.map((person) => person.name), ...facets.staff])].sort((a, b) => a.localeCompare(b));
  const stageOptions = query.stage && !facets.stages.includes(query.stage) ? [query.stage, ...facets.stages] : facets.stages;
  const productOptions = query.product && !facets.products.includes(query.product) ? [query.product, ...facets.products] : facets.products;

  const editId = readParam(sp, "edit");
  const creating = readParam(sp, "new") === "1";
  const existing = editId
    ? await prisma.batch.findUnique({
        where: { id: editId },
        include: { location: { select: { name: true, code: true } } },
      })
    : null;

  const closeHref = hrefWith(PATH, params);
  const draft: BatchDraft | null = existing
    ? {
        id: existing.id,
        locationId: existing.locationId,
        date: toDateKey(existing.date),
        lotNumber: existing.lotNumber,
        product: existing.product,
        stage: existing.stage,
        inputWeightG: String(existing.inputWeightG),
        outputWeightG: String(existing.outputWeightG),
        staffName: existing.staffName,
        notes: existing.notes,
      }
    : creating
      ? {
          locationId: location?.id ?? locations.find((item) => item.active)?.id ?? "",
          date: toDateKey(businessToday()),
          lotNumber: "",
          product: "",
          stage: "Dry",
          inputWeightG: "",
          outputWeightG: "",
          staffName: user.name,
          notes: "",
        }
      : null;

  const exportParams = new URLSearchParams();
  for (const [key, value] of Object.entries(base)) {
    if (value) exportParams.set(key, value);
  }

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Production log</p>
          <h1>{location ? location.name : "All locations"}</h1>
          <p className="lede">
            {formatLongDate(query.fromKey)} – {formatLongDate(query.toKey)}. Yield is output divided by input. This view stays
            on {location ? location.name : "every room"} when you share the page address.
          </p>
        </div>
        <div className="toolbar">
          <Link className="btn btn-primary" scroll={false} href={hrefWith(PATH, params, { new: "1", edit: null })}>
            Add batch
          </Link>
          <a className="btn btn-ghost" href={`/api/export?${exportParams.toString()}`}>
            Export CSV
          </a>
        </div>
      </header>

      <RangeControls pathname={PATH} params={params} rangeKey={query.rangeKey} fromKey={query.fromKey} toKey={query.toKey} />

      <form action={PATH} className="filters">
        <input type="hidden" name="location" value={requested} />
        <input type="hidden" name="range" value={query.rangeKey} />
        {query.rangeKey === "custom" ? (
          <>
            <input type="hidden" name="from" value={query.fromKey} />
            <input type="hidden" name="to" value={query.toKey} />
          </>
        ) : null}
        {query.sort !== "date" ? <input type="hidden" name="sort" value={query.sort} /> : null}
        {query.dir === "asc" ? <input type="hidden" name="dir" value="asc" /> : null}
        <label className="field grow">
          <span>Search</span>
          <input type="text" name="q" defaultValue={query.q} placeholder="Lot, product, staff, notes" />
        </label>
        <label className="field">
          <span>Stage</span>
          <select name="stage" defaultValue={query.stage}>
            <option value="">All stages</option>
            {stageOptions.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Product</span>
          <select name="product" defaultValue={query.product}>
            <option value="">All products</option>
            {productOptions.map((product) => (
              <option key={product} value={product}>
                {product}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-ghost" type="submit">
          Filter
        </button>
        <Link className="btn btn-ghost" href={hrefWith(PATH, { location: requested, range: query.rangeKey === "custom" ? "custom" : query.rangeKey, from: query.rangeKey === "custom" ? query.fromKey : null, to: query.rangeKey === "custom" ? query.toKey : null })}>
          Clear
        </Link>
      </form>

      {editId && !existing ? <div className="banner">That entry is no longer in the log.</div> : null}

      <section className="card table-card">
        <BatchTable rows={slice} pathname={PATH} params={params} sort={query.sort} dir={query.dir} showLocation={!location} />
        <div className="pager">
          <span>
            {sorted.length === 0 ? "0 entries" : `Showing ${start + 1}–${start + slice.length} of ${sorted.length}`}
          </span>
          <span className="toolbar">
            {page > 1 ? (
              <Link className="btn btn-ghost" scroll={false} href={hrefWith(PATH, params, { page: page - 1 <= 1 ? null : String(page - 1), edit: null, new: null })}>
                Previous
              </Link>
            ) : (
              <span className="btn btn-ghost" aria-disabled="true">
                Previous
              </span>
            )}
            <span>
              Page {page} of {pageCount}
            </span>
            {page < pageCount ? (
              <Link className="btn btn-ghost" scroll={false} href={hrefWith(PATH, params, { page: String(page + 1), edit: null, new: null })}>
                Next
              </Link>
            ) : (
              <span className="btn btn-ghost" aria-disabled="true">
                Next
              </span>
            )}
          </span>
        </div>
      </section>

      {draft ? (
        <BatchDrawer
          mode={existing ? "edit" : "create"}
          initial={draft}
          locations={locations}
          products={facets.products}
          staff={staff}
          closeHref={closeHref}
        />
      ) : null}
    </>
  );
}
