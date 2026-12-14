"use client";

import { cn } from "@/lib/utils";
import { n } from "@/lib/data";

/* Dependency-free, data-driven charts. Every value comes from props. */

export function BarChart({ data, height = 160, tone = "bg-teal", emptyLabel = "لا توجد بيانات", valueFormatter }) {
  const max = Math.max(1, ...data.map((d) => Number(d.value) || 0));
  if (!data.length) {
    return <p className="px-4 py-8 text-center text-xs text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <div className="w-full min-w-0 px-4 py-4">
      <div className="flex items-end gap-2" style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${d.value}`).join(", ")}>
        {data.map((d) => {
          const value = Number(d.value) || 0;
          return (
            <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="tabular text-[10px] font-semibold text-navy">{valueFormatter ? valueFormatter(value) : n(value)}</span>
              <div
                className={cn("w-full max-w-10 rounded-t", d.done ? "bg-muted-foreground/30" : tone)}
                style={{ height: `${Math.max(value > 0 ? 4 : 0, (value / max) * 100)}%` }}
                aria-hidden="true"
              />
              <span className="line-clamp-1 w-full text-center text-[9px] text-muted-foreground" title={d.label}>
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GroupedBarChart({ data, series = [], height = 180, emptyLabel = "لا توجد بيانات" }) {
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)));
  if (!data.length) {
    return <p className="px-4 py-8 text-center text-xs text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <div className="px-4 py-4">
      <div className="mb-3 flex flex-wrap gap-3">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
            <span className={cn("size-2 rounded-full", s.tone)} /> {s.label}
          </span>
        ))}
      </div>
      <div className="flex items-end gap-3" style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${series.map((s) => `${d[s.key]} ${s.label}`).join(", ")}`).join(" | ")}>
        {data.map((d) => (
          <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              {series.map((s) => {
                const value = Number(d[s.key]) || 0;
                return (
                  <div
                    key={s.key}
                    className={cn("w-1/3 max-w-5 rounded-t", s.tone)}
                    style={{ height: `${Math.max(value > 0 ? 3 : 0, (value / max) * 100)}%` }}
                    title={`${d.label} — ${s.label}: ${value}`}
                  />
                );
              })}
            </div>
            <span className="line-clamp-1 w-full text-center text-[9px] text-muted-foreground" title={d.label}>
              {d.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatusBars({ data, emptyLabel = "لا توجد بيانات" }) {
  const total = data.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
  if (!data.length) return <p className="px-4 py-8 text-center text-xs text-muted-foreground">{emptyLabel}</p>;
  return (
    <div className="space-y-3 p-4">
      {data.map((d) => {
        const value = Number(d.value) || 0;
        const pct = total ? Math.round((value / total) * 100) : 0;
        return (
          <div key={d.label}>
            <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-navy">{d.label}</span>
              <span className="tabular text-muted-foreground">{n(value)} · {pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded bg-muted" role="img" aria-label={`${d.label}: ${value} (${pct}%)`}>
              <div className={cn("h-full rounded", d.tone ?? "bg-teal")} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutChart({ segments, centerLabel, centerValue, size = 150 }) {
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  let offset = 0;
  const gradient = total
    ? segments
        .map((s) => {
          const start = offset;
          offset += ((Number(s.value) || 0) / total) * 100;
          return `${s.color} ${start}% ${offset}%`;
        })
        .join(", ")
    : "var(--color-muted) 0% 100%";
  return (
    <div className="flex flex-wrap items-center gap-5 p-4">
      <div
        className="relative grid shrink-0 place-items-center rounded-full"
        style={{ width: size, height: size, background: `conic-gradient(${gradient})` }}
        role="img"
        aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}
      >
        <div className="grid size-[68%] place-items-center rounded-full bg-card text-center">
          <div>
            <p className="tabular text-lg font-bold text-navy">{centerValue ?? n(total)}</p>
            {centerLabel && <p className="text-[9px] text-muted-foreground">{centerLabel}</p>}
          </div>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5 text-[11px]">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="truncate text-muted-foreground">{s.label}</span>
            </span>
            <span className="tabular font-semibold text-navy">{n(s.value || 0)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
