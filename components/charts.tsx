"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatGrams, formatYield } from "@/lib/format";

type OutputPoint = { date: string; label: string; output: number };
type YieldPoint = { product: string; yieldPct: number; count: number; output: number };

export function OutputChart({ points, weekly }: { points: OutputPoint[]; weekly: boolean }) {
  const hasData = points.some((point) => point.output > 0);
  if (!hasData) {
    return <div className="empty-chart">No output was logged in this range.</div>;
  }
  return (
    <div className="chart-frame">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e6dfd2" />
          <XAxis dataKey="label" tick={{ fill: "#6e665c", fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis
            tick={{ fill: "#6e665c", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={48}
            tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : `${value}`)}
          />
          <Tooltip
            cursor={{ fill: "rgba(31, 122, 77, 0.08)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as OutputPoint;
              return (
                <div className="chart-tip">
                  <strong>
                    {point.label}
                    {weekly ? " week" : ""}
                  </strong>
                  {formatGrams(point.output)} output
                </div>
              );
            }}
          />
          <Bar dataKey="output" fill="#1f7a4d" radius={[5, 5, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function YieldChart({ rows }: { rows: YieldPoint[] }) {
  if (rows.length === 0) {
    return <div className="empty-chart">No batches for this stage in the range.</div>;
  }
  return (
    <div className="chart-frame">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="#e6dfd2" />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fill: "#6e665c", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `${value}%`}
          />
          <YAxis
            type="category"
            dataKey="product"
            width={108}
            tick={{ fill: "#1c1915", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(196, 98, 45, 0.08)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as YieldPoint;
              return (
                <div className="chart-tip">
                  <strong>{row.product}</strong>
                  {formatYield(row.yieldPct)} · {row.count} {row.count === 1 ? "batch" : "batches"}
                </div>
              );
            }}
          />
          <Bar dataKey="yieldPct" fill="#c4622d" radius={[0, 5, 5, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
