import type { Metadata } from "next";
import Link from "next/link";
import { LocationManager } from "@/components/location-manager";
import { listLocations } from "@/lib/queries";
import { hrefWith, readParam } from "@/lib/url";

export const metadata: Metadata = { title: "Locations" };

export default async function LocationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locations = await listLocations();
  const editId = readParam(sp, "edit");
  const creating = readParam(sp, "new") === "1";
  const editing = locations.find((location) => location.id === editId) ?? null;
  const locationParam = readParam(sp, "location");
  const closeHref = hrefWith("/dashboard/locations", { location: locationParam || null });

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Locations</p>
          <h1>Rooms on the log</h1>
          <p className="lede">
            The switcher and the production log follow the room you pick. Pause a room to hide it without losing its history.
          </p>
        </div>
        <Link className="btn btn-primary" href={hrefWith("/dashboard/locations", { location: locationParam || null, new: "1" })}>
          Add location
        </Link>
      </header>
      {editId && !editing ? <div className="banner">That location is gone.</div> : null}
      {locations.length === 0 && !creating ? (
        <div className="empty">No locations yet. Add the first room to start logging.</div>
      ) : (
        <LocationManager
          locations={locations}
          mode={creating ? "create" : editing ? "edit" : null}
          initial={
            editing
              ? {
                  id: editing.id,
                  name: editing.name,
                  code: editing.code,
                  kind: editing.kind,
                  address: editing.address,
                  active: editing.active,
                }
              : creating
                ? { name: "", code: "", kind: "Cultivation", address: "", active: true }
                : null
          }
          closeHref={closeHref}
        />
      )}
    </>
  );
}
