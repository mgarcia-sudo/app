"use client";

export default function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card panel">
      <p className="eyebrow">Something went wrong</p>
      <h1>The log couldn’t load.</h1>
      <p className="lede">{error.message || "Try the page again."}</p>
      <button className="btn btn-primary" type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
