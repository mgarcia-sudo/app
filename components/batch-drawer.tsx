"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deleteBatch, saveBatch } from "@/app/actions/batches";
import { STAGES } from "@/lib/constants";
import { formatYield } from "@/lib/format";
import { yieldPercent } from "@/lib/metrics";
import type { LocationOption } from "@/lib/types";

export type BatchDraft = {
  id?: string;
  locationId: string;
  date: string;
  lotNumber: string;
  product: string;
  stage: string;
  inputWeightG: string;
  outputWeightG: string;
  staffName: string;
  notes: string;
};

export function BatchDrawer({
  mode,
  initial,
  locations,
  products,
  staff,
  closeHref,
}: {
  mode: "create" | "edit";
  initial: BatchDraft;
  locations: LocationOption[];
  products: string[];
  staff: string[];
  closeHref: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") router.push(closeHref);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [closeHref, router]);

  const input = Number(values.inputWeightG);
  const output = Number(values.outputWeightG);
  const preview =
    values.inputWeightG !== "" && values.outputWeightG !== "" ? yieldPercent(input, output) : null;
  const choices = locations.filter((location) => location.active || location.id === values.locationId);

  function update(partial: Partial<BatchDraft>) {
    setValues((current) => ({ ...current, ...partial }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (values.inputWeightG.trim() === "" || Number.isNaN(input)) nextErrors.inputWeightG = "Enter the input weight.";
    if (values.outputWeightG.trim() === "" || Number.isNaN(output)) nextErrors.outputWeightG = "Enter the output weight.";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setMessage("Check the highlighted fields.");
      return;
    }
    startTransition(async () => {
      const result = await saveBatch({
        id: mode === "edit" ? values.id : undefined,
        locationId: values.locationId,
        date: values.date,
        lotNumber: values.lotNumber,
        product: values.product,
        stage: values.stage,
        inputWeightG: input,
        outputWeightG: output,
        staffName: values.staffName,
        notes: values.notes,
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

  function remove() {
    if (!values.id) return;
    startTransition(async () => {
      const result = await deleteBatch(values.id!);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      router.push(closeHref);
      router.refresh();
    });
  }

  return (
    <div className="drawer-root" role="presentation" onMouseDown={() => router.push(closeHref)}>
      <div
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="batch-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <p className="eyebrow">{mode === "create" ? "New entry" : "Edit entry"}</p>
            <h2 id="batch-editor-title" className="font-display" style={{ fontSize: "2rem", margin: 0 }}>
              {mode === "create" ? "Log a batch" : values.lotNumber || "Batch"}
            </h2>
          </div>
          <button className="btn btn-ghost" type="button" onClick={() => router.push(closeHref)}>
            Close
          </button>
        </div>

        <form className="stack-form" style={{ display: "grid", marginTop: "1rem" }} onSubmit={submit}>
          {message ? <div className="form-error">{message}</div> : null}
          <label className="field" htmlFor="batch-location">
            <span>Location</span>
            <select id="batch-location" name="locationId" value={values.locationId} onChange={(event) => update({ locationId: event.target.value })} required>
              <option value="">Choose a room</option>
              {choices.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                  {location.active ? "" : " (paused)"}
                </option>
              ))}
            </select>
            {errors.locationId ? <span className="field-error">{errors.locationId}</span> : null}
          </label>
          <div className="pair">
            <label className="field" htmlFor="batch-date">
              <span>Date</span>
              <input id="batch-date" name="date" type="date" value={values.date} onChange={(event) => update({ date: event.target.value })} required />
              {errors.date ? <span className="field-error">{errors.date}</span> : null}
            </label>
            <label className="field" htmlFor="batch-lot">
              <span>Lot number</span>
              <input id="batch-lot" name="lotNumber" type="text" value={values.lotNumber} onChange={(event) => update({ lotNumber: event.target.value })} placeholder="BD-2418" required />
              {errors.lotNumber ? <span className="field-error">{errors.lotNumber}</span> : null}
            </label>
          </div>
          <label className="field" htmlFor="batch-product">
            <span>Product or strain</span>
            <input
              id="batch-product"
              name="product"
              type="text"
              list="product-options"
              value={values.product}
              onChange={(event) => update({ product: event.target.value })}
              placeholder="Blue Dream"
              required
            />
            <datalist id="product-options">
              {products.map((product) => (
                <option key={product} value={product} />
              ))}
            </datalist>
            {errors.product ? <span className="field-error">{errors.product}</span> : null}
          </label>
          <label className="field" htmlFor="batch-stage">
            <span>Process / stage</span>
            <select id="batch-stage" name="stage" value={values.stage} onChange={(event) => update({ stage: event.target.value })} required>
              {[...new Set([values.stage, ...STAGES].filter(Boolean))].map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            {errors.stage ? <span className="field-error">{errors.stage}</span> : null}
          </label>
          <div className="pair">
            <label className="field" htmlFor="batch-input">
              <span>Input weight (g)</span>
              <input
                id="batch-input"
                name="inputWeightG"
                type="text"
                inputMode="decimal"
                value={values.inputWeightG}
                onChange={(event) => update({ inputWeightG: event.target.value })}
                required
              />
              {errors.inputWeightG ? <span className="field-error">{errors.inputWeightG}</span> : null}
            </label>
            <label className="field" htmlFor="batch-output">
              <span>Output weight (g)</span>
              <input
                id="batch-output"
                name="outputWeightG"
                type="text"
                inputMode="decimal"
                value={values.outputWeightG}
                onChange={(event) => update({ outputWeightG: event.target.value })}
                required
              />
              {errors.outputWeightG ? <span className="field-error">{errors.outputWeightG}</span> : null}
            </label>
          </div>
          <div className="yield-preview">
            <span>Yield</span>
            <strong>{formatYield(preview)}</strong>
          </div>
          {preview != null && preview > 100 ? <p className="hint">Output is heavier than input. Double-check the scale.</p> : null}
          <label className="field" htmlFor="batch-staff">
            <span>Staff member</span>
            <input id="batch-staff" name="staffName" type="text" list="staff-options" value={values.staffName} onChange={(event) => update({ staffName: event.target.value })} required />
            <datalist id="staff-options">
              {staff.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            {errors.staffName ? <span className="field-error">{errors.staffName}</span> : null}
          </label>
          <label className="field" htmlFor="batch-notes">
            <span>Notes</span>
            <textarea id="batch-notes" name="notes" value={values.notes} onChange={(event) => update({ notes: event.target.value })} placeholder="What should the next shift know?" />
            {errors.notes ? <span className="field-error">{errors.notes}</span> : null}
          </label>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Add batch" : "Save changes"}
            </button>
            {mode === "edit" && !confirmDelete ? (
              <button className="btn btn-danger" type="button" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            ) : null}
            {mode === "edit" && confirmDelete ? (
              <button className="btn btn-danger" type="button" disabled={pending} onClick={remove}>
                Confirm delete
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
