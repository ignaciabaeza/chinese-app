"use client";

import { STUDY_LEVELS, type StudyLevel } from "@/lib/leitner-rules";

export type LevelChoice = "all" | StudyLevel;

/** All · HSK 1 … HSK 5 tabs, for study pages that filter by HSK level. */
export default function LevelTabs({ value, onChange }: { value: LevelChoice; onChange: (l: LevelChoice) => void }) {
  const items: LevelChoice[] = ["all", ...STUDY_LEVELS];
  return (
    <div className="grid gap-1 p-1 rounded-xl"
         style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)", gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
      {items.map((l) => {
        const active = l === value;
        return (
          <button
            key={String(l)}
            onClick={() => onChange(l)}
            className="py-2 rounded-lg text-xs"
            style={{
              background: active ? "var(--seal-soft)" : "transparent",
              color: active ? "var(--accent-gold)" : "var(--text-muted)",
              fontFamily: "var(--font-raleway), Verdana, sans-serif",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            {l === "all" ? "All" : `HSK ${l}`}
          </button>
        );
      })}
    </div>
  );
}
