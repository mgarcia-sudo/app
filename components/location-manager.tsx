"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteLocation, saveLocation } from "@/app/actions/locations";
import { LOCATION_KINDS } from "@/lib/constants";
import type { LocationOption } from "@/lib/types";

type Draft = {
  id?: string;
  name: string;
  code: string;
  kind: string;
  address: string;
  active: boolean;
};

export function LocationManager({
  locations,
  mode,
  initial,
  closeHref,
}: {
  locations: LocationOption[];
  mode: "create" | "edit" | null;
  initial: Draft | null;
  closeHref: string;
}) {
  return (
    <>
      <div className="loc-grid">
        {locations.map((location) => (
          <article key={location.id} className="card panel" style={{ opacity: location.active ? 1 : 0.72 }}>
            <div className="split">
              <div>
                <p className="eyebrow">{location.kind}</p>
                <h2 style={{ margin: "0.15rem 0" }}>{location.name}</h2>
                <p className="hint">
                  {location.code}
                  {location.address ? ` · ${location.address}` : ""}
                </p>
              </div>
              <span className={`chip ${location.active ? "tone-green" : "tone-neutral"}`}>
                {location.active ? "Active" : "Paused"}
              </span>
            </div>
            <p className="hint">
              {location.batchCount} {location.batchCount === 1 ? "batch" : "batches"} on the log
            </p>
            <div className="toolbar">
              <a className="btn btn-ghost" href={`?edit=${location.id}`}>
                Edit
              </a>
              <a className="btn btn-ghost" href={`/dashboard/production-log-editor?location=${location.id}`}>
                Open log
              </a>
            </div>
          </article>
        ))}
      </div>
      {mode && initial ? (
        <LocationDrawer mode={mode} initial={initial} closeHref={closeHref} batchCount={locations.find((location) => location.id === initial.id)?.batchCount ?? 0} />
      ) : null}
    </>
  );
}

function LocationDrawer({
  mode,
  initial,
  closeHref,
  batchCount,
}: {
  mode: "create" | "edit";
  initial: Draft;
  closeHref: string;
  batchCount: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveLocation({
        id: mode === "edit" ? values.id : undefined,
        name: values.name,
        code: values.code,
        kind: values.kind,
        address: values.address,
        active: values.active,
      });
      if (!result.ok) {
        setMessage(result.message);
        setErrors(result.fieldErrors ?? {});
        return;
      }
      router.push(closeHref);
      router.refresh();
    });
  }

  return (
    <div className="drawer-root" onMouseDown={() => router.push(closeHref)}>
      <div
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <p className="eyebrow">{mode === "create" ? "New room" : "Edit room"}</p>
            <h2 id="location-editor-title" style={{ margin: 0 }}>
              {mode === "create" ? "Add a location" : values.name}
            </h2>
          </div>
          <button className="btn btn-ghost" type="button" onClick={() => router.push(closeHref)}>
            Close
          </button>
        </div>
        <form className="stack-form" style={{ display: "grid", marginTop: "1rem" }} onSubmit={submit}>
          {message ? <div className="form-error">{message}</div> : null}
          <label className="field">
            <span>Name</span>
            <input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} required />
            {errors.name ? <span className="field-error">{errors.name}</span> : null}
          </label>
          <label className="field">
            <span>Code</span>
            <input
              value={values.code}
              onChange={(event) => setValues({ ...values, code: event.target.value.toUpperCase() })}
              maxLength={8}
              required
            />
            {errors.code ? <span className="field-error">{errors.code}</span> : null}
          </label>
          <label className="field">
            <span>Kind</span>
            <select value={values.kind} onChange={(event) => setValues({ ...values, kind: event.target.value })}>
              {LOCATION_KINDS.map((kind) => (
                <option key={kind}>{kind}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Address</span>
            <input value={values.address} onChange={(event) => setValues({ ...values, address: event.target.value })} />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={values.active}
              onChange={(event) => setValues({ ...values, active: event.target.checked })}
            />
            Active — show this room in the location switcher
          </label>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={pending} type="submit">
              {pending ? "Saving…" : "Save location"}
            </button>
            {mode === "edit" && batchCount === 0 && !confirmDelete ? (
              <button className="btn btn-danger" type="button" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            ) : null}
            {mode === "edit" && confirmDelete ? (
              <button
                className="btn btn-danger"
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!values.id) return;
                  startTransition(async () => {
                    const result = await deleteLocation(values.id!);
                    if (!result.ok) {
                      setMessage(result.message);
                      return;
                    }
                    router.push(closeHref);
                    router.refresh();
                  });
                }}
              >
                Confirm delete
              </button>
            ) : null}
          </div>
          {mode === "edit" && batchCount > 0 ? (
            <p className="hint">This room has log entries, so it can be paused but not deleted.</p>
          ) : null}
        </form>
      </div>
    </div>
  );
}
