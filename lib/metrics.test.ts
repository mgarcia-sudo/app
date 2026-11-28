import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseDateKey, resolveRange, toDateKey } from "./dates";
import { csvEscape, groupOutput, summarize, toCsv, yieldPercent } from "./metrics";

describe("yieldPercent", () => {
  it("returns null when input is zero", () => {
    assert.equal(yieldPercent(0, 10), null);
  });

  it("computes output divided by input", () => {
    assert.equal(yieldPercent(200, 50), 25);
  });
});

describe("summarize", () => {
  it("weights yield by input", () => {
    const result = summarize([
      { inputWeightG: 100, outputWeightG: 50 },
      { inputWeightG: 300, outputWeightG: 30 },
    ]);
    assert.equal(result.batches, 2);
    assert.equal(result.input, 400);
    assert.equal(result.output, 80);
    assert.equal(result.yieldPct, 20);
  });
});

describe("csv", () => {
  it("quotes commas and neutralizes formula cells", () => {
    assert.equal(csvEscape("hello, team"), '"hello, team"');
    assert.equal(csvEscape("=2+2"), "'=2+2");
  });

  it("builds a header row", () => {
    const csv = toCsv([
      {
        date: "2026-11-01",
        location: "Harbor",
        lotNumber: "BD-1",
        product: "Blue Dream",
        stage: "Dry",
        inputWeightG: 100,
        outputWeightG: 25,
        yieldPct: 25,
        staffName: "Amina",
        notes: "Demo · note",
        demo: true,
      },
    ]);
    assert.match(csv, /Date,Location,Lot number/);
    assert.match(csv, /Blue Dream/);
    assert.match(csv, /yes/);
  });
});

describe("dates", () => {
  it("rejects impossible calendar days", () => {
    assert.equal(parseDateKey("2026-02-31"), null);
    assert.equal(toDateKey(parseDateKey("2026-02-28")!), "2026-02-28");
  });

  it("resolves a 7-day range inclusive of today", () => {
    const range = resolveRange("7", undefined, undefined, "30", new Date("2026-11-28T20:00:00Z"));
    assert.equal(range.rangeKey, "7");
    assert.equal(range.toKey, "2026-11-28");
    assert.equal(range.fromKey, "2026-11-22");
  });
});

describe("groupOutput", () => {
  it("zero-fills missing days", () => {
    const grouped = groupOutput(
      [
        { date: "2026-11-01", outputWeightG: 100 },
        { date: "2026-11-03", outputWeightG: 40 },
      ],
      "2026-11-01",
      "2026-11-03",
    );
    assert.equal(grouped.weekly, false);
    assert.deepEqual(
      grouped.points.map((point) => point.output),
      [100, 0, 40],
    );
  });

  it("buckets long ranges by week", () => {
    const grouped = groupOutput(
      [{ date: "2026-01-08", outputWeightG: 500 }],
      "2026-01-01",
      "2026-03-01",
    );
    assert.equal(grouped.weekly, true);
    const week = grouped.points.find((point) => point.date === "2026-01-05");
    assert.equal(week?.output, 500);
  });
});
