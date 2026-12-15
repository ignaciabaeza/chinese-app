"use client";

import { BOX_DAYS, boxName } from "@/lib/leitner-rules";

/** Cards per Leitner box (boxes[0] = box 1) by name, with each box's interval. */
export default function BoxStrip({ boxes, newCount }: { boxes: number[]; newCount?: number }) {
  return (
    // Phones: two rows of three so the names fit; wider screens: one row.
    <div className={`grid gap-1.5 grid-cols-3 ${boxes.length + (newCount != null ? 1 : 0) === 6 ? "sm:grid-cols-6" : "sm:grid-cols-5"}`}>
      {newCount != null && (
        <Cell value={newCount} label={boxName(0)} sub="—" color="var(--ink-soft)" />
      )}
      {boxes.map((n, i) => (
        <Cell
          key={i}
          value={n}
          label={boxName(i + 1)}
          sub={`${BOX_DAYS[i + 1]}d`}
          color={i === 0 ? "var(--wave)" : i === boxes.length - 1 ? "var(--lime)" : "var(--ink)"}
        />
      ))}
    </div>
  );
}

function Cell({ value, label, sub, color }: { value: number; label: string; sub: string; color: string }) {
  return (
    <div className="min-w-0 rounded-tile bg-surface px-1 py-2.5 text-center">
      <div className="font-display text-[22px] leading-tight" style={{ color }}>{value}</div>
      <div className="truncate text-[12px] font-semibold text-ink">{label}</div>
      <div className="truncate text-[11px] text-ink-faint">{sub}</div>
    </div>
  );
}
