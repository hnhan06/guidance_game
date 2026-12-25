"use client";

import type { RadarAxisScore } from "@/database/types";

function polarToCartesian(cx: number, cy: number, radius: number, angleRad: number) {
  return {
    x: Number((cx + radius * Math.cos(angleRad)).toFixed(1)),
    y: Number((cy + radius * Math.sin(angleRad)).toFixed(1)),
  };
}

function buildPolygonPoints(
  values: number[],
  cx: number,
  cy: number,
  maxRadius: number
): string {
  return values
    .map((val, idx) => {
      const ratio = Math.max(0.05, Math.min(1, val / 100));
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / values.length;
      const pt = polarToCartesian(cx, cy, maxRadius * ratio, angle);
      return `${pt.x},${pt.y}`;
    })
    .join(" ");
}

export function RadarChart6Axis({
  axes,
  targetLabel,
}: {
  axes: RadarAxisScore[];
  targetLabel?: string;
}) {
  if (axes.length !== 6) return null;

  const cx = 160;
  const cy = 150;
  const maxR = 104;
  const rings = [25, 50, 75, 100];

  const playerPts = buildPolygonPoints(
    axes.map((a) => a.playerPercentile),
    cx,
    cy,
    maxR
  );
  const cohortPts = buildPolygonPoints(
    axes.map((a) => a.topCohortPercentile),
    cx,
    cy,
    maxR
  );
  const hasTarget = axes.some((a) => typeof a.targetPlayerPercentile === "number");
  const targetPts = hasTarget
    ? buildPolygonPoints(
        axes.map((a) => a.targetPlayerPercentile ?? 0),
        cx,
        cy,
        maxR
      )
    : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#1e4fa8] dark:bg-[#6aa8ff]" />
          Bạn (Phân vị %)
        </span>
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-gold)]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#c9a24a]" />
          Top 5% Server (Cohort)
        </span>
        {targetPts && (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            1-vs-1: {targetLabel ?? "Đối thủ"}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 320 300"
        className="mx-auto w-full max-w-[340px]"
        role="img"
        aria-label="Biểu đồ Radar 6 trục so sánh Top Server"
      >
        {/* Concentric grid */}
        {rings.map((pct) => (
          <polygon
            key={pct}
            points={buildPolygonPoints([pct, pct, pct, pct, pct, pct], cx, cy, maxR)}
            fill="none"
            stroke="currentColor"
            className="text-[var(--border-subtle)]"
            strokeWidth={1}
          />
        ))}

        {/* Axis spokes + labels */}
        {axes.map((axis, idx) => {
          const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 6;
          const outer = polarToCartesian(cx, cy, maxR, angle);
          const labelPt = polarToCartesian(cx, cy, maxR + 22, angle);
          const shortLabel = axis.labelVi.split(" (")[0];
          return (
            <g key={axis.id}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="currentColor"
                className="text-[var(--border-subtle)]"
                strokeWidth={1}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-[var(--text-secondary)] text-[9.5px] font-bold"
              >
                {shortLabel}
              </text>
            </g>
          );
        })}

        {/* Top Cohort polygon */}
        <polygon
          points={cohortPts}
          fill="rgba(201, 162, 74, 0.16)"
          stroke="#c9a24a"
          strokeWidth={1.75}
          strokeDasharray="4 3"
        />

        {/* Optional 1-vs-1 target polygon */}
        {targetPts && (
          <polygon
            points={targetPts}
            fill="rgba(16, 185, 129, 0.14)"
            stroke="#10b981"
            strokeWidth={1.8}
          />
        )}

        {/* Player polygon */}
        <polygon
          points={playerPts}
          fill="rgba(30, 79, 168, 0.25)"
          stroke="#1e4fa8"
          strokeWidth={2.2}
        />
      </svg>

      {/* 6-axis breakdown table */}
      <div className="grid gap-1.5 text-xs">
        {axes.map((a) => (
          <div
            key={a.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-1.5"
          >
            <div className="min-w-0">
              <div className="truncate font-bold text-[var(--text-primary)]">{a.labelVi}</div>
              <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                Bạn: {a.rawPlayerValue} • Top: {a.rawBenchmarkValue}
              </div>
            </div>
            <div className="shrink-0 text-right font-mono tabular-nums">
              <span className="font-extrabold text-[var(--accent-primary)]">
                P{a.playerPercentile.toFixed(0)}
              </span>
              {typeof a.targetPlayerPercentile === "number" && (
                <span className="ml-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                  vs P{a.targetPlayerPercentile.toFixed(0)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
